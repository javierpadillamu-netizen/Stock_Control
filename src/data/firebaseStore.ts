import {
  addDoc,
  collection,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  setDoc,
  doc,
  where,
  type DocumentData,
  type QueryConstraint,
} from "firebase/firestore";
import type { Fields, ListDef, RecordItem } from "../schema";
import { auth, db } from "./firebase";
import { newId, type Photo, type Store } from "./store";

// Cada lista es una coleccion de Firestore con el mismo nombre que su clave (irrigation, river, ...).
// Las reglas de Firestore exigen una cuenta con rol; la app solo llega aqui con la sesion abierta.
function ready() {
  return auth.authStateReady();
}

function toItem(list: ListDef, id: string, data: DocumentData): RecordItem {
  const fields: Fields = {};
  for (const key of ["Title", "Modificado", "ModificadoPor", "FechaModificacion", "CerradoPor", "Fotos", ...list.fields.map((f) => f.key), ...(list.meter?.legacyKey ? [list.meter.legacyKey] : [])]) {
    fields[key] = data[key] ?? null;
  }
  fields.Modificado = fields.Modificado === true;
  const created = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
  return { id, created, fields };
}

export const firebaseStore: Store = {
  async list(list, range) {
    await ready();
    const constraints: QueryConstraint[] = range
      ? [where("Fecha", ">=", range.from), where("Fecha", "<=", range.to), orderBy("Fecha", "desc")]
      : [orderBy("Fecha", "desc")];
    const snap = await getDocs(query(collection(db, list.key), ...constraints));
    return snap.docs.map((d) => toItem(list, d.id, d.data())).sort((a, b) => b.created.localeCompare(a.created));
  },
  async create(list, fields, id) {
    await ready();
    const data = { ...fields, createdAt: serverTimestamp() };
    let recordId = id;
    if (recordId) await setDoc(doc(db, list.key, recordId), data);
    else recordId = (await addDoc(collection(db, list.key), data)).id;
    return toItem(list, recordId, { ...fields, createdAt: Timestamp.now() });
  },
  async update(list, id, fields) {
    await ready();
    const ref = doc(db, list.key, id);
    await updateDoc(ref, fields);
    const snap = await getDoc(ref);
    return toItem(list, id, snap.data() ?? {});
  },
  newId,
  // Las fotos van en la coleccion photos, una por documento, con la lista y el registro al que pertenecen
  async addPhoto(list, recordId, data, by) {
    await ready();
    const ref = await addDoc(collection(db, PHOTOS), {
      list: list.key,
      recordId,
      data,
      createdBy: by.uid,
      Title: by.name,
      createdAt: serverTimestamp(),
    });
    return { id: ref.id, recordId, data, by: by.name, created: new Date().toISOString() };
  },
  async photos(list, recordId) {
    await ready();
    // Dos filtros de igualdad no necesitan indice compuesto; el orden se hace aqui
    const snap = await getDocs(query(collection(db, PHOTOS), where("list", "==", list.key), where("recordId", "==", recordId)));
    return snap.docs
      .map((d): Photo => {
        const p = d.data();
        const created = p.createdAt instanceof Timestamp ? p.createdAt.toDate().toISOString() : new Date().toISOString();
        return { id: d.id, recordId, data: String(p.data ?? ""), by: String(p.Title ?? ""), created };
      })
      .sort((a, b) => a.created.localeCompare(b.created));
  },
};

const PHOTOS = "photos";
