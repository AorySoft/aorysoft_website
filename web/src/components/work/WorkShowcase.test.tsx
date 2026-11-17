import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import ProjectCard from "./ProjectCard";
import type { Project } from "./projectModel";
import WorkShowcase from "./WorkShowcase";

afterEach(cleanup);

const project = (i: number, extra: Partial<Project> = {}): Project => ({
  id: `id-${i}`,
  slug: `project-${i}`,
  title: `Project ${i}`,
  summary: `Summary ${i}`,
  category: "AI agent",
  services: ["Discovery", "Build"],
  year: 2026,
  client: null,
  featured_on_home: false,
  ...extra,
});

describe("ProjectCard", () => {
  it("links to the detail page and shows meta, title, summary and services", () => {
    render(<ProjectCard project={project(1)} position={0} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/work/project-1");
    expect(within(link).getByRole("heading", { level: 3, name: "Project 1" })).toBeInTheDocument();
    expect(link).toHaveTextContent("AI agent · 2026");
    expect(link).toHaveTextContent("Summary 1");
    expect(within(link).getByRole("list", { name: "Services" }).children).toHaveLength(2);
    expect(link).toHaveTextContent("Explore project");
  });

  it("renders the image placeholder until project images exist", () => {
    const { container } = render(<ProjectCard project={project(1)} position={2} />);
    const frame = container.querySelector('[data-placeholder="true"]');
    expect(frame).toHaveAttribute("aria-hidden", "true");
    expect(frame).toHaveTextContent("03");
  });

  it("skips empty optional fields", () => {
    render(<ProjectCard project={project(1, { summary: null, category: null, year: null, services: [] })} position={0} />);
    expect(screen.queryByRole("list", { name: "Services" })).not.toBeInTheDocument();
    expect(screen.getByRole("link")).not.toHaveTextContent("·");
  });
});

describe("WorkShowcase", () => {
  it("renders nothing without published projects", () => {
    const { container } = render(<WorkShowcase projects={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the featured projects between the intro and the View all panel", () => {
    const projects = [1, 2, 3, 4].map((i) => project(i, { featured_on_home: i !== 3 }));
    render(<WorkShowcase projects={projects} />);

    const section = screen.getByRole("region", { name: /built and shipped/i });
    expect(section).toHaveAttribute("id", "work");
    const items = within(section).getAllByRole("listitem").filter((el) => el.hasAttribute("data-panel"));
    expect(items).toHaveLength(3 + 2); // intro + 3 featured + closing panel
    expect(within(section).queryByText("Project 3")).not.toBeInTheDocument();
    expect(within(section).getByText("1 more on the work page.")).toBeInTheDocument();
    expect(within(section).getAllByRole("link", { name: /view all projects/i })).toHaveLength(2);
  });

  it("renders as a light (white) band inside the dark page", () => {
    render(<WorkShowcase projects={[project(1)]} />);
    expect(screen.getByRole("region", { name: /built and shipped/i })).toHaveAttribute("data-theme", "light");
  });
});
