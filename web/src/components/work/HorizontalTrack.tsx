"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { panelLineIn, panelRise, trackDistance, trackProgress } from "./trackMotion";
import styles from "./work.module.css";

const WIDE = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

/**
 * Pins its panels and scrolls them sideways as the page scrolls down (wide
 * screens, motion allowed). Everywhere else, and before hydration, the CSS
 * keeps a plain stack (narrow) or a hand-scrollable row (wide, no JS).
 */
export default function HorizontalTrack({ children, label }: { children: ReactNode; label: string }) {
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!pin || !track || typeof window.matchMedia !== "function") return;
    const wide = window.matchMedia(WIDE);

    let distance = 0;
    let frame = 0;
    let panels: HTMLElement[] = [];

    const render = () => {
      frame = 0;
      const x = trackProgress(pin.getBoundingClientRect().top, distance) * distance;
      track.style.transform = `translate3d(${-x}px,0,0)`;
      const vw = window.innerWidth;
      for (const panel of panels) {
        const rect = panel.getBoundingClientRect();
        const ratio = (rect.left + rect.width / 2) / vw;
        panel.style.setProperty("--rise", panelRise(ratio).toFixed(3));
        if (panelLineIn(ratio)) panel.setAttribute("data-in", "");
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };

    const measure = () => {
      if (!wide.matches) {
        pin.removeAttribute("data-enhanced");
        pin.style.height = "";
        track.style.transform = "";
        panels.forEach((p) => p.style.removeProperty("--rise"));
        return;
      }
      pin.setAttribute("data-enhanced", "");
      panels = Array.from(track.querySelectorAll<HTMLElement>("[data-panel]"));
      distance = trackDistance(track.scrollWidth, window.innerWidth);
      pin.style.height = `calc(100svh + ${distance}px)`;
      render();
    };

    const resize = new ResizeObserver(measure);
    resize.observe(track);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    wide.addEventListener("change", measure);
    measure();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      wide.removeEventListener("change", measure);
    };
  }, []);

  return (
    <div ref={pinRef} className={styles.pin}>
      <div className={styles.sticky}>
        <div ref={trackRef} className={styles.track} role="list" aria-label={label}>
          {children}
        </div>
      </div>
    </div>
  );
}
