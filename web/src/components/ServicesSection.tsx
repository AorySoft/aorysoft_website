"use client";

import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ServiceRow } from "@/lib/types";
import CapabilitySwitchboard from "@/components/capabilities/CapabilitySwitchboard";
import styles from "@/components/capabilities/switchboard.module.css";
import {
  CAPABILITY_EVENT,
  findCapabilityIndex,
  toCapabilities,
} from "@/components/capabilities/serviceModel";

const HEADING = "Capabilities";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ServicesSection = ({ services: rows }: { services?: ServiceRow[] | null }) => {
  const capabilities = useMemo(() => toCapabilities(rows), [rows]);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = capabilities[Math.min(activeIndex, Math.max(capabilities.length - 1, 0))];

  const select = useCallback((index: number, tab?: HTMLElement | null, focus = false) => {
    setActiveIndex(index);
    if (!tab) return;
    if (focus) tab.focus({ preventScroll: true });
    // Keep the chosen tab in view inside the scrolling rail without moving the page.
    const rail = tab.parentElement;
    if (rail && rail.scrollWidth > rail.clientWidth) {
      const left = tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2;
      rail.scrollTo({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, []);

  // Hero nodes ask for a capability by icon key.
  useEffect(() => {
    const onRequest = (event: Event) => {
      const keys = (event as CustomEvent<{ keys: string[] }>).detail?.keys ?? [];
      const index = findCapabilityIndex(capabilities, keys);
      if (index !== -1) select(index);
    };
    window.addEventListener(CAPABILITY_EVENT, onRequest);
    return () => window.removeEventListener(CAPABILITY_EVENT, onRequest);
  }, [capabilities, select]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = capabilities.length - 1;
    if (last < 0) return;
    const moves: Record<string, number> = {
      ArrowDown: activeIndex === last ? 0 : activeIndex + 1,
      ArrowRight: activeIndex === last ? 0 : activeIndex + 1,
      ArrowUp: activeIndex === 0 ? last : activeIndex - 1,
      ArrowLeft: activeIndex === 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = moves[event.key];
    const tabs = event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]');
    select(next, tabs[next] ?? null, true);
  };

  return (
    <section id="services" aria-labelledby="services-title" className={`${styles.section} scroll-mt-16`}>
      <div className="shell-wide">
        <div className={styles.head}>
          <div>
            <p className={styles.label}>What we build</p>
            <h2 id="services-title" className={`${styles.heading} font-display`}>
              <span className="sr-only">{HEADING}</span>
              <span aria-hidden="true">
                {Array.from(HEADING).map((char, i) => (
                  <span key={i} className={styles.char} style={{ "--i": i } as React.CSSProperties}>
                    {char}
                  </span>
                ))}
              </span>
            </h2>
          </div>
          <div>
            <p className={styles.lead}>
              Product engineering, AI, and automation in one place. Pick what you need, or ask us to help shape the
              first version.
            </p>
            <Link href="/services" className={styles.all}>
              All services
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {capabilities.length === 0 || !active ? (
          <div className="mt-12 max-w-2xl space-y-6 md:mt-16">
            <p className="text-base leading-relaxed text-ink-muted">
              No published capabilities yet. When services are listed in the
              CMS they appear here. Until then, tell us what you need and we
              will help shape the first version.
            </p>
            <Link href="/quote" className={styles.primary}>
              Get a Quote
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <CapabilitySwitchboard
            capabilities={capabilities}
            activeIndex={activeIndex}
            onKeyDown={onKeyDown}
            select={select}
          />
        )}
      </div>
    </section>
  );
};

export default ServicesSection;
