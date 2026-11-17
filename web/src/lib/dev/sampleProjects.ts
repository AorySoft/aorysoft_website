import type { CaseStudyRow } from "@/lib/types";

/**
 * LOCAL PREVIEW ONLY. Fictional projects so the "Selected work" strip, /work
 * and /work/[slug] can be checked in `npm run dev` before real projects are
 * published. Never served in production builds (see `withDevSamples`), because
 * PRODUCT.md forbids presenting invented client work.
 */
export const DEV_SAMPLES_ENABLED =
  process.env.NODE_ENV === "development" && process.env.DEV_SAMPLE_PROJECTS !== "off";

const stamp = "2026-11-01T00:00:00.000Z";

function sample(
  i: number,
  p: Pick<CaseStudyRow, "slug" | "title" | "summary" | "category" | "services" | "year"> & {
    featured?: boolean;
  },
): CaseStudyRow {
  return {
    id: `dev-sample-${i}`,
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    category: p.category,
    services: p.services,
    year: p.year,
    client: "Sample project (local preview)",
    featured_on_home: p.featured ?? true,
    sort_order: i,
    status: "published",
    published_at: stamp,
    created_at: stamp,
    updated_at: stamp,
    body: [
      "SAMPLE CONTENT — local preview only. Replace with the real write-up.",
      "",
      "The challenge\nA short paragraph on the problem the client had, who it affected, and why the old way was not working.",
      "",
      "What we built\nThe system we delivered, the key decisions, and how it fits into the client's existing tools.",
      "",
      "How it is going\nWhat changed after launch, in plain terms the client has approved for publication.",
    ].join("\n"),
  };
}

export const SAMPLE_PROJECTS: CaseStudyRow[] = [
  sample(1, {
    slug: "sample-support-triage-agent",
    title: "Support Triage Agent",
    summary: "AI agent that reads incoming tickets, tags them, and drafts first replies for review.",
    category: "AI agent",
    services: ["Discovery", "LLM integration", "Helpdesk API"],
    year: 2026,
  }),
  sample(2, {
    slug: "sample-clinic-booking-platform",
    title: "Clinic Booking Platform",
    summary: "Web app for appointments, reminders, and a staff dashboard across three locations.",
    category: "Web app",
    services: ["Product design", "Next.js", "Supabase"],
    year: 2026,
  }),
  sample(3, {
    slug: "sample-invoice-automation",
    title: "Invoice Automation",
    summary: "n8n workflow that pulls invoices from email, extracts the fields, and posts them to accounting.",
    category: "Automation",
    services: ["n8n", "Document extraction", "Accounting sync"],
    year: 2025,
  }),
  sample(4, {
    slug: "sample-retail-assistant",
    title: "Retail Shopping Assistant",
    summary: "Product-aware chatbot that answers sizing and stock questions on the storefront.",
    category: "AI chatbot",
    services: ["RAG", "Catalogue sync", "Widget"],
    year: 2025,
  }),
  sample(5, {
    slug: "sample-field-ops-app",
    title: "Field Ops Mobile App",
    summary: "Offline-first app for technicians to log jobs, photos, and signatures on site.",
    category: "Mobile app",
    services: ["React Native", "Offline sync", "API"],
    year: 2025,
  }),
  sample(6, {
    slug: "sample-analytics-portal",
    title: "Analytics Portal",
    summary: "Client portal that turns raw operations data into weekly dashboards and alerts.",
    category: "Web app",
    services: ["Data modelling", "Dashboards", "Auth"],
    year: 2024,
  }),
  sample(7, {
    slug: "sample-lead-qualifier",
    title: "Lead Qualifier",
    summary: "Voice and chat agent that qualifies inbound leads and books calls into the sales calendar.",
    category: "AI agent",
    services: ["Voice AI", "CRM integration", "Calendar"],
    year: 2024,
    featured: false,
  }),
];

/** In dev, fall back to the samples when there are no published projects (or the query failed). */
export function withDevSamples(rows: CaseStudyRow[] | null): CaseStudyRow[] | null {
  if (!DEV_SAMPLES_ENABLED || (rows && rows.length > 0)) return rows;
  return SAMPLE_PROJECTS;
}

export function devSampleBySlug(slug: string): CaseStudyRow | null {
  if (!DEV_SAMPLES_ENABLED) return null;
  return SAMPLE_PROJECTS.find((p) => p.slug === slug) ?? null;
}
