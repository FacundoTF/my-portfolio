import type { Dictionary } from "./en.ts";

export const es: Dictionary = {
  skipLink: "Saltar al contenido",
  brand: "Facundo Tomás Farneda",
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
        topics: "Lenguajes y temas",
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
    education: {
      nav: "Educación",
      heading: "Educación",
      listLabel: "Títulos y estudios",
      present: "Actualidad",
    },
    certifications: {
      nav: "Certificaciones",
      heading: "Certificaciones",
      listLabel: "Certificados y exámenes",
    },
    contact: {
      nav: "Contacto",
      heading: "Contacto",
      intro: "¿Tienes un proyecto en mente o solo quieres saludar? Envíame un mensaje.",
      requiredNote: "Todos los campos son obligatorios.",
      fields: {
        name: "Nombre",
        email: "Correo electrónico",
        message: "Mensaje",
        characters: "caracteres",
      },
      submit: "Enviar mensaje",
      submitting: "Enviando…",
      success: "¡Gracias! Tu mensaje fue enviado. Te responderé pronto.",
      sendAnother: "Enviar otro mensaje",
      fieldsInvalid: "Revisa los campos resaltados.",
      rateLimited: "Has enviado demasiados mensajes. Inténtalo de nuevo en {minutes} minutos.",
      rateLimitedOne: "Has enviado demasiados mensajes. Inténtalo de nuevo en 1 minuto.",
      rateLimitedLater: "Has enviado demasiados mensajes. Inténtalo de nuevo más tarde.",
      generic: "No se pudo enviar tu mensaje. Inténtalo de nuevo en unos instantes.",
      errors: {
        name_invalid: "Ingresa tu nombre.",
        name_too_short: "Tu nombre debe tener al menos 2 caracteres.",
        name_too_long: "Tu nombre debe tener como máximo 100 caracteres.",
        email_invalid: "Ingresa un correo electrónico válido.",
        email_too_long: "Tu correo debe tener como máximo 254 caracteres.",
        message_invalid: "Escribe un mensaje.",
        message_too_short: "Tu mensaje debe tener al menos 10 caracteres.",
        message_too_long: "Tu mensaje debe tener como máximo 5000 caracteres.",
        field_invalid: "Este campo no es válido.",
      },
    },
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
