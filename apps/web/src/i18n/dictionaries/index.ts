import type { Locale } from "@portfolio/shared";
import { type Dictionary, en } from "./en.ts";
import { es } from "./es.ts";

export type { Dictionary };

/** `Record<Locale, ...>` makes a newly added locale without a dictionary a type error. */
export const dictionaries: Record<Locale, Dictionary> = { en, es };
