import { describe, expect, it } from "vitest";
import { HOME_PROJECT_LIMIT, nextProject, pickHomeProjects, projectHref, projectIndex, projectMeta } from "./projectModel";

const rows = (flags: boolean[]) => flags.map((featured_on_home, i) => ({ slug: `p${i}`, featured_on_home }));

describe("pickHomeProjects", () => {
  it("shows only flagged projects, in listing order", () => {
    expect(pickHomeProjects(rows([false, true, false, true])).map((p) => p.slug)).toEqual(["p1", "p3"]);
  });

  it("falls back to the first projects when none are flagged", () => {
    const picked = pickHomeProjects(rows(Array(10).fill(false)));
    expect(picked).toHaveLength(HOME_PROJECT_LIMIT);
    expect(picked[0].slug).toBe("p0");
  });

  it("caps flagged projects at the limit and handles no data", () => {
    expect(pickHomeProjects(rows(Array(9).fill(true)), 4)).toHaveLength(4);
    expect(pickHomeProjects(null)).toEqual([]);
  });
});

describe("nextProject", () => {
  const list = [{ slug: "a" }, { slug: "b" }, { slug: "c" }];

  it("returns the following project and wraps at the end", () => {
    expect(nextProject(list, "a")?.slug).toBe("b");
    expect(nextProject(list, "c")?.slug).toBe("a");
  });

  it("returns null for a lone or unknown project", () => {
    expect(nextProject([{ slug: "a" }], "a")).toBeNull();
    expect(nextProject(list, "zzz")).toBeNull();
  });
});

describe("formatting", () => {
  it("builds hrefs, two-digit indexes and the meta line", () => {
    expect(projectHref("crm-bot")).toBe("/work/crm-bot");
    expect(projectIndex(0)).toBe("01");
    expect(projectIndex(11)).toBe("12");
    expect(projectMeta({ category: "AI agent", year: 2026 })).toBe("AI agent · 2026");
    expect(projectMeta({ category: null, year: 2025 })).toBe("2025");
    expect(projectMeta({ category: "", year: null })).toBe("");
  });
});
