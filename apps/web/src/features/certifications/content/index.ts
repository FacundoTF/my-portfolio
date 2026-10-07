import type { Locale } from "@portfolio/shared";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { CertificationsContent } from "./types.ts";

export type { CertificationsContent };

export const certificationsContent: Record<Locale, CertificationsContent> = { en, es };
