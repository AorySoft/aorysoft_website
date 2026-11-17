/**
 * "Touch the lines": taut ropes stretched across the hero. Each rope is a 1-D
 * wave equation (displacement perpendicular to its rest line, both ends pinned).
 * A pointer that crosses a rope plucks it: the rope vibrates, flashes, and the
 * caller spawns sparks at the returned contact point. Pure and DOM-free so it
 * can be tested; RopeField draws it.
 */

export type Point = { x: number; y: number };

export type Rope = {
  a: Point;
  b: Point;
  /** Unit normal of the rest line (displacement direction). */
  nx: number;
  ny: number;
  length: number;
  /** Perpendicular displacement (px) and velocity (px/s) per sample, ends fixed at 0. */
  disp: Float32Array;
  vel: Float32Array;
  /** Flash brightness 0–1, decays after a touch. */
  flash: number;
  /** Where along the rope (0–1) the last touch landed. */
  hitT: number;
};

export const ROPE_SAMPLES = 64;
/** Wave speed (px/s), damping (1/s) and flash decay (1/s). */
const WAVE_SPEED = 1500;
const DAMPING = 2.4;
const FLASH_DECAY = 2.6;
/** Integration step: small enough for the CFL limit on any rope ≥ 200px long. */
const SUBSTEP = 1 / 480;
const MAX_DT = 0.05;
/** Pluck strength per px/s of pointer speed, and the displacement cap. */
const PLUCK_GAIN = 0.35;
const MAX_PLUCK_SPEED = 2400;
const MAX_DISP = 70;

export function createRope(a: Point, b: Point): Rope {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  return {
    a,
    b,
    nx: -dy / length,
    ny: dx / length,
    length,
    disp: new Float32Array(ROPE_SAMPLES),
    vel: new Float32Array(ROPE_SAMPLES),
    flash: 0,
    hitT: 0.5,
  };
}

/** Advances the rope by `dtSeconds` (clamped so a background tab can't explode it). */
export function stepRope(rope: Rope, dtSeconds: number): void {
  let remaining = Math.min(Math.max(dtSeconds, 0), MAX_DT);
  const { disp, vel } = rope;
  const n = disp.length;
  const spacing = rope.length / (n - 1);
  const k = (WAVE_SPEED * WAVE_SPEED) / (spacing * spacing);

  while (remaining > 1e-6) {
    const h = Math.min(SUBSTEP, remaining);
    remaining -= h;
    // Semi-implicit Euler: velocities first, then positions.
    for (let i = 1; i < n - 1; i++) {
      const lap = disp[i - 1] - 2 * disp[i] + disp[i + 1];
      vel[i] += (k * lap - DAMPING * vel[i]) * h;
    }
    for (let i = 1; i < n - 1; i++) {
      disp[i] = clamp(disp[i] + vel[i] * h, -MAX_DISP, MAX_DISP);
    }
  }
  rope.flash *= Math.exp(-FLASH_DECAY * Math.min(Math.max(dtSeconds, 0), MAX_DT));
  if (rope.flash < 0.002) rope.flash = 0;
}

/** Signed distance of `p` from the rest line, and its position along it (0–1). */
export function project(rope: Rope, p: Point): { side: number; t: number } {
  const rx = p.x - rope.a.x;
  const ry = p.y - rope.a.y;
  const t = (rx * (rope.b.x - rope.a.x) + ry * (rope.b.y - rope.a.y)) / (rope.length * rope.length);
  return { side: rx * rope.nx + ry * rope.ny, t };
}

/** World position of the rope at parameter t, including its current displacement. */
export function pointAt(rope: Rope, t: number): Point {
  const d = sampleDisp(rope, t);
  return {
    x: rope.a.x + (rope.b.x - rope.a.x) * t + rope.nx * d,
    y: rope.a.y + (rope.b.y - rope.a.y) * t + rope.ny * d,
  };
}

/**
 * Pointer moved from `from` to `to` over `dtSeconds`. If that segment crosses the
 * rope (measured against its current, displaced shape), pluck it in the direction
 * of travel and return the contact point; otherwise null.
 */
export function touchRope(rope: Rope, from: Point, to: Point, dtSeconds: number): Point | null {
  const p0 = project(rope, from);
  const p1 = project(rope, to);
  const t = (p0.t + p1.t) / 2;
  if (t <= 0.02 || t >= 0.98) return null;

  const d = sampleDisp(rope, t);
  const s0 = p0.side - d;
  const s1 = p1.side - d;
  if (s0 === 0 || Math.sign(s0) === Math.sign(s1)) return null;

  const speed = Math.min(Math.abs(p1.side - p0.side) / Math.max(dtSeconds, 1 / 240), MAX_PLUCK_SPEED);
  const impulse = Math.sign(s1 - s0) * speed * PLUCK_GAIN;
  const n = rope.disp.length;
  const center = t * (n - 1);
  const width = Math.max(2, n * 0.06);
  for (let i = 1; i < n - 1; i++) {
    const g = Math.exp(-((i - center) ** 2) / (2 * width * width));
    rope.vel[i] += impulse * g;
  }
  rope.flash = 1;
  rope.hitT = t;
  return pointAt(rope, t);
}

function sampleDisp(rope: Rope, t: number): number {
  const n = rope.disp.length;
  const f = clamp(t, 0, 1) * (n - 1);
  const i = Math.min(Math.floor(f), n - 2);
  const u = f - i;
  return rope.disp[i] * (1 - u) + rope.disp[i + 1] * u;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Rest lines as fractions of the hero box: long diagonals that cross near the mark. */
export const ROPE_LAYOUT: readonly (readonly [number, number, number, number])[] = [
  [-0.04, 1.02, 1.04, 0.02],
  [-0.04, 0.9, 1.04, 0.2],
  [0.06, 1.04, 1.04, 0.36],
  [-0.04, 0.66, 1.04, 0.5],
  [0.3, 1.04, 0.98, -0.04],
];
