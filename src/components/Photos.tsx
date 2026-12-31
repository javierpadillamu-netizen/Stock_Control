import { useEffect, useRef, useState } from "react";
import { compressPhoto } from "../photos";
import { store } from "../data";
import type { Photo } from "../data/store";
import type { ListDef } from "../schema";
import { authErrorMessage } from "../auth";
import { Icon } from "./Icon";

// Fotos que se van a guardar con el registro: se sacan con la camara o se eligen de la galeria,
// y se comprimen al momento para mostrar la miniatura con el tamaño que tendra al guardarse.
export function PhotoPicker({ photos, max, already = 0, onChange }: { photos: string[]; max: number; already?: number; onChange: (photos: string[]) => void }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const room = max - already - photos.length;

  async function add(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    const added: string[] = [];
    try {
      for (const file of Array.from(files).slice(0, room)) added.push(await compressPhoto(file));
      if (files.length > room) setError(`Up to ${max} photos per record`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The photo could not be added");
    } finally {
      setBusy(false);
      if (added.length > 0) onChange([...photos, ...added]);
    }
  }

  return (
    <div className="field photos-field">
      <label>
        Photos <small className="optional">optional, up to {max}</small>
      </label>
      {photos.length > 0 && (
        <ul className="thumbs">
          {photos.map((p, i) => (
            <li key={i}>
              <img src={p} alt={`Photo ${i + 1}`} />
              <button type="button" className="thumb-remove" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(photos.filter((_, j) => j !== i))}>
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {room > 0 && (
        <div className="photo-buttons">
          <button type="button" className="secondary" disabled={busy} onClick={() => camera.current?.click()}>
            <Icon name="camera" />
            Take photo
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={() => gallery.current?.click()}>
            <Icon name="image" />
            From gallery
          </button>
        </div>
      )}
      {busy && <p className="hint">Preparing photo…</p>}
      {error && <p className="error">{error}</p>}
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

// Fotos guardadas de un registro, en Records. Se descargan solo al tocar el boton, para no gastar datos.
export function RecordPhotos({ list, recordId, count }: { list: ListDef; recordId: string; count: number }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<Photo | null>(null);

  useEffect(() => {
    if (!open || photos) return;
    let alive = true;
    store
      .photos(list, recordId)
      .then((p) => alive && setPhotos(p))
      .catch((e) => alive && setError(authErrorMessage(e)));
    return () => {
      alive = false;
    };
  }, [open, photos, list, recordId]);

  return (
    <div className="record-photos">
      <button type="button" className="link" onClick={() => setOpen(!open)}>
        <Icon name="camera" />
        {open ? "Hide photos" : `${count} photo${count === 1 ? "" : "s"}`}
      </button>
      {open && error && <p className="error">{error}</p>}
      {open && !error && photos === null && <p className="hint">Loading photos…</p>}
      {open && photos && photos.length === 0 && <p className="hint">The photos of this record could not be found.</p>}
      {open && photos && photos.length > 0 && (
        <ul className="thumbs">
          {photos.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="thumb-open" onClick={() => setZoom(p)} aria-label={`Open photo ${i + 1}`}>
                <img src={p.data} alt={`Photo ${i + 1}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {zoom && (
        <div className="photo-viewer" role="dialog" aria-label="Photo" onClick={() => setZoom(null)}>
          <img src={zoom.data} alt="Photo" />
          <p>
            Added by {zoom.by} · Tap to close
          </p>
        </div>
      )}
    </div>
  );
}
