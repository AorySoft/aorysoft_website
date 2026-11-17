import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import type { BlastSceneOptions } from "./createScene";

let options: BlastSceneOptions | null = null;
vi.mock("./createScene", () => ({
  createBlastScene: (opts: BlastSceneOptions) => {
    options = opts;
    opts.onReady?.();
    return { dispose() {} };
  },
}));
vi.mock("./capability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./capability")>()),
  canUseBlast: () => true,
}));

afterEach(() => {
  cleanup();
  options = null;
});

describe("BlastHero external trigger", () => {
  it("marks the section ready and arms the blast from a [data-blast-trigger] button", async () => {
    window.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;

    const { default: BlastHero } = await import("./BlastHero");
    const { container } = render(
      <section>
        <BlastHero />
        <button type="button" data-blast-trigger>
          Hold to blast
        </button>
        <a href="/x">Link</a>
      </section>,
    );
    const section = container.querySelector("section")!;
    await waitFor(() => expect(section).toHaveAttribute("data-blast-ready"));
    const input = options!.input;
    const trigger = container.querySelector("[data-blast-trigger]")!;

    // Pointer hold on the cue button arms it even though it is a <button>.
    fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
    expect(input.holding).toBe(true);
    fireEvent.pointerUp(window);
    expect(input.holding).toBe(false);

    // Keyboard parity: hold Space on the cue.
    fireEvent.keyDown(trigger, { key: " " });
    expect(input.holding).toBe(true);
    fireEvent.keyUp(trigger, { key: " " });
    expect(input.holding).toBe(false);

    // Ordinary links keep their click.
    fireEvent.pointerDown(container.querySelector("a")!, { button: 0, pointerType: "mouse" });
    expect(input.holding).toBe(false);
  });
});
