import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { canUseBlast } from "./capability";

const createBlastScene = vi.fn();
vi.mock("./createScene", () => ({ createBlastScene }));

function fakeWindow(media: Record<string, boolean>, webgl = true, saveData = false): Window {
  return {
    matchMedia: (q: string) => ({ matches: media[q] ?? false }),
    navigator: { connection: { saveData } },
    document: {
      createElement: () => ({ getContext: () => (webgl ? { getExtension: () => null } : null) }),
    },
  } as unknown as Window;
}

const desktop = { "(hover: hover) and (pointer: fine)": true };

describe("canUseBlast", () => {
  it("allows a desktop with WebGL2", () => {
    expect(canUseBlast(fakeWindow(desktop))).toBe(true);
  });

  it.each([
    ["reduced motion", fakeWindow({ ...desktop, "(prefers-reduced-motion: reduce)": true })],
    ["touch / coarse pointer", fakeWindow({})],
    ["no WebGL2", fakeWindow(desktop, false)],
    ["Save-Data", fakeWindow(desktop, true, true)],
  ])("falls back to the SVG for %s", (_label, win) => {
    expect(canUseBlast(win)).toBe(false);
  });
});

describe("BlastHero", () => {
  beforeEach(() => {
    // jsdom: no fine pointer, so the WebGL path must stay off.
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    window.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("keeps the SVG sculpture and never loads WebGL when unsupported", async () => {
    const { default: BlastHero } = await import("./BlastHero");
    const { container } = render(<BlastHero nodeHrefs={[]} />);

    // Bare SVG mark only: no node labels; the blast cue stays hidden (no data-blast-ready).
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "What we build" })).not.toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 400));
    expect(createBlastScene).not.toHaveBeenCalled();
    expect(document.querySelector("[data-blast-ready]")).toBeNull();
  });
});
