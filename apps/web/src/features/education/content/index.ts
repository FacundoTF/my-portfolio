import type { Locale } from "@portfolio/shared";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { EducationContent } from "./types.ts";

export type { EducationContent };

export const educationContent: Record<Locale, EducationContent> = { en, es };
