import { describe, expect, it } from "vitest";
import { dataBytes, fitSize } from "./photos";
import { LISTS, photosApply } from "./schema";
import { photoCount } from "./data/store";

describe("fotos", () => {
  it("reduce el lado mayor a 1600 px manteniendo la proporcion", () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });

  it("no agranda fotos pequeñas", () => {
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("calcula los bytes de la imagen de un data URL", () => {
    expect(dataBytes("data:image/jpeg;base64,AAAA")).toBe(3);
  });

  it("ofrece fotos solo en Surface Monitoring y Water Quality", () => {
    const withPhotos = Object.values(LISTS).filter((l) => l.photos).map((l) => l.key);
    expect(withPhotos).toEqual(["surfaceMonitoring", "waterQuality"]);
    expect(photosApply(LISTS.surfaceMonitoring, {})).toBe(true);
  });

  it("en Water Quality, solo en Labyrinth y Ponds 5 a 9", () => {
    const wq = LISTS.waterQuality;
    for (const p of ["Labyrinth", "Pond 5", "Pond 6", "Pond 7", "Pond 8", "Pond 9"]) expect(photosApply(wq, { SamplePoint: p })).toBe(true);
    for (const p of ["Hydrolysis Tank", "G2", "G3"]) expect(photosApply(wq, { SamplePoint: p })).toBe(false);
    expect(photosApply(wq, {})).toBe(false);
  });

  it("cuenta las fotos guardadas en el registro", () => {
    expect(photoCount({ Fotos: 2 })).toBe(2);
    expect(photoCount({})).toBe(0);
  });
});
