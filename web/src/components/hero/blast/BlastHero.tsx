"use client";

import { useEffect, useRef, useState } from "react";
import HeroSculpture from "@/components/hero/HeroSculpture";
import { BLAST_TRIGGER_SELECTOR, NO_BLAST_SELECTOR, canUseBlast } from "./capability";
import type { BlastInput } from "./createScene";
import { QUAKE_SELECTOR } from "./quakeDom";
import styles from "./BlastHero.module.css";

type Props = {
  /** Passed through to HeroSculpture (one per service node). */
  nodeHrefs?: readonly (string | null)[];
};

/**
 * The hero art. Server render and first paint are always the SVG sculpture.
 * On capable desktops, once the browser is idle, a WebGL A replaces the SVG mark:
 * hold the left button anywhere in the hero (or hold a `[data-blast-trigger]`
 * button with the pointer, Space or Enter) and the page shakes, then the A
 * blasts apart and reassembles on release. Once live, the section gets
 * `data-blast-ready` so the hero can reveal its "hold to blast" cue.
 */
export default function BlastHero({ nodeHrefs }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<BlastInput>({ holding: false });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !canUseBlast(window)) return;

    const input = inputRef.current;
    const section = host.closest("section") ?? document.body;
    let disposed = false;
    let scene: { dispose(): void } | null = null;

    const isTrigger = (target: EventTarget | null) =>
      target instanceof Element && target.closest(BLAST_TRIGGER_SELECTOR) !== null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === "touch") return;
      const target = event.target;
      if (!isTrigger(target) && target instanceof Element && target.closest(NO_BLAST_SELECTOR)) return;
      input.holding = true;
    };
    const onUp = () => {
      input.holding = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.key !== " " && event.key !== "Enter") || !isTrigger(event.target)) return;
      event.preventDefault();
      input.holding = true;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (isTrigger(event.target)) input.holding = false;
    };

    const boot = async () => {
      const { createBlastScene } = await import("./createScene");
      if (disposed) return;
      try {
        scene = createBlastScene({
          host,
          input,
          quakeTargets: Array.from(document.querySelectorAll<HTMLElement>(QUAKE_SELECTOR)),
          onReady: () => {
            if (disposed) return;
            setReady(true);
            section.setAttribute("data-blast-ready", "");
          },
          // Shader failed on this GPU: drop WebGL, the SVG mark stays.
          onFail: () => {
            scene?.dispose();
            scene = null;
          },
        });
      } catch {
        return; // WebGL failed at runtime: the SVG sculpture stays.
      }
      section.addEventListener("pointerdown", onDown);
      section.addEventListener("keydown", onKeyDown);
      section.addEventListener("keyup", onKeyUp);
      section.addEventListener("focusout", onUp);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      window.addEventListener("blur", onUp);
    };

    // Off the critical path: the SVG is the LCP; the 3D mark arrives after.
    const hasIdle = typeof window.requestIdleCallback === "function";
    const handle = hasIdle
      ? window.requestIdleCallback(() => void boot(), { timeout: 1500 })
      : window.setTimeout(() => void boot(), 300);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      section.removeEventListener("pointerdown", onDown);
      section.removeEventListener("keydown", onKeyDown);
      section.removeEventListener("keyup", onKeyUp);
      section.removeEventListener("focusout", onUp);
      section.removeAttribute("data-blast-ready");
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      input.holding = false;
      scene?.dispose();
    };
  }, []);

  return (
    <HeroSculpture nodeHrefs={nodeHrefs} webgl={ready} bare>
      <div className={styles.stage} aria-hidden="true">
        <div ref={hostRef} className={styles.host} />
      </div>
    </HeroSculpture>
  );
}
