import type { KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import CapabilityVignette from "./CapabilityVignettes";
import { CapabilityIcon } from "./icons";
import { vignetteFor, type Capability } from "./serviceModel";
import styles from "./switchboard.module.css";
import stage from "./capabilities.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Editorial capability switcher: a large numbered index on the left (vertical
 * tablist) and a stage on the right with the illustrative scene, copy, feature
 * chips and CTAs. Every panel stays in the DOM for crawlers; only the selected
 * one displays (`grid` goes on the selected panel only: it would beat [hidden]).
 */
export default function CapabilitySwitchboard({
  capabilities,
  activeIndex,
  onKeyDown,
  select,
}: {
  capabilities: Capability[];
  activeIndex: number;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  select: (index: number, tab?: HTMLElement | null, focus?: boolean) => void;
}) {
  return (
    <div className={styles.board}>
      <div
        role="tablist"
        aria-label="Capabilities"
        aria-orientation="vertical"
        onKeyDown={onKeyDown}
        className={styles.index}
      >
        {capabilities.map((capability, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={capability.id}
              id={`capability-tab-${capability.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`capability-panel-${capability.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={(event) => select(index, event.currentTarget)}
              className={styles.tab}
            >
              <span className={styles.num} aria-hidden="true">
                {pad(index + 1)}
              </span>
              <span className={`${styles.tabTitle} font-display`}>{capability.title}</span>
              <ArrowUpRight className={styles.tabArrow} aria-hidden="true" />
            </button>
          );
        })}
        <p className={styles.count} aria-hidden="true">
          {pad(activeIndex + 1)} <span>/ {pad(capabilities.length)}</span>
        </p>
      </div>

      <div className={styles.panels}>
        {capabilities.map((capability, index) => {
          const selected = index === activeIndex;
          return (
            <div
              key={capability.id}
              id={`capability-panel-${capability.id}`}
              role="tabpanel"
              aria-labelledby={`capability-tab-${capability.id}`}
              tabIndex={selected ? 0 : -1}
              hidden={!selected}
              className={selected ? `grid ${styles.panel}` : "hidden"}
            >
              <figure className={styles.stage}>
                <span className={styles.ghost} aria-hidden="true">
                  {pad(index + 1)}
                </span>
                {(["tl", "tr", "bl", "br"] as const).map((corner) => (
                  <Plus key={corner} className={`${styles.corner} ${styles[corner]}`} aria-hidden="true" />
                ))}
                <div className={`${stage.stage} ${styles.scene}`} aria-hidden="true">
                  {selected ? <CapabilityVignette kind={vignetteFor(capability.iconKey)} /> : null}
                </div>
                <figcaption className={styles.caption}>
                  <CapabilityIcon iconKey={capability.iconKey} className="h-3.5 w-3.5 text-signal" />
                  Illustrative example
                  <span className="sr-only">: not a real client conversation, system, or result.</span>
                </figcaption>
              </figure>

              <div className={styles.copy}>
                <div>
                  <h3 className={`${styles.title} font-display`}>{capability.title}</h3>
                  {capability.subtitle ? <p className={styles.subtitle}>{capability.subtitle}</p> : null}
                  {capability.description ? <p className={styles.description}>{capability.description}</p> : null}
                  <div className={styles.actions}>
                    <Link href="/quote" className={styles.primary}>
                      Get a Quote
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    {capability.href ? (
                      <Link href={capability.href} className={styles.secondary}>
                        View {capability.title}
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </div>

                {capability.features.length > 0 ? (
                  <div>
                    <h4 className={styles.featuresLabel}>What this can include</h4>
                    <ul className={styles.chips}>
                      {capability.features.map((feature) => (
                        <li key={feature} className={styles.chip}>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
