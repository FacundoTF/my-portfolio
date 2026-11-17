import { PixelCard, PixelTagList, Reveal } from "../../../ui/index.ts";
import type { ExperienceEntry } from "../content/types.ts";
import "./QuestLog.css";

interface QuestLogProps {
  entries: readonly ExperienceEntry[];
  label: string;
  /** Text for an entry that has no end date. */
  presentLabel: string;
  techLabel: string;
}

/** Career timeline styled as an RPG quest log, newest entry first. */
export function QuestLog({ entries, label, presentLabel, techLabel }: QuestLogProps) {
  return (
    <ol aria-label={label} className="quest-log">
      {entries.map((entry, index) => (
        <li key={entry.id} className="quest-log__item">
          <Reveal delay={Math.min(index, 3) * 0.1}>
            <PixelCard className="quest">
              <h3>{entry.role}</h3>
              <p className="quest__organisation">{entry.organisation}</p>
              <p className="quest__period">
                <time dateTime={entry.start.iso}>{entry.start.label}</time>
                {" – "}
                {entry.end ? (
                  <time dateTime={entry.end.iso}>{entry.end.label}</time>
                ) : (
                  <span>{presentLabel}</span>
                )}
              </p>
              <p>{entry.summary}</p>
              <ul className="quest__highlights">
                {entry.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              <PixelTagList items={entry.tech} label={techLabel} />
            </PixelCard>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}
