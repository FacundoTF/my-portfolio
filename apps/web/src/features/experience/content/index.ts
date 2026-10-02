import type { Locale } from "@portfolio/shared";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { ExperienceContent, ExperienceEntry, PeriodPoint } from "./types.ts";

export type { ExperienceContent, ExperienceEntry, PeriodPoint };

export const experienceContent: Record<Locale, ExperienceContent> = { en, es };
