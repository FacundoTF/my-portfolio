export interface PeriodPoint {
  /** ISO year-month (`YYYY-MM`) for the `<time>` element. */
  iso: string;
  /** Localised text shown to the reader. */
  label: string;
}

export interface ExperienceEntry {
  /** Stable key shared by every locale. */
  id: string;
  role: string;
  organisation: string;
  start: PeriodPoint;
  /** `null` marks a current position. */
  end: PeriodPoint | null;
  summary: string;
  highlights: readonly string[];
  tech: readonly string[];
}

export interface ExperienceContent {
  entries: readonly ExperienceEntry[];
}
