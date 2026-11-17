import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2, Vector3 } from "three";
import { MARK_PATHS } from "@/components/brand/markGeometry";
import { MARK_BOTTOM, MARK_CENTER, MARK_TOP, createRng, sliceMark } from "./markSlices";

/** Mark units → world units; the A is 4.12 × 3.8 world units, centred on the origin. */
export const WORLD_SCALE = 0.1;
export const MARK_DEPTH = 0.5;
export const MARK_WORLD_HEIGHT = (MARK_BOTTOM - MARK_TOP) * WORLD_SCALE;

export type Shard = {
  /** Geometry centred on its own centroid, so it spins in place. */
  geometry: BufferGeometry;
  /** Resting position (the centroid) in world space. */
  home: Vector3;
  /** Flight direction × strength. */
  dir: Vector3;
  spinAxis: Vector3;
  spinSpeed: number;
  /** 0–0.25: later shards leave a beat after the first ones. */
  delay: number;
  /** 0 = top of the A, 1 = base; picks the gradient colour. */
  gradientT: number;
};

/**
 * Splits a non-indexed geometry into one geometry per flat face direction
 * (front cap, back cap, each side wall), the cut lines of the blast.
 */
export function splitByNormal(source: BufferGeometry): BufferGeometry[] {
  const geo = source.index ? source.toNonIndexed() : source;
  const pos = geo.getAttribute("position");
  const nor = geo.getAttribute("normal");
  const groups = new Map<string, number[]>();
  const key = (v: number) => (Math.round(v * 10) / 10 + 0).toFixed(1); // +0 folds -0 into 0
  for (let tri = 0; tri < pos.count / 3; tri++) {
    const v = tri * 3;
    const k = `${key(nor.getX(v))},${key(nor.getY(v))},${key(nor.getZ(v))}`;
    const list = groups.get(k);
    if (list) list.push(tri);
    else groups.set(k, [tri]);
  }
  const parts = [...groups.values()].map((tris) => {
    const positions = new Float32Array(tris.length * 9);
    const normals = new Float32Array(tris.length * 9);
    tris.forEach((tri, i) => {
      for (let j = 0; j < 3; j++) {
        const src = tri * 3 + j;
        const dst = (i * 3 + j) * 3;
        positions.set([pos.getX(src), pos.getY(src), pos.getZ(src)], dst);
        normals.set([nor.getX(src), nor.getY(src), nor.getZ(src)], dst);
      }
    });
    const part = new BufferGeometry();
    part.setAttribute("position", new Float32BufferAttribute(positions, 3));
    part.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    return part;
  });
  if (geo !== source) geo.dispose();
  return parts;
}

export function buildShards(seed = 7, paths: readonly string[] = MARK_PATHS): Shard[] {
  const rng = createRng(seed);
  const shards: Shard[] = [];

  for (const slice of sliceMark(paths)) {
    // SVG y grows down, world y grows up.
    const outline = slice.points.map(
      (p) => new Vector2((p.x - MARK_CENTER.x) * WORLD_SCALE, -(p.y - MARK_CENTER.y) * WORLD_SCALE),
    );
    const solid = new ExtrudeGeometry(new Shape(outline), { depth: MARK_DEPTH, bevelEnabled: false, steps: 1 });
    solid.translate(0, 0, -MARK_DEPTH / 2);
    const gradientT = (slice.center.y - MARK_TOP) / (MARK_BOTTOM - MARK_TOP);

    for (const geometry of splitByNormal(solid)) {
      geometry.computeBoundingBox();
      const home = new Vector3();
      geometry.boundingBox!.getCenter(home);
      geometry.translate(-home.x, -home.y, -home.z);
      const nz = geometry.getAttribute("normal").getZ(0);

      // Outward from the centre of the A, with caps flying toward or away from the camera.
      const out = new Vector2(home.x, home.y);
      if (out.lengthSq() < 1e-4) out.set(rng() - 0.5, rng() - 0.5);
      out.normalize();
      const z = Math.abs(nz) > 0.5 ? Math.sign(nz) * (0.6 + rng() * 0.6) : (rng() - 0.3) * 0.8;
      const dir = new Vector3(out.x + (rng() - 0.5) * 0.6, out.y + (rng() - 0.5) * 0.6, z)
        .normalize()
        .multiplyScalar(0.7 + rng() * 0.6);
      const spinAxis = new Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();

      shards.push({
        geometry,
        home,
        dir,
        spinAxis,
        spinSpeed: 0.6 + rng(),
        delay: rng() * 0.25,
        gradientT,
      });
    }
    solid.dispose();
  }
  return shards;
}
