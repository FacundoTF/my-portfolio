// Keep `es.ts` in sync with this file.
import type { SkillsContent } from "./types.ts";

export const en: SkillsContent = {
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
        "REST APIs",
        "Deno",
        "Zod",
      ],
    },
    {
      id: "frontend",
      title: "Frontend",
      skills: ["TypeScript", "Angular", "React", "Vite", "HTML", "CSS"],
    },
    {
      id: "databases",
      title: "Databases",
      skills: ["SQL", "PostgreSQL", "SQL Server", "Supabase"],
    },
    {
      id: "cloud-devops",
      title: "Cloud & DevOps",
      skills: [
        "AWS (EC2, Elastic IP)",
        "Nginx (reverse proxy)",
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
      skills: [
        "JUnit",
        "Mockito",
        "Playwright",
        "React Testing Library",
        "Selenium",
        "Test-driven development (TDD)",
      ],
    },
    {
      id: "architecture",
      title: "Architecture",
      skills: [
        "Clean Architecture",
        "Hexagonal Architecture",
        "Screaming Architecture",
        "MVC",
        "Design patterns",
        "Software design best practices",
      ],
    },
    {
      id: "ai-automation",
      title: "AI & Automation",
      skills: ["n8n", "Claude Code", "Gentle-AI"],
    },
  ],
};
