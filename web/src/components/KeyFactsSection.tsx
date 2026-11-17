import CountUp from "@/components/sections/CountUp";
import { KEY_FACTS } from "@/components/sections/keyFacts";
import styles from "@/components/sections/KeyFacts.module.css";

const HEADING = "A snapshot of how we work and what we ship.";

/**
 * "Key facts": a small label, a heading that resolves out of a blur letter by
 * letter, then a grid of large zero-padded counters (050+) on hairline tiles,
 * closed by a statement tile. Figures live in sections/keyFacts.ts.
 */
export default function KeyFactsSection() {
  let index = 0;
  return (
    <section aria-labelledby="key-facts-title" className={styles.section}>
      <div className="shell-wide">
        <div className={styles.head}>
          <p className={styles.label}>Key facts</p>
          <h2 id="key-facts-title" className={`${styles.title} font-display`}>
            <span className="sr-only">{HEADING}</span>
            <span aria-hidden="true">
              {HEADING.split(" ").map((word, w) => (
                <span key={w}>
                  {w > 0 ? " " : null}
                  <span className={styles.wordBox}>
                    {Array.from(word).map((char) => (
                      <span key={index} className={styles.char} style={{ "--i": index++ } as React.CSSProperties}>
                        {char}
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </span>
          </h2>
        </div>

        <ul className={styles.grid}>
          {KEY_FACTS.map((fact) => (
            <li key={fact.label} className={styles.tile}>
              <span className={styles.number}>
                <CountUp value={fact.value} suffix={fact.suffix} />
              </span>
              <span className={styles.caption}>{fact.label}</span>
            </li>
          ))}
          <li className={`${styles.tile} ${styles.statement}`}>
            <span className={`${styles.statementText} font-display`}>Different skills. One standard.</span>
            <span className={styles.caption}>Engineers, designers and AI specialists on one team.</span>
          </li>
        </ul>
      </div>
    </section>
  );
}
