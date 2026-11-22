// Keep `en.ts` in sync with this file.
import type { ExperienceContent } from "./types.ts";

export const es: ExperienceContent = {
  entries: [
    {
      id: "no-country-simulation",
      role: "Desarrollador Backend / Líder Técnico (simulación laboral)",
      organisation: "No Country",
      start: { iso: "2026-10", label: "Octubre 2026" },
      end: { iso: "2026-11", label: "Noviembre 2026" },
      summary:
        "Lideré a un equipo de 4 profesionales para entregar una réplica optimizada de la página principal y la subida de proyectos de No Country, tras detectar en la investigación de UX que el flujo original era abrumador.",
      highlights: [
        "Coordiné el desarrollo de software de un equipo de 4 profesionales en un proyecto sobre la experiencia de usuario (UX) de la plataforma No Country.",
        "Propuse e implementamos Clean Architecture para que el proyecto pudiera mantenerse y escalar de forma sostenible.",
        "Desplegué una API REST con Node.js y Express en una instancia AWS EC2 con Elastic IP, usando Nginx como proxy inverso, y la conecté a una base de datos PostgreSQL gestionada en Supabase.",
        "Configuré un subdominio con DuckDNS apuntando a la Elastic IP de la instancia y habilité HTTPS con certificados SSL/TLS de Let's Encrypt (Certbot), para exponer la API de forma segura mediante un nombre de dominio.",
      ],
      tech: ["Node.js", "Express", "AWS EC2", "Nginx", "PostgreSQL", "Supabase", "Let's Encrypt"],
    },
    {
      id: "eiv-internship",
      role: "Desarrollador Full Stack (Pasantía)",
      organisation: "EIV Software SRL",
      start: { iso: "2025-08", label: "Agosto 2025" },
      end: { iso: "2025-10", label: "Octubre 2025" },
      summary:
        "Entregué un medio de comunicación eficaz y seguro entre clientes y el área de soporte técnico.",
      highlights: [
        "Participé en la implementación de un portal de autogestión para clientes que permite enviar tickets al área de soporte técnico.",
        "Integré interfaces frontend con endpoints REST para el envío seguro de datos de autenticación y formularios.",
        "Trabajé con control de versiones en Git, aplicando buenas prácticas de estructuración de código y diseño de sistemas.",
      ],
      tech: ["TypeScript", "React", "Angular", "Java", "Spring Boot", "SQL Server", "Git"],
    },
  ],
};
