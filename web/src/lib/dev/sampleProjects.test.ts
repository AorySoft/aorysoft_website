import { afterEach, describe, expect, it, vi } from "vitest";

async function load(nodeEnv: string, flag?: string) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);
  if (flag !== undefined) vi.stubEnv("DEV_SAMPLE_PROJECTS", flag);
  return import("./sampleProjects");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("dev sample projects", () => {
  it("are never served outside development", async () => {
    for (const env of ["production", "test"]) {
      const m = await load(env);
      expect(m.withDevSamples(null)).toBeNull();
      expect(m.withDevSamples([])).toEqual([]);
      expect(m.devSampleBySlug(m.SAMPLE_PROJECTS[0].slug)).toBeNull();
    }
  });

  it("fill in for missing projects in development", async () => {
    const m = await load("development");
    expect(m.withDevSamples(null)).toBe(m.SAMPLE_PROJECTS);
    expect(m.withDevSamples([])).toBe(m.SAMPLE_PROJECTS);
    expect(m.devSampleBySlug("sample-invoice-automation")?.title).toBe("Invoice Automation");
  });

  it("step aside once real projects exist, or when switched off", async () => {
    const real = [{ ...(await load("development")).SAMPLE_PROJECTS[0], id: "real" }];
    expect((await load("development")).withDevSamples(real)).toBe(real);
    expect((await load("development", "off")).withDevSamples(null)).toBeNull();
  });

  it("are all labelled as samples with unique slugs", async () => {
    const { SAMPLE_PROJECTS } = await load("development");
    expect(new Set(SAMPLE_PROJECTS.map((p) => p.slug)).size).toBe(SAMPLE_PROJECTS.length);
    for (const p of SAMPLE_PROJECTS) {
      expect(p.slug.startsWith("sample-")).toBe(true);
      expect(p.client).toMatch(/sample/i);
      expect(p.body).toMatch(/^SAMPLE CONTENT/);
    }
  });
});
