import { describe, expect, it } from "vitest";
import { MARK_PATHS, MARK_STOPS } from "@/components/brand/markGeometry";
import {
  BAND_COUNT,
  MARK_BOTTOM,
  MARK_TOP,
  clipBand,
  createRng,
  parsePath,
  polygonArea,
  sampleMarkGradient,
  sliceMark,
} from "./markSlices";

describe("parsePath", () => {
  it("reads the left stroke of the A", () => {
    expect(parsePath(MARK_PATHS[0])).toEqual([
      { x: 18, y: 0.6 },
      { x: 27.3, y: 0.6 },
      { x: 10.6, y: 38.6 },
      { x: 0.6, y: 38.6 },
    ]);
  });

  it("rejects commands it does not support", () => {
    expect(() => parsePath("M0 0C1 1 2 2 3 3Z")).toThrow(/Unsupported/);
  });
});

describe("clipBand", () => {
  it("cuts a square into the requested band", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(polygonArea(clipBand(square, 2, 5))).toBeCloseTo(30);
  });
});

describe("sliceMark", () => {
  const slices = sliceMark();

  it("keeps the whole area of both strokes", () => {
    MARK_PATHS.forEach((d, pathIndex) => {
      const whole = polygonArea(parsePath(d));
      const parts = slices
        .filter((s) => s.pathIndex === pathIndex)
        .reduce((sum, s) => sum + polygonArea(s.points), 0);
      expect(parts).toBeCloseTo(whole, 1);
    });
  });

  it("produces enough pieces to read as a blast, all inside the mark", () => {
    expect(slices.length).toBeGreaterThanOrEqual(BAND_COUNT + 3);
    for (const slice of slices) {
      for (const p of slice.points) {
        expect(p.y).toBeGreaterThanOrEqual(MARK_TOP - 1e-9);
        expect(p.y).toBeLessThanOrEqual(MARK_BOTTOM + 1e-9);
      }
    }
  });
});

describe("helpers", () => {
  it("createRng is deterministic and in [0, 1)", () => {
    const a = createRng(7);
    const b = createRng(7);
    for (let i = 0; i < 50; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("sampleMarkGradient hits the logo stops at their offsets", () => {
    expect(sampleMarkGradient(0)).toBe(MARK_STOPS[0].color.toLowerCase());
    expect(sampleMarkGradient(1)).toBe(MARK_STOPS[MARK_STOPS.length - 1].color.toLowerCase());
    expect(sampleMarkGradient(0.42)).toBe(MARK_STOPS[1].color.toLowerCase());
    expect(sampleMarkGradient(-3)).toBe(sampleMarkGradient(0));
  });
});
