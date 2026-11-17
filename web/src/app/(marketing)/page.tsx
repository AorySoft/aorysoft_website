import type { Metadata } from "next";
import HeroSection from "@/components/HeroSection";
import AboutIntroSection from "@/components/AboutIntroSection";
import KeyFactsSection from "@/components/KeyFactsSection";
import ServicesSection from "@/components/ServicesSection";
import HowWeWorkSection from "@/components/HowWeWorkSection";
import TechnologiesSection from "@/components/TechnologiesSection";
import IndustriesSection from "@/components/IndustriesSection";
import ReviewsSection from "@/components/ReviewsSection";
import FinalCtaSection from "@/components/FinalCtaSection";
import WorkShowcase from "@/components/work/WorkShowcase";
import { getActiveServices, getPublishedCaseStudies, getPublishedReviews } from "@/lib/data";
import { SITE_DEFAULT_TITLE } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  // absolute: the root template ("%s | AorySoft") would otherwise repeat the brand.
  title: { absolute: SITE_DEFAULT_TITLE },
  description:
    "AorySoft builds AI chatbots, agents, workflow automation, and web applications for businesses that need software that ships and stays maintainable.",
  keywords: [
    "AI chatbots",
    "AI agents",
    "automation",
    "n8n",
    "web development",
    "Next.js",
    "AorySoft",
  ],
  alternates: { canonical: "/" },
};

// Home is a summary: every section links on to its dedicated page. Reviews
// render only once at least one is published (no empty band); careers live in
// the nav and footer. #work is the WorkShowcase once a project is published,
// otherwise FinalCtaSection carries the anchor and the honest no-work note.
export default async function Home() {
  const [services, reviews, cases] = await Promise.all([
    getActiveServices(),
    getPublishedReviews(),
    getPublishedCaseStudies(),
  ]);

  // overflow-x-clip, not -hidden: "hidden" makes <main> a scroll container,
  // which breaks position: sticky (the pinned "Selected work" strip).
  return (
    <main className="overflow-x-clip">
      <HeroSection services={services} />
      <AboutIntroSection />
      <KeyFactsSection />
      <ServicesSection services={services} />
      <WorkShowcase projects={cases} />
      <HowWeWorkSection />
      <TechnologiesSection />
      <IndustriesSection />
      {reviews && reviews.length > 0 ? <ReviewsSection reviews={reviews} /> : null}
      <FinalCtaSection hasWork={(cases?.length ?? 0) > 0} />
    </main>
  );
}
