import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { SITE_META } from "../../packages/shared/src/site-meta.ts";

export type Locale = "es" | "en";

/** Copy the tests rely on; it mirrors the web dictionaries on purpose, so a rename breaks a test. */
export const COPY = {
  es: {
    title: SITE_META.es.title,
    headings: {
      hero: "Hola, soy Facundo",
      projects: "Proyectos",
      skills: "Habilidades",
      experience: "Experiencia",
      education: "Educación",
      certifications: "Certificaciones",
      contact: "Contacto",
    },
    nav: { projects: "Proyectos", contact: "Contacto" },
    themeToggle: "Modo oscuro",
    emptyProjects: "Visitar mi GitHub",
    submit: "Enviar mensaje",
    fields: { name: "Nombre", email: "Correo electrónico", message: "Mensaje" },
    success: "¡Gracias! Tu mensaje fue enviado. Te responderé pronto.",
    invalid: "Revisa los campos resaltados.",
    nameTooShort: "Tu nombre debe tener al menos 2 caracteres.",
    emailInvalid: "Ingresa un correo electrónico válido.",
    messageTooShort: "Tu mensaje debe tener al menos 10 caracteres.",
  },
  en: {
    title: SITE_META.en.title,
    headings: {
      hero: "Hi, I'm Facundo",
      projects: "Projects",
      skills: "Skills",
      experience: "Experience",
      education: "Education",
      certifications: "Certifications",
      contact: "Contact",
    },
    nav: { projects: "Projects", contact: "Contact" },
    themeToggle: "Dark mode",
    emptyProjects: "Visit my GitHub",
    submit: "Send message",
    fields: { name: "Name", email: "Email", message: "Message" },
    success: "Thanks! Your message was sent. I will get back to you soon.",
    invalid: "Please check the highlighted fields.",
    nameTooShort: "Your name must have at least 2 characters.",
    emailInvalid: "Enter a valid email address.",
    messageTooShort: "Your message must have at least 10 characters.",
  },
} as const;

export const SECTIONS = [
  "hero",
  "projects",
  "skills",
  "experience",
  "education",
  "certifications",
  "contact",
] as const;

/** Opens a localized page and waits until React has rendered the page heading. */
export async function openSite(page: Page, locale: Locale): Promise<void> {
  await page.goto(`/${locale}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(COPY[locale].headings.hero);
}

/** Product of the opacity of an element and all its ancestors: what the eye actually sees. */
export function effectiveOpacity(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
}

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21aa"];
const BLOCKING_IMPACTS = ["serious", "critical"];

/** Serious and critical axe violations for WCAG A and AA rules, reduced to what a failure needs. */
export async function blockingViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.includes(violation.impact ?? ""))
    .map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      targets: nodes.map((node) => node.target.join(" ")),
    }));
}
