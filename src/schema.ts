// Definicion de los registros de cada flujo. Las claves (key) son los nombres
// internos de las columnas en SharePoint, los mismos que crea crear-listas.ps1.

export const TURNOS = ["Am", "Day", "Night"];

export const AREAS: Record<string, string[]> = {
  Argyle: ["B1", "B2", "B3", "B4", "B5", "B6"],
  Forestry: ["C1", "C2"],
  "Irrigation Ride": ["D1"],
  "Western Paddocks": ["F1", "F2", "G1", "G2"],
  "Swan Gully South": ["A1", "A2", "A3", "A4", "H1", "I1", "J1"],
  "Swan Gully North": ["H2", "H3", "I2", "J2"],
};

export const PONDS = [
  "Anaerobic Pond 1",
  "Anaerobic Pond 2",
  "Anaerobic Pond 3",
  "Facultative Pond 4",
  "Aeration Pond 5",
  "Cover Anaerobic Lagoon G1",
  "Cover Anaerobic Lagoon G2",
  "Cover Anaerobic Lagoon G3",
  "WWS Pond 10",
  "Lagoon 7",
  "Lagoon 8",
  "Lagoon 9",
];

// Sitios de muestreo de Surface Monitoring y su Site ID, que se completa solo
export const SAMPLE_SITES: Record<string, string> = {
  "Swan Gully Upstream": "SGUP",
  "Swan Gully Downstream": "SGDW",
  "Sandy Creek Upstream": "SCUP",
  "Sandy Creek Downstream": "SCDW",
  "Trap Dam North": "TDN",
  "Trap Dam South": "TDS",
};

// Puntos de muestreo de Water Quality. Los ponds se miden a la entrada (In) y a la salida (Out)
// con DO; el resto solo a la salida (Out) y sin DO.
export const SAMPLE_POINTS = ["Hydrolysis Tank", "G2", "G3", "Labyrinth", "Pond 5", "Pond 6", "Pond 7", "Pond 8", "Pond 9"];
const OUT_ONLY_POINTS = ["Hydrolysis Tank", "G2", "G3", "Labyrinth"];
// Puntos de Water Quality donde se sacan fotos
export const PHOTO_POINTS = ["Labyrinth", "Pond 5", "Pond 6", "Pond 7", "Pond 8", "Pond 9"];
export const isPondPoint = (v: Fields) => typeof v.SamplePoint === "string" && SAMPLE_POINTS.includes(v.SamplePoint) && !OUT_ONLY_POINTS.includes(v.SamplePoint);
const hasSamplePoint = (v: Fields) => typeof v.SamplePoint === "string" && SAMPLE_POINTS.includes(v.SamplePoint);

// Ponds desde donde se riega en Irrigation
export const IRRIGATION_PONDS = ["8", "9"];

export const PRODUCTOS = [
  "Poultry Meal (PM)",
  "Mixed Species (MBM)",
  "Tallow (MST)",
  "Poultry Oil (PO)",
  "Feather Meal (FM)",
  "Blood Meal (BM)",
];

export const PITS = ["1", "2", "3", "4", "5", "6", "7", "8"];

// Donde se almacena el producto. Cake Bin y Silo tienen capacidad maxima por producto o silo (t).
export const ALMACENAMIENTO = ["Cake Bin", "Silo", "Bulk Bags", "Container"];

export const CAPACIDAD: Record<string, Record<string, number>> = {
  "Cake Bin": {
    "Poultry Meal (PM)": 10,
    "Mixed Species (MBM)": 80,
    "Feather Meal (FM)": 15,
  },
  Silo: {
    Ingham: 70,
    Feather: 50,
    "Meal 1": 50,
    "Meal 2": 50,
    "MBM 1": 50,
    "MBM 2": 50,
  },
};

