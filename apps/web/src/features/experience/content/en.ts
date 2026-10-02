// Provisional content: sample copy to be replaced by the owner. Keep `es.ts` in sync with this file.
import type { ExperienceContent } from "./types.ts";

export const en: ExperienceContent = {
  entries: [
    {
      id: "northwind",
      role: "Full-stack developer",
      organisation: "Northwind Labs",
      start: { iso: "2023-03", label: "Mar 2023" },
      end: null,
      summary:
        "Own features from database to interface in a TypeScript monorepo for a logistics SaaS.",
      highlights: [
        "Cut the average page load by a third by splitting bundles and caching API responses.",
        "Introduced contract tests between the API and the React client.",
        "Mentored two junior developers through weekly pairing sessions.",
      ],
      tech: ["TypeScript", "React", "Deno", "PostgreSQL"],
    },
    {
      id: "pixel-forge",
      role: "Frontend developer",
      organisation: "Pixel Forge Studio",
      start: { iso: "2021-02", label: "Feb 2021" },
      end: { iso: "2023-02", label: "Feb 2023" },
      summary: "Built interactive marketing sites and a shared component library for game studios.",
      highlights: [
        "Shipped a design system used by five product teams.",
        "Raised Lighthouse accessibility scores above 95 on every public site.",
      ],
      tech: ["React", "CSS", "Vite", "Storybook"],
    },
    {
      id: "freelance",
      role: "Freelance web developer",
      organisation: "Independent",
      start: { iso: "2019-06", label: "Jun 2019" },
      end: { iso: "2021-01", label: "Jan 2021" },
      summary: "Delivered websites and small internal tools for local businesses.",
      highlights: [
        "Delivered a dozen client projects from first call to deployment.",
        "Automated recurring reports, saving a client about ten hours a week.",
      ],
      tech: ["JavaScript", "Node.js", "SQLite"],
    },
  ],
};
