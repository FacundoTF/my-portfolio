import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PixelLink } from "./PixelLink.tsx";

describe("PixelLink", () => {
  it("renders an anchor with the button look and an optional primary fill", () => {
    render(
      <>
        <PixelLink href="#a" variant="primary">
          Primary
        </PixelLink>
        <PixelLink href="#b">Secondary</PixelLink>
      </>,
    );

    const primary = screen.getByRole("link", { name: "Primary" });
    expect(primary).toHaveAttribute("href", "#a");
    expect(primary).toHaveClass("pixel-button", "pixel-button--primary");
    expect(screen.getByRole("link", { name: "Secondary" })).not.toHaveClass(
      "pixel-button--primary",
    );
  });
});
