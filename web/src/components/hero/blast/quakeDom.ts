import type { BlastState } from "./blastState";
import { QUAKE_SECONDS } from "./blastState";

/** Elements that shake with the mark carry this attribute (nav, headline, lead, actions). */
export const QUAKE_SELECTOR = "[data-quake]";

/** Shake amplitude cap in px: enough to feel, small enough not to blur text. */
const QUAKE_X = 2.5;
const QUAKE_Y = 1.5;
/** Burst wobble: a gentle 3D drift, well under trionn's 25°. */
const WOBBLE_TX = 14;
const WOBBLE_TY = 10;
const WOBBLE_RX = 8;
const WOBBLE_RY = 6;
const WOBBLE_RZ = 3;

/**
 * Inline transform for the `index`-th of `count` quake targets at time `t` (seconds),
 * or null when the element should sit at rest.
 */
export function quakeTransform(state: BlastState, t: number, index: number, count: number): string | null {
  if (state.burst > 0.01) {
    // Amplitude rides on `burst`, so release eases everything home without CSS transitions.
    const b = state.burst;
    const e = 0.8 * t;
    const n = index * ((2 * Math.PI) / Math.max(1, count));
    const tx = Math.sin(e + n) * b * WOBBLE_TX;
    const ty = Math.cos(0.6 * e + n) * b * WOBBLE_TY;
    const rx = Math.sin(e + n) * b * WOBBLE_RX;
    const ry = Math.cos(0.7 * e + n) * b * WOBBLE_RY;
    const rz = Math.sin(0.5 * e + 1.3 * n) * b * WOBBLE_RZ;
    return `perspective(600px) translate(${px(tx)},${px(ty)}) rotateX(${deg(rx)}) rotateY(${deg(ry)}) rotateZ(${deg(rz)})`;
  }
  if (state.holding && state.holdTime < QUAKE_SECONDS && state.quake > 0.01) {
    const phase = 66 * t; // ≈ 1.1 rad per 60 Hz frame
    return `translate(${px(Math.sin(phase) * state.quake * QUAKE_X)},${px(Math.cos(1.3 * phase) * state.quake * QUAKE_Y)})`;
  }
  return null;
}

/** Writes the transforms; returns whether anything is still displaced. */
export function applyQuake(elements: readonly HTMLElement[], state: BlastState, t: number, wasActive: boolean): boolean {
  let active = false;
  elements.forEach((el, index) => {
    const transform = quakeTransform(state, t, index, elements.length);
    if (transform) {
      el.style.transform = transform;
      active = true;
    } else if (wasActive) {
      el.style.transform = "";
    }
  });
  return active;
}

export function resetQuake(elements: readonly HTMLElement[]) {
  elements.forEach((el) => {
    el.style.transform = "";
  });
}

const px = (v: number) => `${v.toFixed(2)}px`;
const deg = (v: number) => `${v.toFixed(2)}deg`;
