import type { CaseStudyRow } from "@/lib/types";

/** Fields the project cards and detail page read (no body on cards). */
export type Project = Pick<
  CaseStudyRow,
  "id" | "slug" | "title" | "summary" | "category" | "services" | "year" | "client" | "featured_on_home"
>;

/** Most projects the home strip shows before the "View all" card. */
export const HOME_PROJECT_LIMIT = 6;

export const projectHref = (slug: string) => `/work/${slug}`;

/** Two-digit index for card numbering: 1 → "01". */
export const projectIndex = (position: number) => String(position + 1).padStart(2, "0");

/**
 * Home strip: projects flagged "Show on home page" (in listing order), or the
 * first ones in listing order when none are flagged.
 */
export function pickHomeProjects<T extends Pick<Project, "featured_on_home">>(
  projects: readonly T[] | null | undefined,
  limit = HOME_PROJECT_LIMIT,
): T[] {
  const list = projects ?? [];
  const featured = list.filter((p) => p.featured_on_home);
  return (featured.length > 0 ? featured : list).slice(0, limit);
}

/** The project after `slug`, wrapping to the first (null when it is the only one). */
export function nextProject<T extends Pick<Project, "slug">>(projects: readonly T[], slug: string): T | null {
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1 || projects.length < 2) return null;
  return projects[(i + 1) % projects.length];
}

/** "AI agent · 2026" style meta line; empty parts are skipped. */
export function projectMeta(project: Pick<Project, "category" | "year">): string {
  return [project.category, project.year].filter((v) => v !== null && v !== undefined && v !== "").join(" · ");
}