// En Cake Bin y Silo solo se eligen los productos o silos con capacidad; en el resto, cualquier producto
const PRODUCTO_POR_ALMACENAMIENTO: Record<string, string[]> = {
  "Cake Bin": Object.keys(CAPACIDAD["Cake Bin"]),
  Silo: Object.keys(CAPACIDAD.Silo),
  "Bulk Bags": PRODUCTOS,
  Container: PRODUCTOS,
};

export function capacityFor(values: Fields): number | undefined {
  const lugar = values.Almacenamiento;
  const item = values.Producto;
  if (typeof lugar !== "string" || typeof item !== "string") return undefined;
  return CAPACIDAD[lugar]?.[item];
}

export type FieldType = "date" | "time" | "number" | "choice" | "text";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  // Para una opcion que depende de otra (Subarea depende de Area)
  dependsOn?: {
    key: string;
    options: Record<string, string[]>;
    // Texto del selector mientras no se elige el campo del que depende
    placeholder: string;
    // Etiqueta distinta segun el valor elegido (en Silo se elige el silo, no el producto)
    labels?: Record<string, string>;
  };
  // Valor maximo permitido segun los demas campos (capacidad del Cake Bin o Silo)
  max?: (values: Fields) => number | undefined;
  // Se completa solo con la fecha u hora del momento en que se guarda; no aparece al registrar
  auto?: boolean;
  // Se calcula a partir de otros campos al guardar (Site ID segun Sample Site); nunca se escribe a mano
  computed?: (values: Fields) => FieldValue;
  // Campo del que sale el valor calculado; bajo ese campo se muestra el resultado
  computedFrom?: string;
  // Puede quedar vacio (Comments)
  optional?: boolean;
  // Acepta numeros negativos (Eh, temperatura)
  signed?: boolean;
  // Texto de varias lineas
  multiline?: boolean;
  // Se completa al cerrar el registro (hora de termino y lectura actual de Irrigation): no aparece
  // al crearlo. Mientras la hora de termino esta vacia, el registro queda abierto (Open)
  closing?: boolean;
  // Se elige tocando una de las opciones (Yes / No), sin ninguna preseleccionada
  buttons?: boolean;
  // Rango normal de la lectura. Fuera de el se muestra una alerta, pero se puede guardar igual
  target?: Target;
  // El campo solo aplica segun otros campos (lecturas In y DO solo en los ponds de Water Quality).
  // Si no aplica, no se muestra, no se valida y se guarda vacio.
  showIf?: (values: Fields) => boolean;
}

// El campo aplica a este registro (no tiene showIf, o su condicion se cumple)
export function applies(field: FieldDef, values: Fields): boolean {
  return !field.showIf || field.showIf(values);
}

// Rango normal: min y max incluyen los extremos (pH 7.8–8.3); above exige un valor
// estrictamente mayor (DO > 1.0 mg/L)
export interface Target {
  min?: number;
  max?: number;
  above?: number;
  unit?: string;
}

export type ListKey = "irrigation" | "river" | "wastewater" | "ponds" | "surfaceMonitoring" | "dailyMonitoring" | "waterQuality" | "productionStock" | "stockOnhand" | "pits";

// Lectura de medidor: el consumo es la lectura actual menos la anterior. Al registrar,
// la lectura anterior se completa con la ultima lectura actual guardada para la misma
// combinacion de campos (en Irrigation: Pond + Area + Sub-area).
export interface MeterDef {
  previous: string; // clave de la lectura anterior
  current: string; // clave de la lectura actual
  groupBy: string[]; // campos que identifican el medidor
  usageLabel: string; // columna de la diferencia en el Excel
  legacyKey?: string; // campo de los registros antiguos que ya traian el consumo
}

// Duracion entre dos horas del registro, en horas con decimales (columna del Excel)
export interface DurationDef {
  start: string; // clave de la hora de inicio
  end: string; // clave de la hora de termino
  label: string; // columna en el Excel
}

