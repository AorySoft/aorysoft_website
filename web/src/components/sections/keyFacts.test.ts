import { describe, expect, it } from "vitest";
import { easeOut } from "./CountUp";
import { KEY_FACTS, padFact } from "./keyFacts";

describe("key facts", () => {
  it("zero-pads figures to three digits like the tiles show", () => {
    expect(padFact(50)).toBe("050");
    expect(padFact(7.6)).toBe("008");
    expect(padFact(1200)).toBe("1200");
    expect(padFact(-3)).toBe("000");
  });

  it("has a label and a non-negative figure for every tile", () => {
    expect(KEY_FACTS.length).toBeGreaterThan(0);
    for (const fact of KEY_FACTS) {
      expect(fact.label.trim()).not.toBe("");
      expect(fact.value).toBeGreaterThanOrEqual(0);
      if (fact.suffix === "%") expect(fact.value).toBeLessThanOrEqual(100);
    }
  });

  it("counts up with an ease-out that lands exactly on the final figure", () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(2)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});
