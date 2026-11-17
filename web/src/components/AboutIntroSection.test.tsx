import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AboutIntroSection from "./AboutIntroSection";

afterEach(cleanup);

describe("AboutIntroSection", () => {
  it("names the section, reads the statement as one sentence, and links on to /about", () => {
    render(<AboutIntroSection />);

    expect(screen.getByRole("region", { name: "About AorySoft" })).toBeInTheDocument();
    // Split into per-word spans for the scroll reveal; the paragraph still reads as one sentence.
    const statement = screen.getByText((_, el) => el?.tagName === "P" && /^We are an AI-first software studio/.test(el.textContent ?? ""));
    expect(statement.textContent).toContain("systems that keep running.");
    expect(screen.getByRole("link", { name: /More about us/ })).toHaveAttribute("href", "/about");
  });

  it("gives assistive tech the band words once, hiding both visual layers", () => {
    render(<AboutIntroSection />);
    const words = screen.getByText("Build, Automate, Scale.");
    expect(words).toHaveClass("sr-only");
    expect(words.nextElementSibling).toHaveAttribute("aria-hidden", "true");
  });
});