export interface ListDef {
  key: ListKey;
  title: string; // nombre de la lista en SharePoint
  flow: "Water" | "Stock" | "Pits";
  fields: FieldDef[];
  meter?: MeterDef;
  duration?: DurationDef;
  // Cuantas fotos se pueden adjuntar a cada registro. Sin este valor, el formulario no ofrece fotos.
  photos?: number;
  // Las fotos solo se ofrecen segun otros campos (en Water Quality, solo en Labyrinth y Ponds 5 a 9)
  photosIf?: (values: Fields) => boolean;
}

// Fotos por registro en los formularios que las ofrecen
export const MAX_PHOTOS = 3;

// El formulario ofrece fotos para estos valores
export function photosApply(list: ListDef, values: Fields): boolean {
  return !!list.photos && (!list.photosIf || list.photosIf(values));
}

const YES_NO = ["Yes", "No"];

const fecha: FieldDef = { key: "Fecha", label: "Date", type: "date" };
const hora: FieldDef = { key: "Hora", label: "Time", type: "time" };
const turno: FieldDef = { key: "Turno", label: "Shift", type: "choice", options: TURNOS };

// Production Stock y Stock Onhand se registran con los mismos campos, en listas separadas
const stockFields: FieldDef[] = [
  fecha,
  turno,
  { key: "Almacenamiento", label: "Storage", type: "choice", options: ALMACENAMIENTO },
  {
    key: "Producto",
    label: "Product",
    type: "choice",
    dependsOn: {
      key: "Almacenamiento",
      options: PRODUCTO_POR_ALMACENAMIENTO,
      placeholder: "Select the storage first",
      labels: { Silo: "Silo" },
    },
  },
  { key: "StockTn", label: "Stock (t)", type: "number", max: capacityFor },
];

