import type { Locale } from "@portfolio/shared";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { SkillGroup, SkillsContent } from "./types.ts";

export type { SkillGroup, SkillsContent };

export const skillsContent: Record<Locale, SkillsContent> = { en, es };
