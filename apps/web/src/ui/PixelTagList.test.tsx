import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PixelTagList } from "./PixelTagList.tsx";

describe("PixelTagList", () => {
  it("renders a named list with one item per tag, without any provider", () => {
    render(<PixelTagList items={["React", "Deno"]} label="Stack" />);

    const list = screen.getByRole("list", { name: "Stack" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["React", "Deno"]);
  });
});
