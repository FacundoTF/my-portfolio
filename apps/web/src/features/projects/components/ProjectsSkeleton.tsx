import { PixelCard, VisuallyHidden } from "../../../ui/index.ts";
import "./ProjectList.css";
import "./ProjectsSkeleton.css";

const PLACEHOLDER_COUNT = 3;

/** Pixel placeholder cards shown while projects load; static under reduced motion. */
export function ProjectsSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true">
      <p role="status">
        <VisuallyHidden>{label}</VisuallyHidden>
      </p>
      <div aria-hidden="true" className="project-list">
        {Array.from(
          { length: PLACEHOLDER_COUNT },
          (_, index) => (
            <PixelCard key={index} className="skeleton">
              <span className="skeleton__bar skeleton__bar--title" />
              <span className="skeleton__bar" />
              <span className="skeleton__bar skeleton__bar--short" />
            </PixelCard>
          ),
        )}
      </div>
    </div>
  );
}
