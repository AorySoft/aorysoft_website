import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { buildShards } from "./shards";

describe("buildShards", () => {
  const shards = buildShards();

  it("breaks the A into 40+ shards", () => {
    expect(shards.length).toBeGreaterThanOrEqual(40);
  });

  it("centres each shard geometry on its own origin so it spins in place", () => {
    for (const shard of shards) {
      shard.geometry.computeBoundingBox();
      const c = new Vector3();
      shard.geometry.boundingBox!.getCenter(c);
      expect(c.length()).toBeLessThan(1e-5);
    }
  });

  it("rests as one mark centred on the origin", () => {
    const centre = shards.reduce((sum, s) => sum.add(s.home), new Vector3()).divideScalar(shards.length);
    expect(Math.abs(centre.x)).toBeLessThan(0.6);
    expect(Math.abs(centre.y)).toBeLessThan(0.6);
    expect(Math.abs(centre.z)).toBeLessThan(0.05);
  });

  it("gives every shard a real flight path and delay", () => {
    for (const shard of shards) {
      expect(shard.dir.length()).toBeGreaterThan(0.69);
      expect(shard.dir.length()).toBeLessThan(1.31);
      expect(shard.delay).toBeGreaterThanOrEqual(0);
      expect(shard.delay).toBeLessThan(0.25);
    }
  });

  it("is deterministic for a seed", () => {
    const again = buildShards();
    expect(again.map((s) => s.dir.toArray())).toEqual(shards.map((s) => s.dir.toArray()));
  });
});
