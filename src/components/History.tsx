import { useCallback, useEffect, useRef, useState } from "react";
import { LISTS, applies, closingField, durationMinutes, formatDuration, isOpen, labelFor, outsideTarget, targetLabel, today, usageOf, type ListDef, type RecordItem } from "../schema";
import { store } from "../data";
import { exportToExcel } from "../data/exportExcel";
import { RecordForm } from "./RecordForm";
import { photoCount, type Author } from "../data/store";
import { RecordPhotos } from "./Photos";
import { authErrorMessage } from "../auth";

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });
}

export function History({ list, author, canEdit }: { list: ListDef; author: Author; canEdit: boolean }) {
  const [from, setFrom] = useState(() => daysAgo(6));
  const [to, setTo] = useState(today);
  const [items, setItems] = useState<RecordItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<RecordItem | null>(null);

  const [exporting, setExporting] = useState(false);

  // Cada carga lleva un numero; si el usuario cambia de lista o de fechas antes de que
  // llegue la respuesta, la respuesta vieja se descarta.
  const loadId = useRef(0);
  const load = useCallback(async () => {
    const id = ++loadId.current;
    setError(null);
    try {
      const result = await store.list(list, { from, to });
      if (id === loadId.current) setItems(result);
    } catch (e) {
      if (id === loadId.current) setError(authErrorMessage(e));
    }
  }, [list, from, to]);

  // Todas las listas en un solo archivo, con el formato de "Registros Water Stock Pits"
  async function exportAll() {
    setExporting(true);
    setError(null);
    try {
      const lists = Object.values(LISTS);
      const sheets = await Promise.all(lists.map(async (l) => ({ list: l, items: await store.list(l, { from, to }) })));
      await exportToExcel(sheets, `Production Records ${from} to ${to}.xlsx`);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    setItems(null);
    setEditing(null);
    void load();
  }, [load]);

  const shown = items ?? [];
  const closes = closingField(list);

  if (editing && canEdit) {
    return (
      <div>
        <p className="hint">
          Editing a record entered by {String(editing.fields.Title ?? "")}. When you save, it will be marked as modified by {author.name}.
        </p>
        <RecordForm
          list={list}
          author={author}
          editing={editing}
          onSaved={(item) => {
            setItems((prev) => (prev ?? []).map((it) => (it.id === item.id ? item : it)));
            setEditing(null);
          }}
        />
        <button className="link" onClick={() => setEditing(null)}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="row">
        <div className="field">
          <label htmlFor="h-from">From</label>
          <input id="h-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="h-to">To</label>
          <input id="h-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <button
        className="secondary"
        disabled={shown.length === 0}
        onClick={() => void exportToExcel([{ list, items: shown }], `${list.title} ${from} to ${to}.xlsx`)}
      >
        Export {list.title} to Excel ({shown.length})
      </button>
      <button className="secondary" disabled={exporting} onClick={() => void exportAll()}>
        {exporting ? "Preparing…" : "Export all records to Excel"}
      </button>
      {error && <p className="notice bad">{error}</p>}
      {items === null && !error && <p className="hint">Loading…</p>}
      {items !== null && shown.length === 0 && <p className="hint">No records for these dates.</p>}
      <ul className="records">
        {shown.map((it) => (
          <li key={it.id} className={it.fields.Modificado ? "record modified" : "record"}>
            <div className="record-main">
              {closes &&
                (isOpen(list, it.fields) ? <span className="status open">Open</span> : <span className="status closed">Closed</span>)}
              {list.fields
                // Mientras esta Open no se muestran los campos que se completan al cerrar
                // ni los que no aplican al registro (lecturas In y DO fuera de los ponds)
                .filter((f) => !(f.closing && isOpen(list, it.fields)) && applies(f, it.fields))
                .map((f) => (
                <span
                  key={f.key}
                  className={outsideTarget(f, it.fields[f.key]) ? "out-of-range" : undefined}
                  title={f.target && outsideTarget(f, it.fields[f.key]) ? `Outside normal range. Target ${targetLabel(f.target)}` : undefined}
                >
                  <small>{labelFor(f, it.fields)}</small> {String(it.fields[f.key] ?? "")}
                </span>
              ))}
              {closes && !isOpen(list, it.fields) && durationMinutes(it.fields.HoraInicio, it.fields[closes.key]) !== null && (
                <span>
                  <small>Duration</small> {formatDuration(durationMinutes(it.fields.HoraInicio, it.fields[closes.key])!)}
                </span>
              )}
              {list.meter && !isOpen(list, it.fields) && (
                <span>
                  <small>{list.meter.usageLabel}</small> {usageOf(list, it.fields) ?? ""}
                </span>
              )}
            </div>
            <div className="record-meta">
              Entered by {String(it.fields.Title ?? "")} · {formatDate(it.created)}
              {typeof it.fields.CerradoPor === "string" && ` · Closed by ${it.fields.CerradoPor}`}
              {it.fields.Modificado && (
                <span className="badge">
                  Modified by {String(it.fields.ModificadoPor ?? "")}
                  {typeof it.fields.FechaModificacion === "string" && ` · ${formatDate(it.fields.FechaModificacion)}`}
                </span>
              )}
            </div>
            {photoCount(it.fields) > 0 && <RecordPhotos list={list} recordId={it.id} count={photoCount(it.fields)} />}
            {canEdit && (
              <button className="link" onClick={() => setEditing(it)}>
                Edit
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
