import { PixelLink, Reveal } from "../../../ui/index.ts";
import "./HeroIntro.css";

export interface HeroAction {
  label: string;
  href: string;
  variant?: "primary" | "secondary";
}

interface HeroIntroProps {
  name: string;
  role: string;
  pitch: string;
  actions: readonly HeroAction[];
}

export function HeroIntro({ name, role, pitch, actions }: HeroIntroProps) {
  return (
    <Reveal className="hero-intro">
      <p className="hero-intro__name">{name}</p>
      <p className="hero-intro__role">
        {role}
        <span className="hero-intro__cursor" aria-hidden="true" />
      </p>
      <p className="hero-intro__pitch">{pitch}</p>
      <div className="hero-intro__actions">
        {actions.map(({ label, href, variant }) => (
          <PixelLink key={href} href={href} variant={variant}>
            {label}
          </PixelLink>
        ))}
      </div>
    </Reveal>
  );
}
