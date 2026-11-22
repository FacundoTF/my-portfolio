// Keep `en.ts` in sync with this file.
import type { SkillsContent } from "./types.ts";

export const es: SkillsContent = {
  groups: [
    {
      id: "backend",
      title: "Backend",
      skills: [
        "Java",
        "Spring Boot",
        "Spring Data JPA",
        "Spring Security",
        "Node.js",
        "Express",
        "C# .NET",
        "Python",
        "APIs REST",
      ],
    },
    {
      id: "frontend",
      title: "Frontend",
      skills: ["TypeScript", "Angular", "React", "HTML", "CSS"],
    },
    {
      id: "databases",
      title: "Bases de datos",
      skills: ["SQL", "PostgreSQL", "SQL Server", "Supabase"],
    },
    {
      id: "cloud-devops",
      title: "Cloud y DevOps",
      skills: [
        "AWS (EC2, Elastic IP)",
        "Nginx (proxy inverso)",
        "Docker",
        "Git",
        "GitHub Actions",
        "Linux",
        "DNS (DuckDNS)",
      ],
    },
    {
      id: "testing",
      title: "Testing",
      skills: ["JUnit", "Mockito", "Playwright", "React Testing Library"],
    },
    {
      id: "architecture",
      title: "Arquitectura",
      skills: [
        "Clean Architecture",
        "Arquitectura hexagonal",
        "Screaming Architecture",
        "MVC",
        "Buenas prácticas de diseño de sistemas",
      ],
    },
    {
      id: "ai-automation",
      title: "IA y automatización",
      skills: ["n8n", "Claude Code"],
    },
  ],
};
