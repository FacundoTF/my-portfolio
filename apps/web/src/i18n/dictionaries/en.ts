/** Source of truth for the dictionary shape: every other locale must match this type. */
export const en = {
  skipLink: "Skip to content",
  brand: "Facundo Tomás Farneda",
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
        topics: "Languages and topics",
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
    education: {
      nav: "Education",
      heading: "Education",
      listLabel: "Degrees and studies",
      present: "Present",
    },
    certifications: {
      nav: "Certifications",
      heading: "Certifications",
      listLabel: "Certificates and exams",
    },
    contact: {
      nav: "Contact",
      heading: "Contact",
      intro: "Have a project in mind or just want to say hi? Send me a message.",
      requiredNote: "All fields are required.",
      fields: {
        name: "Name",
        email: "Email",
        message: "Message",
        characters: "characters",
      },
      submit: "Send message",
      submitting: "Sending…",
      success: "Thanks! Your message was sent. I will get back to you soon.",
      sendAnother: "Send another message",
      fieldsInvalid: "Please check the highlighted fields.",
      rateLimited: "You have sent too many messages. Please try again in {minutes} minutes.",
      rateLimitedOne: "You have sent too many messages. Please try again in 1 minute.",
      rateLimitedLater: "You have sent too many messages. Please try again later.",
      generic: "Your message could not be sent. Please try again in a moment.",
      errors: {
        name_invalid: "Enter your name.",
        name_too_short: "Your name must have at least 2 characters.",
        name_too_long: "Your name must have at most 100 characters.",
        email_invalid: "Enter a valid email address.",
        email_too_long: "Your email must have at most 254 characters.",
        message_invalid: "Write a message.",
        message_too_short: "Your message must have at least 10 characters.",
        message_too_long: "Your message must have at most 5000 characters.",
        field_invalid: "This field is not valid.",
      },
    },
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
