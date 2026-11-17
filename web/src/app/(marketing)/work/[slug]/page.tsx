import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import PageEndCta from "@/components/patterns/PageEndCta";
import PageHero from "@/components/patterns/PageHero";
import { ProjectFrame } from "@/components/work/ProjectCard";
import { nextProject, projectHref, projectMeta } from "@/components/work/projectModel";
import { getPublishedCaseStudies, getPublishedCaseStudyBySlug } from "@/lib/data";

export const revalidate = 60;

export async function generateStaticParams() {
  const cases = await getPublishedCaseStudies();
  return (cases ?? []).map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublishedCaseStudyBySlug(slug);
  if (!item) return { title: "Project not found", robots: { index: false, follow: false } };
  const description = item.summary || undefined;
  return {
    title: item.title,
    description,
    alternates: { canonical: projectHref(item.slug) },
    openGraph: { title: item.title, description, url: projectHref(item.slug) },
  };
}

/** One published project: hero, facts, image slot, write-up, and the next project. */
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [item, all] = await Promise.all([getPublishedCaseStudyBySlug(slug), getPublishedCaseStudies()]);
  if (!item) notFound();

  const list = all ?? [];
  const position = Math.max(0, list.findIndex((p) => p.slug === item.slug));
  const next = nextProject(list, item.slug);
  const facts = [
    item.client ? { label: "Client", value: item.client } : null,
    item.category ? { label: "Category", value: item.category } : null,
    item.year ? { label: "Year", value: String(item.year) } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  return (
    <main>
      <PageHero
        back={{ href: "/work", label: "All projects" }}
        eyebrow={projectMeta(item) || "Project"}
        title={item.title}
        lead={item.summary ?? undefined}
      />

      <section aria-label="Project" className="section-y">
        <div className="shell">
          <ProjectFrame project={item} position={position} />

          <div className="mt-[clamp(2.5rem,8svh,5rem)] grid gap-10 md:grid-cols-12 md:gap-8">
            <aside className="md:col-span-4">
              {facts.length > 0 ? (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 md:grid-cols-1">
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">{fact.label}</dt>
                      <dd className="mt-1.5 text-base text-ink">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {item.services.length > 0 ? (
                <div className="mt-6 border-t border-line pt-6">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">Services</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {item.services.map((service) => (
                      <li key={service} className="rounded-full border border-line px-3 py-1 text-xs text-ink-muted">
                        {service}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </aside>

            <div className="max-w-measure whitespace-pre-wrap text-base leading-relaxed text-ink-muted md:col-span-8 md:text-lg">
              {item.body}
            </div>
          </div>
        </div>
      </section>

      {next ? (
        <section aria-label="Next project" className="border-t border-line">
          <Link
            href={projectHref(next.slug)}
            className="group shell flex flex-col gap-3 py-[clamp(3rem,12svh,7rem)] md:flex-row md:items-end md:justify-between"
          >
            <span>
              <span className="block text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">Next project</span>
              <span className="mt-3 block font-display text-[clamp(2.25rem,min(6vw,10svh),5rem)] leading-[1.02] text-ink transition-colors group-hover:text-signal">
                {next.title}
              </span>
            </span>
            <ArrowRight
              size={40}
              aria-hidden="true"
              className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-2 group-hover:text-signal"
            />
          </Link>
        </section>
      ) : null}

      <PageEndCta title="Start a project" secondary={{ href: "/work", label: "All projects" }} />
    </main>
  );
}
