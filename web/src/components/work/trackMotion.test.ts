import { describe, expect, it } from "vitest";
import { panelLineIn, panelRise, trackDistance, trackProgress } from "./trackMotion";

describe("trackProgress", () => {
  it("maps the pinned scroll stretch to 0–1", () => {
    expect(trackProgress(200, 1000)).toBe(0); // pin not reached yet
    expect(trackProgress(-500, 1000)).toBe(0.5);
    expect(trackProgress(-3000, 1000)).toBe(1); // scrolled past
  });

  it("is 0 when nothing overflows", () => {
    expect(trackProgress(-500, 0)).toBe(0);
  });
});

describe("trackDistance", () => {
  it("is the overflow beyond the viewport, never negative", () => {
    expect(trackDistance(3200, 1440)).toBe(1760);
    expect(trackDistance(900, 1440)).toBe(0);
  });
});

describe("panelRise", () => {
  it("is lowered off-screen right, settled by mid-screen, and monotonic between", () => {
    expect(panelRise(1.5)).toBe(1);
    expect(panelRise(0.5)).toBe(0);
    expect(panelRise(0.2)).toBe(0);
    let prev = 1;
    for (let r = 1.2; r >= 0.5; r -= 0.05) {
      const v = panelRise(r);
      expect(v).toBeLessThanOrEqual(prev + 1e-12);
      prev = v;
    }
  });

  it("eases out: most of the rise happens early", () => {
    expect(panelRise(0.95)).toBeLessThan(0.3);
  });
});

describe("panelLineIn", () => {
  it("draws once the panel centre is inside the viewport", () => {
    expect(panelLineIn(1.1)).toBe(false);
    expect(panelLineIn(1)).toBe(true);
  });
});
