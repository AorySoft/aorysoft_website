import Link from "next/link";
import { ArrowDown, ArrowRight, Globe, Sparkle, Zap } from "lucide-react";
import type { ServiceRow } from "@/lib/types";
import { serviceHrefFor } from "@/components/capabilities/serviceModel";
import BlastHero from "@/components/hero/blast/BlastHero";
import { HERO_NODES } from "@/components/hero/nodes";
import RopeField from "@/components/hero/ropes/RopeField";
import styles from "@/components/hero/HeroSection.module.css";

const PHRASE = "real-world impact";

/** The phrase resolves out of a blur, letter by letter (screen readers get the plain text). */
function BlurPhrase({ text }: { text: string }) {
  let index = 0;
  return (
    <em className={`${styles.phrase} not-italic`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 ? " " : null}
            <span className={styles.word}>
              {Array.from(word).map((char) => (
                <span key={index} className={styles.char} style={{ "--i": index++ } as React.CSSProperties}>
                  {char}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </em>
  );
}

/**
 * Full-bleed hero under the transparent nav: headline + CTAs top-left, the 3D A
 * centred, ropes across the whole screen, and a bottom rail (scroll cue · blast
 * cue · studio card + lead).
 */
const HeroSection = ({ services }: { services?: ServiceRow[] | null }) => {
  // Kept for the SVG fallback's API; the bare hero mark shows no node labels.
  const nodeHrefs = HERO_NODES.map((node) => serviceHrefFor(services, node.keys));

  return (
    <section aria-labelledby="hero-title" className={`${styles.hero} relative isolate overflow-hidden`}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className={`${styles.field} absolute inset-0`} />
        <RopeField className="absolute inset-0" />
      </div>

      <div className={`shell-wide ${styles.layout}`}>
        <div className={styles.copy}>
          <h1
            id="hero-title"
            data-quake
            className={`${styles.title} font-display leading-[0.98] tracking-[-0.03em] text-ink`}
          >
            AI-first solutions,{" "}
            <br className="hidden lg:inline" />
            <BlurPhrase text={PHRASE} />
          </h1>

          <div data-quake className={styles.actions}>
            <Link href="/quote" className={styles.cta}>
              <span>Get a quote</span>
              <ArrowRight size={16} aria-hidden="true" className={styles.arrow} />
            </Link>
            <Link href="/contact" className={styles.cta}>
              <span>Book a call</span>
              <ArrowRight size={16} aria-hidden="true" className={styles.arrow} />
            </Link>
          </div>
        </div>

        {/* In the flow on phones; floats dead-centre behind the copy from lg up. */}
        <div className={styles.art}>
          <BlastHero nodeHrefs={nodeHrefs} />
        </div>

        <div className={styles.rail}>
          <a href="#services" className={styles.scroll} aria-label="Scroll to services">
            <ArrowDown size={14} aria-hidden="true" />
          </a>

          <div className={styles.cue}>
            <button type="button" data-blast-trigger className={styles.blast} aria-label="Hold to blast the logo apart">
              Hold to <Sparkle size={16} aria-hidden="true" className={styles.spark} /> blast
            </button>
            <p className={styles.lines}>
              Touch <Zap size={14} aria-hidden="true" className={styles.bolt} /> the lines.
            </p>
          </div>

          <div data-quake className={styles.info}>
            <dl className={styles.card}>
              <div className={styles.cell}>
                <dt className="sr-only">Where</dt>
                <Globe size={26} strokeWidth={1.25} aria-hidden="true" />
                <dd>Worldwide</dd>
              </div>
              <div className={styles.cell}>
                <dt className="sr-only">What</dt>
                <dd>AI-first studio for web, apps &amp; automation.</dd>
              </div>
            </dl>
            <p className={styles.lead}>
              We build websites, apps, AI systems, and automation that help teams get work done.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