export const LISTS: Record<ListKey, ListDef> = {
  irrigation: {
    key: "irrigation",
    title: "Irrigation",
    flow: "Water",
    fields: [
      fecha,
      { key: "HoraInicio", label: "Start time", type: "time" },
      { key: "HoraTermino", label: "End time", type: "time", closing: true },
      { key: "Pond", label: "Pond", type: "choice", options: IRRIGATION_PONDS },
      { key: "Area", label: "Area", type: "choice", options: Object.keys(AREAS) },
      {
        key: "Subarea",
        label: "Sub-area",
        type: "choice",
        dependsOn: { key: "Area", options: AREAS, placeholder: "Select an area first" },
      },
      { key: "LecturaAnterior", label: "Previous Reading (ML)", type: "number" },
      { key: "LecturaActual", label: "Current Reading (ML)", type: "number", closing: true },
    ],
    meter: {
      previous: "LecturaAnterior",
      current: "LecturaActual",
      groupBy: ["Pond", "Area", "Subarea"],
      usageLabel: "Used (ML)",
      legacyKey: "Ml",
    },
    duration: { start: "HoraInicio", end: "HoraTermino", label: "Hours" },
  },
  river: {
    key: "river",
    title: "River",
    flow: "Water",
    fields: [fecha, hora, { key: "Ml", label: "River Water (Ml)", type: "number" }],
  },
  wastewater: {
    key: "wastewater",
    title: "Waste Water",
    flow: "Water",
    fields: [fecha, hora, { key: "Ml", label: "Waste Water (Ml)", type: "number" }],
  },
  ponds: {
    key: "ponds",
    title: "Ponds",
    flow: "Water",
    fields: [
      fecha,
      hora,
      { key: "Pond", label: "Pond", type: "choice", options: PONDS },
      { key: "ProfundidadCm", label: "Available depth (cm)", type: "number" },
    ],
  },
  surfaceMonitoring: {
    key: "surfaceMonitoring",
    photos: MAX_PHOTOS,
    title: "Surface Monitoring",
    flow: "Water",
    fields: [
      { ...fecha, auto: true },
      { ...hora, auto: true },
      { key: "SampleID", label: "Sample ID", type: "text" },
      { key: "SampleSite", label: "Sample Site", type: "choice", options: Object.keys(SAMPLE_SITES) },
      {
        key: "SiteID",
        label: "Site ID",
        type: "text",
        computedFrom: "SampleSite",
        computed: (v) => (typeof v.SampleSite === "string" ? (SAMPLE_SITES[v.SampleSite] ?? null) : null),
      },
      { key: "DO", label: "DO (mg.l-1)", type: "number" },
      { key: "EC", label: "EC (uS)", type: "number" },
      { key: "pH", label: "pH", type: "number" },
      { key: "Eh", label: "Eh (mV)", type: "number", signed: true },
      { key: "Temp", label: "Temp. (°C)", type: "number", signed: true },
      { key: "Turbidity", label: "Turbidity (NTU)", type: "number" },
      { key: "Comments", label: "Comments", type: "text", optional: true, multiline: true },
    ],
  },
  dailyMonitoring: {
    key: "dailyMonitoring",
    title: "Daily Monitoring",
    flow: "Water",
    fields: [
      { ...fecha, auto: true },
      { ...hora, auto: true },
      { key: "Pond5pH", label: "Pond 5 pH (Inlet End)", type: "number", target: { min: 7.8, max: 8.3 } },
      { key: "Pond6pH", label: "Pond 6 pH", type: "number", target: { min: 7.5, max: 7.8 } },
      { key: "G3OutletpH", label: "G3 Outlet pH", type: "number", target: { min: 7.0, max: 7.4 } },
      { key: "G3Flow", label: "G3 Flow (ML/day)", type: "number" },
      { key: "G3CoverGasSteady", label: "G3 Cover Lifted / Gas Steady?", type: "choice", options: YES_NO, buttons: true },
      { key: "G3OutletClear", label: "G3 Outlet Water Clear?", type: "choice", options: YES_NO, buttons: true },
      { key: "LinePond5InletOK", label: "Line & Pond 5 Inlet OK?", type: "choice", options: YES_NO, buttons: true },
      { key: "RottenEggSmell", label: "Strong Rotten-Egg Smell?", type: "choice", options: YES_NO, buttons: true },
      { key: "Pond5DOInlet", label: "Pond 5 DO (Inlet End) (mg/L)", type: "number", target: { above: 1.0, unit: "mg/L" } },
      { key: "Pond5DOOutlet", label: "Pond 5 DO (Outlet End) (mg/L)", type: "number", target: { above: 1.0, unit: "mg/L" } },
    ],
  },
  waterQuality: {
    key: "waterQuality",
    photos: MAX_PHOTOS,
    photosIf: (v) => typeof v.SamplePoint === "string" && PHOTO_POINTS.includes(v.SamplePoint),
    title: "Water Quality",
    flow: "Water",
    fields: [
      { ...fecha, auto: true },
      { ...hora, auto: true },
      { key: "SamplePoint", label: "Sample Point", type: "choice", options: SAMPLE_POINTS },
      { key: "pHIn", label: "pH In", type: "number", showIf: isPondPoint },
      { key: "ECIn", label: "EC In (uS)", type: "number", showIf: isPondPoint },
      { key: "TempIn", label: "Temperature In (°C)", type: "number", signed: true, showIf: isPondPoint },
      { key: "DOIn", label: "DO In (mg/L)", type: "number", showIf: isPondPoint },
      { key: "pHOut", label: "pH Out", type: "number", showIf: hasSamplePoint },
      { key: "ECOut", label: "EC Out (uS)", type: "number", showIf: hasSamplePoint },
      { key: "TempOut", label: "Temperature Out (°C)", type: "number", signed: true, showIf: hasSamplePoint },
      { key: "DOOut", label: "DO Out (mg/L)", type: "number", showIf: isPondPoint },
    ],
  },
  productionStock: { key: "productionStock", title: "Production Stock", flow: "Stock", fields: stockFields },
  stockOnhand: { key: "stockOnhand", title: "Stock Onhand", flow: "Stock", fields: stockFields },
  pits: {
    key: "pits",
    title: "Pits",
    flow: "Pits",
    fields: [
      fecha,
      turno,
      { key: "NumeroPit", label: "Pit number", type: "choice", options: PITS },
      { key: "CantidadTn", label: "Product quantity (t)", type: "number" },
    ],
  },
};

