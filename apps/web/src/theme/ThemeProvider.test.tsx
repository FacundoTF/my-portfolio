import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { stubSystemTheme } from "../test/helpers.ts";
import { useTheme } from "./ThemeContext.ts";
import { ThemeProvider } from "./ThemeProvider.tsx";

function Toggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {theme}
    </button>
  );
}

function renderToggle() {
  render(
    <ThemeProvider>
      <Toggle />
    </ThemeProvider>,
  );
  return screen.getByRole("button");
}

describe("ThemeProvider", () => {
  it("starts from the system preference and applies it to the document", () => {
    stubSystemTheme("dark");
    expect(renderToggle()).toHaveTextContent("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("does not persist anything until the user toggles", () => {
    stubSystemTheme("dark");
    renderToggle();
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("toggles, updates the document and persists the choice", async () => {
    stubSystemTheme("light");
    const button = renderToggle();

    await userEvent.click(button);

    expect(button).toHaveTextContent("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("restores a persisted choice over the system preference", () => {
    stubSystemTheme("dark");
    localStorage.setItem("theme", "light");
    expect(renderToggle()).toHaveTextContent("light");
  });
});
