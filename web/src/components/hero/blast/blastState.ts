/**
 * Hold-to-blast timeline, as a pure per-frame step so it can be tested.
 *
 *   press ─▶ quake (0 – QUAKE_SECONDS): page and mark shake in place
 *         ─▶ burst (≥ QUAKE_SECONDS):   shards fly apart, `burst` ramps 0 → 1
 *   release ─▶ reassemble:              `burst` decays back to 0
 *
 * Rates are per second (not per frame) so 120 Hz screens play at the same speed.
 */

export const QUAKE_SECONDS = 0.5;
/** Longest frame we integrate; a backgrounded tab must not jump straight to "exploded". */
export const MAX_DT = 0.1;

const BURST_RISE = 1.2; // full blast ≈ 0.83 s after the quake
const BURST_FALL = 1.5; // reassembles in ≈ 0.67 s
const QUAKE_FALL = 4.8;
const QUAKE_FADE_PER_FRAME = 0.88; // quake fades out as the burst takes over
const INTRO_FADE_PER_FRAME = 0.975; // page-load assemble

export type BlastState = {
  holding: boolean;
  /** Seconds since the current press began (kept after release). */
  holdTime: number;
  /** Shake strength, 0–1. */
  quake: number;
  /** Explosion progress, 0–1. */
  burst: number;
  /** Page-load assemble: starts exploded (1) and settles to 0. */
  intro: number;
};

export type BlastPhase = "idle" | "quake" | "burst" | "reassemble";

export function createBlastState(intro = 1): BlastState {
  return { holding: false, holdTime: 0, quake: 0, burst: 0, intro };
}

export function stepBlast(prev: BlastState, dtSeconds: number, holding: boolean): BlastState {
  const dt = Math.min(Math.max(dtSeconds, 0), MAX_DT);
  const frames = dt * 60;
  let { holdTime, quake, burst } = prev;

  if (holding && !prev.holding) {
    // A new press restarts the quake but never snaps a mid-flight burst home.
    holdTime = 0;
    quake = 1;
  }

  if (holding) {
    holdTime += dt;
    if (holdTime < QUAKE_SECONDS) {
      quake = 1;
    } else {
      quake *= QUAKE_FADE_PER_FRAME ** frames;
      burst = Math.min(1, burst + BURST_RISE * dt);
    }
  } else {
    quake = Math.max(0, quake - QUAKE_FALL * dt);
    burst = Math.max(0, burst - BURST_FALL * dt);
  }

  let intro = prev.intro * INTRO_FADE_PER_FRAME ** frames;
  if (intro < 0.001) intro = 0;

  return { holding, holdTime, quake, burst, intro };
}

/** How far the shards are from home: the blast or the intro, whichever is larger. */
export function explodeAmount(state: BlastState): number {
  return Math.max(state.burst, state.intro);
}

export function blastPhase(state: BlastState): BlastPhase {
  if (state.holding) return state.holdTime < QUAKE_SECONDS ? "quake" : "burst";
  if (state.burst > 0 || state.quake > 0) return "reassemble";
  return "idle";
}
