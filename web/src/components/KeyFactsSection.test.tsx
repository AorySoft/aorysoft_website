import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import KeyFactsSection from "./KeyFactsSection";
import { KEY_FACTS } from "./sections/keyFacts";

afterEach(cleanup);

describe("KeyFactsSection", () => {
  it("renders every fact with its final value for screen readers", () => {
    render(<KeyFactsSection />);
    const section = screen.getByRole("region", { name: "A snapshot of how we work and what we ship." });
    const items = within(section).getAllByRole("listitem");
    expect(items).toHaveLength(KEY_FACTS.length + 1);
    for (const fact of KEY_FACTS) {
      expect(within(section).getByText(fact.label)).toBeInTheDocument();
      expect(within(section).getByText(`${fact.value}${fact.suffix}`)).toHaveClass("sr-only");
    }
  });
});
