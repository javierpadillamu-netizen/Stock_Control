import { durationHours, outsideTarget, usageOf, type ListDef, type RecordItem } from "../schema";

export interface Sheet {
  list: ListDef;
  items: RecordItem[];
}

// Descarga un .xlsx con una hoja por lista, con las mismas hojas y columnas que
// "Registros Water Stock Pits.xlsx". Las filas modificadas van en amarillo.
export async function exportToExcel(sheets: Sheet[], fileName: string) {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  for (const { list, items } of sheets) addSheet(wb.addWorksheet(list.title), list, items);

  const buffer = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

type Worksheet = import("exceljs").Worksheet;

const USAGE = "_usage";
const HOURS = "_hours";

function addSheet(ws: Worksheet, list: ListDef, items: RecordItem[]) {
  const meter = list.meter;
  const duration = list.duration;
  ws.columns = [
    ...list.fields.map((f) => ({ header: f.label, key: f.key, width: Math.max(14, f.label.length + 4) })),
    ...(meter ? [{ header: meter.usageLabel, key: USAGE, width: Math.max(14, meter.usageLabel.length + 4) }] : []),
    ...(duration ? [{ header: duration.label, key: HOURS, width: 10 }] : []),
    ...(list.photos ? [{ header: "Photos", key: "Fotos", width: 10 }] : []),
    { header: "Entered by", key: "Title", width: 20 },
    { header: "Entered at", key: "_created", width: 20 },
    { header: "Modified", key: "Modificado", width: 12 },
    { header: "Modified by", key: "ModificadoPor", width: 20 },
    { header: "Modified at", key: "FechaModificacion", width: 22 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2C3E50" } };

  for (const item of items) {
    const f = item.fields;
    const row = ws.addRow({
      ...Object.fromEntries(list.fields.map((d) => [d.key, d.type === "date" ? toDate(f[d.key]) : f[d.key]])),
      Fotos: typeof f.Fotos === "number" ? f.Fotos : 0,
      Title: f.Title,
      _created: toLocalDateTime(item.created),
      Modificado: f.Modificado ? "Yes" : "No",
      ModificadoPor: f.ModificadoPor,
      FechaModificacion: toLocalDateTime(f.FechaModificacion),
    });
    // Consumo: formula Current - Previous, para que se recalcule si se corrige una lectura en el Excel.
    // Los registros antiguos sin lecturas muestran el consumo que traian.
    if (meter) {
      const cell = row.getCell(USAGE);
      const prev = ws.getColumn(meter.previous).letter;
      const cur = ws.getColumn(meter.current).letter;
      const result = usageOf(list, f);
      if (typeof f[meter.previous] === "number" && typeof f[meter.current] === "number")
        cell.value = { formula: `${cur}${row.number}-${prev}${row.number}`, result: result ?? undefined };
      else cell.value = result;
    }
    // Horas de irrigacion (End - Start). Si pasa la medianoche, termina al dia siguiente
    if (duration) row.getCell(HOURS).value = durationHours(list, f);
    if (f.Modificado) row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } };
    // Lecturas fuera del rango normal (Daily Monitoring) en rojo
    for (const d of list.fields)
      if (outsideTarget(d, f[d.key])) row.getCell(d.key).font = { bold: true, color: { argb: "FFC0392B" } };
  }

  for (const d of list.fields) if (d.type === "date") ws.getColumn(d.key).numFmt = "dd-mm-yyyy";
  if (duration) ws.getColumn(HOURS).numFmt = "0.00";
  ws.getColumn("_created").numFmt = "dd-mm-yyyy hh:mm";
  ws.getColumn("FechaModificacion").numFmt = "dd-mm-yyyy hh:mm";
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

// YYYY-MM-DD a fecha de Excel sin corrimiento por zona horaria
function toDate(v: unknown) {
  if (typeof v !== "string") return null;
  const [y, m, d] = v.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

// Instante ISO (UTC) a fecha y hora de Excel en la hora local del equipo.
// Excel no tiene zona horaria y ExcelJS escribe las fechas en UTC, asi que se
// pasan los componentes locales como si fueran UTC (p. ej. Brisbane, UTC+10).
export function toLocalDateTime(v: unknown) {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()));
}
