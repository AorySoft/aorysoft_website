import { MARK_PATHS, MARK_STOPS } from "@/components/brand/markGeometry";

/**
 * Pure 2D prep for the blast mark: the A's two strokes are cut into horizontal
 * bands so the extruded mark breaks into enough shards to read as an explosion.
 * Coordinates stay in the mark's own 42.4 × 39.2 SVG space (y grows downward).
 */

export type Point = { x: number; y: number };
export type MarkSlice = { points: Point[]; pathIndex: number; band: number; center: Point };

export const MARK_TOP = 0.6;
export const MARK_BOTTOM = 38.6;
export const MARK_CENTER: Point = { x: 21.2, y: (MARK_TOP + MARK_BOTTOM) / 2 };
export const BAND_COUNT = 5;
/** Slivers smaller than this (in mark units²) are dropped. */
const MIN_AREA = 0.5;

/** Parses the absolute M/L/H/V/Z polygons in `markGeometry.ts`. */
export function parsePath(d: string): Point[] {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [];
  const points: Point[] = [];
  let cmd = "";
  let x = 0;
  let y = 0;
  for (let i = 0; i < tokens.length; ) {
    const token = tokens[i];
    if (/^[a-zA-Z]$/.test(token)) {
      if (!"MLHVZ".includes(token)) throw new Error(`Unsupported path command "${token}"`);
      cmd = token;
      i += 1;
      continue;
    }
    if (cmd === "M" || cmd === "L") {
      x = Number(token);
      y = Number(tokens[i + 1]);
      i += 2;
    } else if (cmd === "H") {
      x = Number(token);
      i += 1;
    } else if (cmd === "V") {
      y = Number(token);
      i += 1;
    } else {
      throw new Error(`Number outside a command in "${d}"`);
    }
    points.push({ x, y });
  }
  return points;
}

export function polygonArea(points: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** Sutherland–Hodgman against one horizontal line. */
function clipY(points: readonly Point[], c: number, keepBelowLine: boolean): Point[] {
  const inside = (p: Point) => (keepBelowLine ? p.y >= c : p.y <= c);
  const cross = (a: Point, b: Point): Point => {
    const t = (c - a.y) / (b.y - a.y);
    return { x: a.x + t * (b.x - a.x), y: c };
  };
  const out: Point[] = [];
  points.forEach((cur, i) => {
    const prev = points[(i + points.length - 1) % points.length];
    if (inside(cur)) {
      if (!inside(prev)) out.push(cross(prev, cur));
      out.push(cur);
    } else if (inside(prev)) {
      out.push(cross(prev, cur));
    }
  });
  return dedupe(out);
}

function dedupe(points: Point[]): Point[] {
  return points.filter((p, i) => {
    const next = points[(i + 1) % points.length];
    return points.length < 2 || Math.hypot(p.x - next.x, p.y - next.y) > 1e-6;
  });
}

/** The part of `points` between y0 and y1 (y0 < y1). */
export function clipBand(points: readonly Point[], y0: number, y1: number): Point[] {
  return clipY(clipY(points, y0, true), y1, false);
}

export function sliceMark(paths: readonly string[] = MARK_PATHS, bands = BAND_COUNT): MarkSlice[] {
  const step = (MARK_BOTTOM - MARK_TOP) / bands;
  const slices: MarkSlice[] = [];
  paths.forEach((d, pathIndex) => {
    const polygon = parsePath(d);
    for (let band = 0; band < bands; band++) {
      const points = clipBand(polygon, MARK_TOP + band * step, MARK_TOP + (band + 1) * step);
      if (points.length < 3 || polygonArea(points) < MIN_AREA) continue;
      const center = {
        x: points.reduce((s, p) => s + p.x, 0) / points.length,
        y: points.reduce((s, p) => s + p.y, 0) / points.length,
      };
      slices.push({ points, pathIndex, band, center });
    }
  });
  return slices;
}

/** Deterministic PRNG (mulberry32) so the blast pattern is the same on every load. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Colour of the logo's vertical gradient at `t` (0 = top, 1 = base), as #rrggbb. */
export function sampleMarkGradient(t: number, stops: readonly { offset: number; color: string }[] = MARK_STOPS): string {
  const k = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < stops.length - 2 && k > stops[i + 1].offset) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const f = b.offset === a.offset ? 0 : (k - a.offset) / (b.offset - a.offset);
  const ca = hexToRgb(a.color);
  const cb = hexToRgb(b.color);
  return `#${ca.map((v, j) => Math.round(v + (cb[j] - v) * f).toString(16).padStart(2, "0")).join("")}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
