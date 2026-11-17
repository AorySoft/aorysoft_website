import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MARK_PATHS, MARK_VIEWBOX } from "@/components/brand/markGeometry";
import { type Project, projectHref, projectIndex, projectMeta } from "./projectModel";
import styles from "./work.module.css";

/**
 * Image slot for a project. Project images are not wired yet, so every card
 * shows the branded placeholder: logo field, index and category.
 */
export function ProjectFrame({ project, position }: { project: Project; position: number }) {
  return (
    <div className={styles.frame} data-placeholder="true" aria-hidden="true">
      <svg
        className={styles.frameMark}
        viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
        fill="none"
        focusable="false"
      >
        {MARK_PATHS.map((d) => (
          <path key={d} d={d} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {project.category ? <span className={styles.frameLabel}>{project.category}</span> : null}
      <span className={styles.frameIndex}>{projectIndex(position)}</span>
    </div>
  );
}

/** One project: frame, meta, title, summary, services, "Explore project". */
export default function ProjectCard({
  project,
  position,
  headingLevel = "h3",
}: {
  project: Project;
  /** 0-based place in the list, shown as 01, 02… */
  position: number;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const meta = projectMeta(project);

  return (
    <Link href={projectHref(project.slug)} className={`group ${styles.card}`}>
      <ProjectFrame project={project} position={position} />
      <div className="mt-5 flex flex-col gap-3">
        {meta ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">{meta}</p>
        ) : null}
        <Heading className="font-display text-[clamp(1.5rem,min(2.4vw,4.4svh),2.125rem)] leading-tight text-ink">
          {project.title}
        </Heading>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          {project.summary ? (
            <p className="max-w-[26rem] text-sm leading-relaxed text-ink-muted">{project.summary}</p>
          ) : null}
          <span className={`${styles.explore} shrink-0`}>
            Explore project
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </div>
        {project.services.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Services">
            {project.services.map((service) => (
              <li
                key={service}
                className="rounded-full border border-line px-3 py-1 text-xs text-ink-muted"
              >
                {service}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Link>
  );
}