export type FieldValue = string | number | boolean | null;
export type Fields = Record<string, FieldValue>;

// Un registro guardado. Ademas de los campos del flujo lleva los de control:
// Title (Ingresado por), Modificado, ModificadoPor y FechaModificacion.
export interface RecordItem {
  id: string;
  created: string; // ISO, fecha de ingreso
  fields: Fields;
}

// Texto del rango normal: "7.8–8.3" o "> 1.0 mg/L"
export function targetLabel(t: Target): string {
  const unit = t.unit ? ` ${t.unit}` : "";
  const n = (x: number) => x.toFixed(Math.max(1, (String(x).split(".")[1] ?? "").length));
  if (t.above !== undefined) return `> ${n(t.above)}${unit}`;
  if (t.min !== undefined && t.max !== undefined) return `${n(t.min)}–${n(t.max)}${unit}`;
  if (t.min !== undefined) return `≥ ${n(t.min)}${unit}`;
  if (t.max !== undefined) return `≤ ${n(t.max)}${unit}`;
  return "";
}

// La lectura esta fuera del rango normal. Un campo vacio o sin rango no tiene alerta.
export function outsideTarget(field: FieldDef, value: FieldValue | undefined): boolean {
  const t = field.target;
  if (!t || typeof value !== "number" || !Number.isFinite(value)) return false;
  if (t.above !== undefined && !(value > t.above)) return true;
  if (t.min !== undefined && value < t.min) return true;
  if (t.max !== undefined && value > t.max) return true;
  return false;
}

// Alerta junto al campo: "Outside normal range. Reading 7.6, target 7.8–8.3."
// shown es la lectura tal como se escribio (1.0 y no 1)
export function targetAlert(field: FieldDef, value: FieldValue | undefined, shown?: string): string | null {
  if (!field.target || !outsideTarget(field, value)) return null;
  return `Outside normal range. Reading ${shown || String(value)}, target ${targetLabel(field.target)}.`;
}

export function labelFor(field: FieldDef, values: Fields): string {
  const parent = field.dependsOn ? values[field.dependsOn.key] : undefined;
  return (typeof parent === "string" && field.dependsOn?.labels?.[parent]) || field.label;
}

export function optionsFor(field: FieldDef, values: Fields): string[] {
  if (field.dependsOn) {
    const parent = values[field.dependsOn.key];
    return typeof parent === "string" ? (field.dependsOn.options[parent] ?? []) : [];
  }
  return field.options ?? [];
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const isEmpty = (v: FieldValue | undefined) => v === null || v === undefined || v === "";

// Devuelve un mensaje por cada campo con error; un objeto vacio si todo esta bien.
// Los campos de cierre pueden quedar vacios, salvo al cerrar (closing: true).
export function validate(list: ListDef, values: Fields, opts: { closing?: boolean } = {}): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of list.fields) {
    if (!applies(f, values)) continue;
    const v = values[f.key];
    if (isEmpty(v)) {
      if (f.optional || (f.closing && !opts.closing)) continue;
      errors[f.key] = "Required";
      continue;
    }
    if (f.type === "time" && !TIME_RE.test(String(v))) errors[f.key] = "Use the hh:mm format";
    if (f.type === "date" && !DATE_RE.test(String(v))) errors[f.key] = "Enter a valid date";
    if (f.type === "number" && (typeof v !== "number" || !Number.isFinite(v) || (!f.signed && v < 0)))
      errors[f.key] = f.signed ? "Enter a number" : "Enter a number of 0 or more";
    if (f.type === "choice" && !optionsFor(f, values).includes(String(v)))
      errors[f.key] = "Select an option from the list";
    const max = f.max?.(values);
    if (!errors[f.key] && max !== undefined && typeof v === "number" && v > max)
      errors[f.key] = `Exceeds the capacity of ${max} t`;
  }
  const m = list.meter;
  if (m && !errors[m.previous] && !errors[m.current] && !isEmpty(values[m.current]) && Number(values[m.current]) < Number(values[m.previous]))
    errors[m.current] = "Must be equal to or greater than the previous reading";
  return errors;
}

