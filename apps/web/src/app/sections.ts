/** Page order; ids double as nav anchors and as keys of `Dictionary["sections"]`. */
export const SECTION_IDS = [
  "hero",
  "projects",
  "skills",
  "experience",
  "education",
  "certifications",
  "contact",
] as const;

export type SectionId = (typeof SECTION_IDS)[number];
