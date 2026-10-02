import { PixelButton, PixelLink } from "../../../ui/index.ts";
import "./ProjectsNotice.css";

interface ProjectsErrorProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

export function ProjectsError({ message, retryLabel, onRetry }: ProjectsErrorProps) {
  return (
    <div className="projects-notice">
      <p role="alert">{message}</p>
      <PixelButton onClick={onRetry}>{retryLabel}</PixelButton>
    </div>
  );
}

interface ProjectsEmptyProps {
  message: string;
  linkLabel: string;
  linkHint: string;
  href: string;
}

/** Shown when no repository carries the portfolio topic: a normal state, not an error. */
export function ProjectsEmpty({ message, linkLabel, linkHint, href }: ProjectsEmptyProps) {
  return (
    <div className="projects-notice">
      <p>{message}</p>
      <PixelLink
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${linkLabel} (${linkHint})`}
        variant="primary"
      >
        {linkLabel}
      </PixelLink>
    </div>
  );
}
