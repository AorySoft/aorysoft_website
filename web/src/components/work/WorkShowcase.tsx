import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Eyebrow from "@/components/patterns/Eyebrow";
import HorizontalTrack from "./HorizontalTrack";
import ProjectCard from "./ProjectCard";
import { type Project, pickHomeProjects } from "./projectModel";
import styles from "./work.module.css";

/**
 * Home "Selected work": an intro panel, the featured projects, and a closing
 * "View all" panel, pinned and scrolled sideways on wide screens.
 * Renders nothing until at least one project is published.
 */
export default function WorkShowcase({
  projects,
  total,
}: {
  projects: readonly Project[] | null | undefined;
  /** Every published project, for the "View all" count. */
  total?: number;
}) {
  const shown = pickHomeProjects(projects);
  if (shown.length === 0) return null;
  const count = total ?? projects?.length ?? shown.length;

  return (
    <section id="work" aria-labelledby="work-title" className={`${styles.light} scroll-mt-16`}
      data-theme="light"
    >
      <HorizontalTrack label="Selected projects">
        <div role="listitem" data-panel className={`${styles.panel} ${styles.panelIntro}`}>
          <Eyebrow>Selected work</Eyebrow>
          <h2
            id="work-title"
            className="mt-5 text-balance font-display text-[clamp(2.25rem,min(5.4vw,9svh),4.75rem)] leading-[1.02] tracking-[-0.025em] text-ink"
          >
            Built and <em className="italic">shipped.</em>
          </h2>
          <p className="body-lead mt-5 max-w-[28rem]">
            A few of the products, AI systems, and automations we have delivered.
          </p>
          <Link href="/work" className="btn-secondary mt-8 self-start">
            View all projects
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {shown.map((project, position) => (
          <div key={project.id} role="listitem" data-panel className={`${styles.panel}`}>
            <div className={styles.rise}>
              <ProjectCard project={project} position={position} />
            </div>
          </div>
        ))}

        <div role="listitem" data-panel className={`${styles.panel}`}>
          <div className={`${styles.rise} flex flex-col items-start gap-6`}>
            <p className="font-display text-[clamp(2rem,min(4vw,7svh),3.5rem)] leading-[1.05] text-ink">
              {count > shown.length ? `${count - shown.length} more on the work page.` : "See every project in one place."}
            </p>
            <Link href="/work" className="btn-primary">
              View all projects
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </HorizontalTrack>
    </section>
  );
}
