import { describe, expect, it } from "vitest";
import {
  MAX_DT,
  QUAKE_SECONDS,
  blastPhase,
  createBlastState,
  explodeAmount,
  stepBlast,
  type BlastState,
} from "./blastState";

function run(state: BlastState, seconds: number, holding: boolean, hz = 60): BlastState {
  let s = state;
  const steps = Math.round(seconds * hz);
  for (let i = 0; i < steps; i++) s = stepBlast(s, 1 / hz, holding);
  return s;
}

const settled = () => createBlastState(0);

describe("stepBlast", () => {
  it("only quakes during the first half second of a hold", () => {
    const s = run(settled(), 0.3, true);
    expect(blastPhase(s)).toBe("quake");
    expect(s.quake).toBe(1);
    expect(s.burst).toBe(0);
  });

  it("starts the blast after QUAKE_SECONDS and reaches full blast", () => {
    const mid = run(settled(), QUAKE_SECONDS + 0.4, true);
    expect(blastPhase(mid)).toBe("burst");
    expect(mid.burst).toBeGreaterThan(0.3);
    expect(mid.burst).toBeLessThan(1);
    expect(mid.quake).toBeLessThan(0.1);

    expect(run(settled(), 2, true).burst).toBe(1);
  });

  it("releasing before the quake ends never blasts", () => {
    let s = run(settled(), 0.3, true);
    s = run(s, 1, false);
    expect(s.burst).toBe(0);
    expect(s.quake).toBe(0);
    expect(blastPhase(s)).toBe("idle");
  });

  it("reassembles within a second of release", () => {
    let s = run(settled(), 2, true);
    s = run(s, 0.3, false);
    expect(blastPhase(s)).toBe("reassemble");
    s = run(s, 0.7, false);
    expect(s.burst).toBe(0);
    expect(blastPhase(s)).toBe("idle");
  });

  it("plays at the same speed at 60 Hz and 120 Hz", () => {
    const at60 = run(settled(), 1, true, 60);
    const at120 = run(settled(), 1, true, 120);
    // Equal to within one 60 Hz frame of burst (1.2 / 60 = 0.02); per-frame rates would differ by 2×.
    expect(Math.abs(at120.burst - at60.burst)).toBeLessThan(0.02);
  });

  it("clamps a long frame (backgrounded tab) to MAX_DT", () => {
    const s = stepBlast({ ...settled(), holding: true, holdTime: QUAKE_SECONDS }, 5, true);
    expect(s.holdTime).toBeCloseTo(QUAKE_SECONDS + MAX_DT);
    expect(s.burst).toBeLessThan(0.2);
  });

  it("a new press restarts the quake without snapping a mid-flight burst home", () => {
    let s = run(settled(), 2, true);
    s = run(s, 0.2, false);
    const before = s.burst;
    s = stepBlast(s, 1 / 60, true);
    expect(s.holdTime).toBeCloseTo(1 / 60);
    expect(s.quake).toBe(1);
    expect(s.burst).toBe(before);
  });

  it("assembles from exploded on load", () => {
    const start = createBlastState();
    expect(explodeAmount(start)).toBe(1);
    const later = run(start, 5, false);
    expect(later.intro).toBe(0);
    expect(explodeAmount(later)).toBe(0);
  });
});
