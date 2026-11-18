import "./PixelTagList.css";

interface PixelTagListProps {
  items: readonly string[];
  /** Accessible name of the list; omit when a nearby heading already names it. */
  label?: string;
  labelledBy?: string;
  className?: string;
}

/** Semantic list rendered as framed chips. */
export function PixelTagList({ items, label, labelledBy, className }: PixelTagListProps) {
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics with list-style: none.
      role="list"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={className ? `pixel-tags ${className}` : "pixel-tags"}
    >
      {items.map((item) => (
        <li key={item} className="pixel-tag">
          {item}
        </li>
      ))}
    </ul>
  );
}
