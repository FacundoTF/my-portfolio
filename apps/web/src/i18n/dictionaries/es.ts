import type { Dictionary } from "./en.ts";

export const es: Dictionary = {
  meta: {
    title: "Facundo Farneda | Portafolio de desarrollo",
    description: "Portafolio de Facundo Farneda: proyectos, habilidades y experiencia.",
  },
  skipLink: "Saltar al contenido",
  brand: "Facundo Farneda",
  nav: {
    label: "Navegación principal",
  },
  sections: {
    hero: {
      nav: "Inicio",
      heading: "Hola, soy Facundo",
      actions: { projects: "Ver mis proyectos", contact: "Contáctame" },
    },
    projects: { nav: "Proyectos", heading: "Proyectos" },
    skills: {
      nav: "Habilidades",
      heading: "Habilidades",
      inventoryLabel: "Inventario de habilidades",
    },
    experience: {
      nav: "Experiencia",
      heading: "Experiencia",
      logLabel: "Registro de misiones profesionales",
      present: "Actualidad",
      techLabel: "Tecnologías",
    },
    contact: { nav: "Contacto", heading: "Contacto" },
    placeholder: "Próximamente.",
  },
  language: {
    label: "Idioma",
    names: { es: "Español", en: "English" },
  },
  theme: {
    toggle: "Modo oscuro",
  },
  footer: {
    rights: "Todos los derechos reservados.",
  },
};
