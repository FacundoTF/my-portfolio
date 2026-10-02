/** Source of truth for the dictionary shape: every other locale must match this type. */
export const en = {
  meta: {
    title: "Facundo Farneda | Developer portfolio",
    description: "Portfolio of Facundo Farneda: projects, skills and experience.",
  },
  skipLink: "Skip to content",
  brand: "Facundo Farneda",
  nav: {
    label: "Main navigation",
  },
  sections: {
    hero: {
      nav: "Home",
      heading: "Hi, I'm Facundo",
      actions: { projects: "See my projects", contact: "Get in touch" },
    },
    projects: {
      nav: "Projects",
      heading: "Projects",
      listLabel: "GitHub projects",
      loading: "Loading projects…",
      error: { message: "The projects could not be loaded.", retry: "Try again" },
      empty: {
        message: "No projects are listed here yet. In the meantime, you can browse my GitHub.",
        link: "Visit my GitHub",
        linkHint: "opens GitHub in a new tab",
      },
      card: {
        noDescription: "No description yet.",
        topics: "Language and topics",
        stars: "Stars",
        updated: "Updated",
        repository: "Source code",
        repositoryHint: "opens GitHub in a new tab",
        homepage: "Live site",
        homepageHint: "opens the live site in a new tab",
      },
    },
    skills: { nav: "Skills", heading: "Skills", inventoryLabel: "Skills inventory" },
    experience: {
      nav: "Experience",
      heading: "Experience",
      logLabel: "Career quest log",
      present: "Present",
      techLabel: "Technologies",
    },
    contact: { nav: "Contact", heading: "Contact" },
    placeholder: "Coming soon.",
  },
  language: {
    label: "Language",
    names: { es: "Español", en: "English" },
  },
  theme: {
    toggle: "Dark mode",
  },
  footer: {
    rights: "All rights reserved.",
  },
};

export type Dictionary = typeof en;
