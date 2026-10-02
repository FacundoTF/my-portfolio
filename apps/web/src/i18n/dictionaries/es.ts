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
    projects: {
      nav: "Proyectos",
      heading: "Proyectos",
      listLabel: "Proyectos de GitHub",
      loading: "Cargando proyectos…",
      error: { message: "No se pudieron cargar los proyectos.", retry: "Reintentar" },
      empty: {
        message: "Todavía no hay proyectos publicados aquí. Mientras tanto, puedes ver mi GitHub.",
        link: "Visitar mi GitHub",
        linkHint: "se abre GitHub en una pestaña nueva",
      },
      card: {
        noDescription: "Aún sin descripción.",
        topics: "Lenguaje y temas",
        stars: "Estrellas",
        updated: "Actualizado",
        repository: "Código fuente",
        repositoryHint: "se abre GitHub en una pestaña nueva",
        homepage: "Sitio en vivo",
        homepageHint: "se abre el sitio en vivo en una pestaña nueva",
      },
    },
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
