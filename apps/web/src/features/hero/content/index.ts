import type { Locale } from "@portfolio/shared";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { HeroContent } from "./types.ts";

export type { HeroContent };

export const heroContent: Record<Locale, HeroContent> = { en, es };
