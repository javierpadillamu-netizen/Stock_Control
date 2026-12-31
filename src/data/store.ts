import type { Fields, ListDef, RecordItem } from "../schema";

// Rango de fechas (YYYY-MM-DD, inclusive). Sin rango, se traen todos los registros.
export interface DateRange {
  from: string;
  to: string;
}

// Foto adjunta a un registro. Cada foto es un documento aparte (coleccion photos), con la
// imagen ya comprimida como JPEG en base64, para no pasar el limite de 1 MiB por documento.
export interface Photo {
  id: string;
  recordId: string;
  data: string; // data:image/jpeg;base64,...
  by: string; // nombre de quien la agrego
  created: string; // ISO
}

export interface Store {
  // Registros de la lista, los mas recientes primero
  list(list: ListDef, range?: DateRange): Promise<RecordItem[]>;
  // Con id, el registro se crea con ese id (el de newId, cuando las fotos se guardan antes)
  create(list: ListDef, fields: Fields, id?: string): Promise<RecordItem>;
  update(list: ListDef, id: string, fields: Fields): Promise<RecordItem>;
  // Id para un registro que todavia no se guarda
  newId(): string;
  addPhoto(list: ListDef, recordId: string, data: string, by: Author): Promise<Photo>;
  // Fotos de un registro, en el orden en que se agregaron
  photos(list: ListDef, recordId: string): Promise<Photo[]>;
}

// Cantidad de fotos guardadas en el registro (campo Fotos)
export function photoCount(fields: Fields): number {
  return typeof fields.Fotos === "number" ? fields.Fotos : 0;
}

// Cuenta que registra o corrige: su nombre queda a la vista y su uid identifica la cuenta
export interface Author {
  uid: string;
  name: string;
}

// Campos que se agregan al guardar un registro nuevo
export function newRecordFields(fields: Fields, by: Author): Fields {
  return { ...fields, Title: by.name, createdBy: by.uid, Modificado: false, ModificadoPor: null, modifiedBy: null, FechaModificacion: null };
}

// Campos que se agregan al corregir un registro ya guardado
export function editedRecordFields(fields: Fields, by: Author, now = new Date()): Fields {
  return { ...fields, Modificado: true, ModificadoPor: by.name, modifiedBy: by.uid, FechaModificacion: now.toISOString() };
}

export function inRange(item: RecordItem, range?: DateRange) {
  if (!range) return true;
  const f = String(item.fields.Fecha ?? "");
  return f >= range.from && f <= range.to;
}

// Campos que se agregan al cerrar un registro abierto (End time y Current Reading de Irrigation).
// Cerrar es el segundo paso normal del registro, no una correccion, asi que no lo marca como modificado.
export function closedRecordFields(values: Fields, by: Author): Fields {
  return { ...values, CerradoPor: by.name, closedBy: by.uid };
}

// Id al azar para un registro nuevo (32 caracteres hexadecimales, valido como id de Firestore)
export function newId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}
