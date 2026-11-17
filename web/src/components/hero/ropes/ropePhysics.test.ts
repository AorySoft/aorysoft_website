import { describe, expect, it } from "vitest";
import { createRope, pointAt, stepRope, touchRope } from "./ropePhysics";

const horizontal = () => createRope({ x: 0, y: 100 }, { x: 1000, y: 100 });
const maxDisp = (disp: Float32Array) => Math.max(...Array.from(disp, Math.abs));

describe("rope physics", () => {
  it("stays still at rest", () => {
    const rope = horizontal();
    for (let i = 0; i < 60; i++) stepRope(rope, 1 / 60);
    expect(maxDisp(rope.disp)).toBe(0);
    expect(rope.flash).toBe(0);
  });

  it("ignores a pointer that does not cross the rope", () => {
    const rope = horizontal();
    expect(touchRope(rope, { x: 400, y: 50 }, { x: 420, y: 80 }, 1 / 60)).toBeNull();
    expect(rope.flash).toBe(0);
  });

  it("plucks, flashes and reports the contact point when crossed", () => {
    const rope = horizontal();
    const hit = touchRope(rope, { x: 500, y: 80 }, { x: 500, y: 120 }, 1 / 60);
    expect(hit).not.toBeNull();
    expect(hit!.x).toBeCloseTo(500, 0);
    expect(hit!.y).toBeCloseTo(100, 0);
    expect(rope.flash).toBe(1);

    stepRope(rope, 1 / 60);
    const mid = pointAt(rope, 0.5);
    // Pushed downward (+y), the pointer's direction of travel.
    expect(mid.y).toBeGreaterThan(100);
  });

  it("keeps the ends pinned and settles back to rest", () => {
    const rope = horizontal();
    touchRope(rope, { x: 300, y: 60 }, { x: 300, y: 140 }, 1 / 60);
    for (let i = 0; i < 10; i++) stepRope(rope, 1 / 60);
    expect(maxDisp(rope.disp)).toBeGreaterThan(1);
    expect(rope.disp[0]).toBe(0);
    expect(rope.disp[rope.disp.length - 1]).toBe(0);

    for (let i = 0; i < 60 * 6; i++) stepRope(rope, 1 / 60);
    expect(maxDisp(rope.disp)).toBeLessThan(0.5);
    expect(rope.flash).toBe(0);
  });

  it("is stable at 30, 60 and 144 Hz and when a tab resumes with a huge dt", () => {
    for (const hz of [30, 60, 144]) {
      const rope = horizontal();
      touchRope(rope, { x: 700, y: 0 }, { x: 700, y: 200 }, 1 / hz);
      for (let i = 0; i < hz * 2; i++) stepRope(rope, 1 / hz);
      stepRope(rope, 5);
      expect(Number.isFinite(maxDisp(rope.disp))).toBe(true);
      expect(maxDisp(rope.disp)).toBeLessThanOrEqual(70);
    }
  });
});
