import { useI18n } from "../../i18n/index.ts";
import { Section } from "../../ui/index.ts";
import { ProjectList, ProjectsEmpty, ProjectsError, ProjectsSkeleton } from "./components/index.ts";
import { GITHUB_PROFILE_URL } from "./github.ts";
import { useProjects } from "./useProjects.ts";

export function ProjectsSection() {
  const { locale, t } = useI18n();
  const copy = t.sections.projects;
  const { status, projects, retry } = useProjects(locale);

  return (
    <Section id="projects" heading={copy.heading}>
      {status === "loading" && <ProjectsSkeleton label={copy.loading} />}
      {status === "error" && (
        <ProjectsError message={copy.error.message} retryLabel={copy.error.retry} onRetry={retry} />
      )}
      {status === "success" && projects.length === 0 && (
        <ProjectsEmpty
          message={copy.empty.message}
          linkLabel={copy.empty.link}
          linkHint={copy.empty.linkHint}
          href={GITHUB_PROFILE_URL}
        />
      )}
      {status === "success" && projects.length > 0 && (
        <ProjectList
          projects={projects}
          locale={locale}
          label={copy.listLabel}
          cardLabels={copy.card}
        />
      )}
    </Section>
  );
}
