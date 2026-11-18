import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CredentialList } from "./CredentialList.tsx";

describe("CredentialList", () => {
  it("renders a period with time elements and the optional fields", () => {
    render(
      <CredentialList
        label="Degrees"
        items={[
          {
            id: "d",
            title: "Degree",
            issuer: "University",
            start: { iso: "2020-01", label: "Jan 2020" },
            end: { iso: "2024-12", label: "Dec 2024" },
            detail: "With honours",
          },
        ]}
      />,
    );

    expect(screen.getByRole("list", { name: "Degrees" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Degree" })).toBeInTheDocument();
    expect(screen.getByText("University")).toBeInTheDocument();
    expect(screen.getByText("Jan 2020")).toHaveAttribute("datetime", "2020-01");
    expect(screen.getByText("Dec 2024")).toHaveAttribute("datetime", "2024-12");
    expect(screen.getByText("With honours")).toBeInTheDocument();
  });

  it("renders a single date when there is no start", () => {
    render(
      <CredentialList
        label="Certs"
        items={[{ id: "c", title: "Exam", end: { iso: "2020-12", label: "Dec 2020" } }]}
      />,
    );

    expect(screen.getByText("Dec 2020")).toHaveAttribute("datetime", "2020-12");
    expect(screen.getByText("Dec 2020").parentElement).toHaveTextContent(/^Dec 2020$/);
  });
});
