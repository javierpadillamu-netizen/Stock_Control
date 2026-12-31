// Fotos de los registros: se comprimen en el telefono antes de guardarlas, para que cada una
// quepa con holgura en un documento de Firestore (maximo 1 MiB) y el plan gratis rinda mas.

// Lado mayor de la foto guardada, en pixeles. Alcanza para ver detalles en pantalla.
export const MAX_SIDE = 1600;
// Tamaño maximo del texto base64 de la foto (unos 220 KB de imagen)
export const MAX_DATA_LENGTH = 300_000;
// Calidades JPEG que se prueban en orden hasta quedar bajo el maximo
const QUALITIES = [0.8, 0.7, 0.6, 0.5, 0.4];

// Medidas de la foto reducida, manteniendo la proporcion
export function fitSize(width: number, height: number, maxSide = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Bytes aproximados de la imagen que guarda un data URL base64
export function dataBytes(data: string): number {
  const base64 = data.slice(data.indexOf(",") + 1);
  return Math.floor((base64.length * 3) / 4);
}

export function formatKb(bytes: number): string {
  return `${Math.round(bytes / 1024)} KB`;
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  // createImageBitmap respeta la orientacion de la camara (EXIF) en los navegadores actuales
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // formato no soportado por createImageBitmap: se intenta con <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("This file is not an image the phone can open");
  }
}

// Reduce y comprime una foto de la camara o la galeria a JPEG. Devuelve un data URL.
export async function compressPhoto(file: File): Promise<string> {
  const img = await decode(file);
  try {
    let { width, height } = fitSize(img.width, img.height);
    // Si ni la calidad mas baja alcanza, se achica la foto y se vuelve a probar
    for (let attempt = 0; attempt < 3; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("The phone could not process the photo");
      // Fondo blanco para imagenes con transparencia (PNG)
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img.source, 0, 0, width, height);
      for (const q of QUALITIES) {
        const data = canvas.toDataURL("image/jpeg", q);
        if (data.length <= MAX_DATA_LENGTH) return data;
      }
      ({ width, height } = fitSize(width, height, Math.round(Math.max(width, height) * 0.75)));
    }
    throw new Error("The photo is too large");
  } finally {
    img.close();
  }
}
