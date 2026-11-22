// Keep `es.ts` in sync with this file.
import type { ExperienceContent } from "./types.ts";

export const en: ExperienceContent = {
  entries: [
    {
      id: "no-country-simulation",
      role: "Backend Developer / Technical Lead (Job Simulation)",
      organisation: "No Country",
      start: { iso: "2026-10", label: "Oct 2026" },
      end: { iso: "2026-11", label: "Nov 2026" },
      summary:
        "Led a team of 4 professionals to deliver an optimized replica of No Country's home page and project upload feature, after our UX research showed the original flow was overwhelming.",
      highlights: [
        "Coordinated software development for a team of 4 professionals on a project focused on the user experience (UX) of the No Country platform.",
        "Proposed and implemented Clean Architecture so the project could be maintained and scaled sustainably.",
        "Deployed a REST API built with Node.js and Express on an AWS EC2 instance with an Elastic IP, using Nginx as a reverse proxy, and connected it to a managed PostgreSQL database on Supabase.",
        "Configured a DuckDNS subdomain pointing to the instance's Elastic IP and enabled HTTPS with Let's Encrypt SSL/TLS certificates (Certbot) to expose the API securely through a domain name.",
      ],
      tech: ["Node.js", "Express", "AWS EC2", "Nginx", "PostgreSQL", "Supabase", "Let's Encrypt"],
    },
    {
      id: "eiv-internship",
      role: "Full Stack Developer (Internship)",
      organisation: "EIV Software SRL",
      start: { iso: "2025-08", label: "Aug 2025" },
      end: { iso: "2025-10", label: "Oct 2025" },
      summary:
        "Delivered an effective and secure communication channel between clients and the technical support team.",
      highlights: [
        "Contributed to the implementation of a customer self-service portal for submitting tickets to the technical support team.",
        "Integrated frontend interfaces with REST endpoints for the secure handling of authentication data and forms.",
        "Used Git for version control, following best practices in code structure and software design.",
      ],
      tech: ["TypeScript", "React", "Angular", "Java", "Spring Boot", "SQL Server", "Git"],
    },
  ],
};
