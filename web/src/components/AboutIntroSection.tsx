import Link from "next/link";
import { ArrowUpRight, Plus, X } from "lucide-react";
import styles from "@/components/sections/AboutIntro.module.css";

const STATEMENT =
  "We are an AI-first software studio built on clear scope, practical engineering, and systems that keep running.";
const TAGLINE = ["Build", "Automate", "Scale"] as const;

/**
 * Home "about" block straight after the hero, in three beats:
 * 1. a large centred statement whose words light up as it scrolls into view;
 * 2. a full-bleed BUILD + AUTOMATE + SCALE band that slides sideways and fills
 *    from dim to bright with scroll;
 * 3. a left-aligned paragraph that sharpens out of a blur, on hairline rules
 *    with small ✕ / + marks, and a link on to /about.
 * All motion is CSS scroll-driven; without support (or with reduced motion)
 * everything simply shows at rest.
 */
export default function AboutIntroSection() {
  return (
    <section aria-labelledby="about-intro-title" className={styles.section}>
      <h2 id="about-intro-title" className="sr-only">
        About AorySoft
      </h2>

      <p className={`shell-wide ${styles.statement} font-display`}>
        {STATEMENT.split(" ").map((word, i) => (
          <span key={i} className={styles.word}>
            {word}{" "}
          </span>
        ))}
      </p>

      <div className={styles.band}>
        <p className="sr-only">{TAGLINE.join(", ")}.</p>
        <div className={styles.bandTrack} aria-hidden="true">
          {[0, 1].map((layer) => (
            <div key={layer} className={layer ? styles.bandLit : styles.bandDim}>
              {TAGLINE.map((word, i) => (
                <span key={word} className={styles.bandItem}>
                  {i > 0 ? <Plus className={styles.bandPlus} strokeWidth={1} /> : null}
                  {word}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className={`shell-wide ${styles.story}`}>
        <p className={styles.kicker}>How we work</p>
        <p className={`${styles.lead} ${styles.blurIn}`}>
          We build small teams around each problem. Every project is led by engineers, designers and AI specialists
          picked for the job, from first scope to running system.
        </p>

        <div className={styles.rule} aria-hidden="true">
          <X className={styles.mark} style={{ left: "70%" }} strokeWidth={1.25} />
        </div>

        <div className={styles.foot}>
          <p className={`${styles.mission} ${styles.blurIn}`}>
            Startups, growing businesses and enterprises come to us for websites, apps, AI agents and automation.
          </p>
          <Link href="/about" className={styles.more}>
            <span>More about us</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className={`${styles.rule} ${styles.ruleShort}`} aria-hidden="true">
          <Plus className={styles.mark} style={{ left: "52%" }} strokeWidth={1.25} />
        </div>
      </div>
    </section>
  );
}
