import { describe, expect, it } from "vitest";
import { createBlastState, type BlastState } from "./blastState";
import { applyQuake, quakeTransform } from "./quakeDom";

const idle = createBlastState(0);
const quaking: BlastState = { ...idle, holding: true, holdTime: 0.2, quake: 1 };
const bursting: BlastState = { ...idle, holding: true, holdTime: 1, quake: 0, burst: 1 };

function translatePx(transform: string): number[] {
  const match = /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec(transform);
  if (!match) throw new Error(`no translate in ${transform}`);
  return [Number(match[1]), Number(match[2])];
}

describe("quakeTransform", () => {
  it("leaves elements at rest when idle", () => {
    expect(quakeTransform(idle, 1, 0, 3)).toBeNull();
  });

  it("shakes by at most 3px during the quake", () => {
    for (let t = 0; t < 1; t += 0.013) {
      const transform = quakeTransform(quaking, t, 0, 3)!;
      const [x, y] = translatePx(transform);
      expect(Math.abs(x)).toBeLessThanOrEqual(3);
      expect(Math.abs(y)).toBeLessThanOrEqual(3);
    }
  });

  it("drifts in 3D during the burst, out of phase per element", () => {
    const a = quakeTransform(bursting, 1, 0, 3)!;
    const b = quakeTransform(bursting, 1, 1, 3)!;
    expect(a).toContain("perspective(600px)");
    expect(a).not.toBe(b);
  });

  it("keeps wobbling while reassembling after release", () => {
    expect(quakeTransform({ ...bursting, holding: false, burst: 0.5 }, 1, 0, 3)).toContain("rotateX");
  });
});

describe("applyQuake", () => {
  it("writes transforms while active and clears them once at rest", () => {
    const el = document.createElement("div");
    expect(applyQuake([el], quaking, 0.1, false)).toBe(true);
    expect(el.style.transform).toContain("translate");
    expect(applyQuake([el], idle, 0.2, true)).toBe(false);
    expect(el.style.transform).toBe("");
  });

  it("does not touch elements it never moved", () => {
    const el = document.createElement("div");
    el.style.transform = "scale(2)";
    applyQuake([el], idle, 0, false);
    expect(el.style.transform).toBe("scale(2)");
  });
});
