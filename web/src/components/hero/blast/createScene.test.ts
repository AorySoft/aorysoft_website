import { describe, expect, it, vi } from "vitest";

// createScene imports three's RoomEnvironment; only the pure helper is under test here.
vi.mock("three/examples/jsm/environments/RoomEnvironment.js", () => ({ RoomEnvironment: class {} }));

import { hasBrokenProgram } from "./createScene";

describe("hasBrokenProgram", () => {
  it("is false when every shader compiled (or no diagnostics were collected)", () => {
    expect(hasBrokenProgram(null)).toBe(false);
    expect(hasBrokenProgram([])).toBe(false);
    expect(hasBrokenProgram([{}, { diagnostics: { runnable: true } }])).toBe(false);
  });

  it("is true when the GPU failed to compile a shader, so the SVG mark stays", () => {
    expect(hasBrokenProgram([{ diagnostics: { runnable: true } }, { diagnostics: { runnable: false } }])).toBe(true);
  });
});
