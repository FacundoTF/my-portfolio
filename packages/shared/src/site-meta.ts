import type { Locale } from "./locale.ts";

/** Owner name, used as the Open Graph site name and by the UI brand. */
export const SITE_NAME = "Facundo Farneda";

export interface SiteMeta {
  readonly title: string;
  readonly description: string;
}

/**
 * Localized document title and description. The server injects them into the HTML shell and the
 * client mirrors them on locale switches, so both read this single source.
 */
export const SITE_META: Readonly<Record<Locale, SiteMeta>> = {
  en: {
    title: "Facundo Farneda | Developer portfolio",
    description: "Portfolio of Facundo Farneda: projects, skills and experience.",
  },
  es: {
    title: "Facundo Farneda | Portafolio de desarrollo",
    description: "Portafolio de Facundo Farneda: proyectos, habilidades y experiencia.",
  },
};
