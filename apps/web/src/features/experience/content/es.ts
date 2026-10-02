// Provisional content: sample copy to be replaced by the owner. Keep `en.ts` in sync with this file.
import type { ExperienceContent } from "./types.ts";

export const es: ExperienceContent = {
  entries: [
    {
      id: "northwind",
      role: "Desarrollador full-stack",
      organisation: "Northwind Labs",
      start: { iso: "2023-03", label: "mar 2023" },
      end: null,
      summary:
        "Responsable de funcionalidades de la base de datos a la interfaz en un monorepo TypeScript para un SaaS de logística.",
      highlights: [
        "Reduje un tercio el tiempo medio de carga dividiendo bundles y cacheando respuestas de la API.",
        "Incorporé pruebas de contrato entre la API y el cliente React.",
        "Acompañé a dos desarrolladores junior con sesiones semanales de pair programming.",
      ],
      tech: ["TypeScript", "React", "Deno", "PostgreSQL"],
    },
    {
      id: "pixel-forge",
      role: "Desarrollador frontend",
      organisation: "Pixel Forge Studio",
      start: { iso: "2021-02", label: "feb 2021" },
      end: { iso: "2023-02", label: "feb 2023" },
      summary:
        "Construí sitios de marketing interactivos y una biblioteca de componentes compartida para estudios de videojuegos.",
      highlights: [
        "Publiqué un sistema de diseño usado por cinco equipos de producto.",
        "Llevé el puntaje de accesibilidad de Lighthouse por encima de 95 en todos los sitios públicos.",
      ],
      tech: ["React", "CSS", "Vite", "Storybook"],
    },
    {
      id: "freelance",
      role: "Desarrollador web freelance",
      organisation: "Independiente",
      start: { iso: "2019-06", label: "jun 2019" },
      end: { iso: "2021-01", label: "ene 2021" },
      summary: "Entregué sitios web y pequeñas herramientas internas para negocios locales.",
      highlights: [
        "Entregué una docena de proyectos para clientes, desde la primera reunión hasta el despliegue.",
        "Automaticé reportes recurrentes y le ahorré a un cliente unas diez horas semanales.",
      ],
      tech: ["JavaScript", "Node.js", "SQLite"],
    },
  ],
};
