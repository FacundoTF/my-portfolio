import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { stubReducedMotion } from "../test/helpers.ts";
import { Reveal } from "./Reveal.tsx";

describe("Reveal", () => {
  it("starts hidden and offset until scrolled into view", () => {
    stubReducedMotion(false);
    render(<Reveal className="x">Content</Reveal>);

    const element = screen.getByText("Content");
    expect(element).toHaveClass("x");
    expect(element).toHaveStyle({ opacity: "0" });
    expect(element.style.transform).toContain("translateY(8px)");
  });

  it("renders the final state with no animation props under reduced motion", () => {
    stubReducedMotion(true);
    render(<Reveal className="x">Content</Reveal>);

    const element = screen.getByText("Content");
    expect(element).toBeVisible();
    expect(element).toHaveClass("x");
    expect(element).not.toHaveAttribute("style");
  });

  it("animates by default when matchMedia is unavailable", () => {
    render(<Reveal>Content</Reveal>);

    expect(screen.getByText("Content")).toHaveStyle({ opacity: "0" });
  });
});
