/**
 * Pure maths for the pinned horizontal "Selected work" strip.
 * The section is pinned for `distance` px of vertical scroll, and the track
 * slides left by the same amount (1 px down = 1 px sideways).
 */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** How far through the pinned stretch we are, 0–1. `top` is the pin's getBoundingClientRect().top. */
export function trackProgress(top: number, distance: number): number {
  if (distance <= 0) return 0;
  return clamp01(-top / distance);
}

/** Horizontal overflow the track must travel: its width minus the viewport, never negative. */
export function trackDistance(trackWidth: number, viewportWidth: number): number {
  return Math.max(0, Math.round(trackWidth - viewportWidth));
}

/**
 * Rise for a panel whose centre sits at `ratio` of the viewport width
 * (1 = right edge, 0.5 = middle). Fully lowered (1) off-screen right at ≥ 1.2,
 * settled (0) by the middle, easing out cubically in between.
 */
export function panelRise(ratio: number): number {
  if (ratio >= 1.2) return 1;
  if (ratio <= 0.5) return 0;
  const u = (1.2 - ratio) / 0.7;
  return (1 - u) ** 3;
}

/** The divider draws once a panel's centre crosses into the viewport. */
export const panelLineIn = (ratio: number) => ratio < 1.05;
