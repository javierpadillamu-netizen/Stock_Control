import { describe, expect, it } from "vitest";
import { toLocalDateTime } from "./exportExcel";

describe("toLocalDateTime", () => {
  it("muestra en Excel la hora local, no UTC", () => {
    const iso = "2026-11-25T21:54:13.000Z";
    const local = new Date(iso);
    const out = toLocalDateTime(iso)!;
    expect(out.getUTCHours()).toBe(local.getHours());
    expect(out.getUTCDate()).toBe(local.getDate());
    expect(out.getUTCMinutes()).toBe(54);
  });
  it("ignora valores vacios", () => {
    expect(toLocalDateTime(null)).toBeNull();
    expect(toLocalDateTime("x")).toBeNull();
  });
});