// Consumo de un registro: actual - anterior. Los registros antiguos traen el consumo en legacyKey.
export function usageOf(list: ListDef, fields: Fields): number | null {
  const m = list.meter;
  if (!m) return null;
  const prev = fields[m.previous];
  const cur = fields[m.current];
  if (typeof prev === "number" && typeof cur === "number") return Math.round((cur - prev) * 1e6) / 1e6;
  const old = m.legacyKey ? fields[m.legacyKey] : null;
  return typeof old === "number" ? old : null;
}

// Ultimo registro guardado del mismo medidor (mismos valores en groupBy), segun fecha,
// hora de termino y momento de ingreso. Sirve para completar la lectura anterior.
export function lastReading(list: ListDef, items: RecordItem[], values: Fields): RecordItem | null {
  const m = list.meter;
  if (!m) return null;
  if (m.groupBy.some((k) => values[k] === null || values[k] === undefined || values[k] === "")) return null;
  let best: RecordItem | null = null;
  let bestKey = "";
  for (const it of items) {
    if (typeof it.fields[m.current] !== "number") continue;
    if (m.groupBy.some((k) => String(it.fields[k] ?? "") !== String(values[k]))) continue;
    const key = `${it.fields.Fecha ?? ""}|${it.fields.HoraTermino ?? it.fields.HoraInicio ?? it.fields.Hora ?? ""}|${it.created}`;
    if (!best || key > bestKey) {
      best = it;
      bestKey = key;
    }
  }
  return best;
}

// Campos que se completan al cerrar (End time y Current Reading en Irrigation)
export function closingFields(list: ListDef): FieldDef[] {
  return list.fields.filter((f) => f.closing);
}

// Campo que marca el cierre (End time en Irrigation), si la lista lo tiene
export function closingField(list: ListDef): FieldDef | undefined {
  return list.fields.find((f) => f.closing && f.type === "time");
}

// Un registro sigue abierto (Open) mientras no tenga la hora de termino.
// Los registros antiguos ya traen ambas horas, asi que quedan cerrados (Closed).
export function isOpen(list: ListDef, fields: Fields): boolean {
  const f = closingField(list);
  if (!f) return false;
  return isEmpty(fields[f.key]);
}

function minutesOf(time: FieldValue): number | null {
  if (typeof time !== "string" || !TIME_RE.test(time)) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Minutos entre inicio y termino. Si el termino es menor, la irrigacion paso la medianoche.
export function durationMinutes(start: FieldValue, end: FieldValue): number | null {
  const a = minutesOf(start);
  const b = minutesOf(end);
  if (a === null || b === null) return null;
  return b >= a ? b - a : b + 24 * 60 - a;
}

// Horas con decimales entre inicio y termino (8.5). Solo hay una fecha (la de inicio), asi que
// si el termino es menor que el inicio se entiende que termino al dia siguiente.
// Vacio mientras la irrigacion sigue abierta.
export function durationHours(list: ListDef, fields: Fields): number | null {
  const d = list.duration;
  if (!d) return null;
  const min = durationMinutes(fields[d.start], fields[d.end]);
  return min === null ? null : Math.round((min / 60) * 100) / 100;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

// Minutos que lleva abierta una irrigacion que empezo en fecha (YYYY-MM-DD) y hora (hh:mm)
export function elapsedMinutes(date: FieldValue, time: FieldValue, now = new Date()): number | null {
  if (typeof date !== "string" || !DATE_RE.test(date) || minutesOf(time) === null) return null;
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = String(time).split(":").map(Number);
  const start = new Date(y, mo - 1, d, h, mi);
  return Math.max(0, Math.floor((now.getTime() - start.getTime()) / 60000));
}

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
