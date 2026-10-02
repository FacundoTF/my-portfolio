import type { ReactNode } from "react";
import "./Section.css";

interface SectionProps {
  id: string;
  heading: string;
  /** The hero owns the page `h1`; every other section uses `h2`. */
  headingLevel?: "h1" | "h2";
  children?: ReactNode;
}

export function Section({ id, heading, headingLevel: Heading = "h2", children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="section">
      <Heading id={`${id}-heading`}>{heading}</Heading>
      {children}
    </section>
  );
}
