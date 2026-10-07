import type { Locale, Project } from "@portfolio/shared";
import type { Dictionary } from "../../../i18n/index.ts";
import { PixelCard, PixelLink, PixelTagList, VisuallyHidden } from "../../../ui/index.ts";
import { formatProjectDate } from "./format-date.ts";
import "./ProjectCard.css";

export type ProjectCardLabels = Dictionary["sections"]["projects"]["card"];

interface ProjectCardProps {
  project: Project;
  locale: Locale;
  labels: ProjectCardLabels;
}

/** Languages first (largest first), then the topics that do not repeat a language, ignoring case. */
function toChips(languages: string[], topics: string[]): string[] {
  const seen = new Set(languages.map((language) => language.toLowerCase()));
  const extraTopics = topics.filter((topic) => {
    const key = topic.toLowerCase();
    return !seen.has(key) && seen.add(key);
  });
  return [...languages, ...extraTopics];
}

/** One repository: name, description, languages and topics, stars, last update and links. */
export function ProjectCard({ project, locale, labels }: ProjectCardProps) {
  const { name, description, url, homepageUrl, languages, topics, stars, updatedAt } = project;
  const chips = toChips(languages, topics);
  return (
    <PixelCard className="project">
      <h3>{name}</h3>
      <p className={description ? undefined : "project__empty"}>
        {description ?? labels.noDescription}
      </p>
      {chips.length > 0 && <PixelTagList items={chips} label={labels.topics} />}
      <p className="project__meta">
        <span>
          <VisuallyHidden>{labels.stars}:</VisuallyHidden>
          <span aria-hidden="true">★</span> {stars}
        </span>
        <span>
          {labels.updated}: <time dateTime={updatedAt}>{formatProjectDate(updatedAt, locale)}</time>
        </span>
      </p>
      <div className="project__links">
        <PixelLink
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${labels.repository}: ${name} (${labels.repositoryHint})`}
        >
          {labels.repository}
        </PixelLink>
        {homepageUrl && (
          <PixelLink
            href={homepageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${labels.homepage}: ${name} (${labels.homepageHint})`}
          >
            {labels.homepage}
          </PixelLink>
        )}
      </div>
    </PixelCard>
  );
}
