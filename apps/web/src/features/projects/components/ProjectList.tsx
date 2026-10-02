import type { Locale, Project } from "@portfolio/shared";
import { Reveal } from "../../../ui/index.ts";
import { ProjectCard, type ProjectCardLabels } from "./ProjectCard.tsx";
import "./ProjectList.css";

interface ProjectListProps {
  projects: readonly Project[];
  locale: Locale;
  label: string;
  cardLabels: ProjectCardLabels;
}

export function ProjectList({ projects, locale, label, cardLabels }: ProjectListProps) {
  return (
    <ul aria-label={label} className="project-list">
      {projects.map((project, index) => (
        <li key={project.url}>
          <Reveal delay={Math.min(index, 3) * 0.1}>
            <ProjectCard project={project} locale={locale} labels={cardLabels} />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
