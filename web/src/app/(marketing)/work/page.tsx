import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageEndCta from "@/components/patterns/PageEndCta";
import PageHero from "@/components/patterns/PageHero";
import ProjectCard from "@/components/work/ProjectCard";
import { getPublishedCaseStudies } from "@/lib/data";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const cases = await getPublishedCaseStudies();
  const enabled = (cases?.length ?? 0) >= 1;
  return {
    title: "Our work",
    description:
      "Selected AorySoft work — real projects cleared for public display.",
    alternates: { canonical: "/work" },
    robots: enabled
      ? undefined
      : { index: false, follow: false },
  };
}

/** Every published project as a two-column card grid (one column on phones). */
export default async function WorkPage() {
  const cases = (await getPublishedCaseStudies()) ?? [];
  if (cases.length < 1) notFound();

  return (
    <main>
      <PageHero
        eyebrow="Our work"
        title={
          <>
            Products, AI systems, and automation <em className="italic">we have shipped.</em>
          </>
        }
        lead="Projects cleared for public display. We do not publish fictional client work."
      />

      <section aria-label="Projects" className="section-y">
        <div className="shell">
          <ol className="grid gap-x-[clamp(2rem,5vw,4.5rem)] gap-y-[clamp(3rem,9svh,5.5rem)] md:grid-cols-2">
            {cases.map((item, index) => (
              <li key={item.id} className={index % 2 === 1 ? "md:mt-[clamp(3rem,12svh,8rem)]" : undefined}>
                <ProjectCard project={item} position={index} headingLevel="h2" />
              </li>
            ))}
          </ol>

          <p className="mt-[clamp(3.5rem,10svh,6rem)] max-w-2xl border-t border-line pt-6 text-base leading-relaxed text-ink-muted">
            Not every project can be shown publicly. If you want to see something close
            to what you are planning, ask and we will share relevant examples privately.
          </p>
        </div>
      </section>

      <PageEndCta title="Start a project" secondary={{ href: "/services", label: "Explore services" }} />
    </main>
  );
}
