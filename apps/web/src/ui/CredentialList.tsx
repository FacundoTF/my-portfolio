import { PixelCard } from "./PixelCard.tsx";
import { Reveal } from "./Reveal.tsx";
import "./CredentialList.css";

export interface CredentialDate {
  /** ISO year-month (`YYYY-MM`) for the `<time>` element. */
  iso: string;
  /** Localised text shown to the reader. */
  label: string;
}

export interface Credential {
  /** Stable key shared by every locale. */
  id: string;
  title: string;
  issuer?: string;
  /** Omitted for a single-date credential such as an exam. */
  start?: CredentialDate;
  /** `null` marks studies still in progress (shown with `presentLabel`). */
  end: CredentialDate | null;
  detail?: string;
}

interface CredentialListProps {
  items: readonly Credential[];
  label: string;
  /** Shown instead of the end date for credentials still in progress. */
  presentLabel?: string;
}

/** Cards for degrees and certificates: title, issuer, date or period and an optional detail. */
export function CredentialList({ items, label, presentLabel }: CredentialListProps) {
  return (
    <ul aria-label={label} className="credential-list">
      {items.map((item, index) => (
        <li key={item.id}>
          <Reveal delay={Math.min(index, 3) * 0.1}>
            <PixelCard className="credential">
              <h3>{item.title}</h3>
              {item.issuer && <p className="credential__issuer">{item.issuer}</p>}
              <p className="credential__period">
                {item.start && (
                  <>
                    <time dateTime={item.start.iso}>{item.start.label}</time>
                    {" – "}
                  </>
                )}
                {item.end ? (
                  <time dateTime={item.end.iso}>{item.end.label}</time>
                ) : (
                  <span>{presentLabel}</span>
                )}
              </p>
              {item.detail && <p>{item.detail}</p>}
            </PixelCard>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
