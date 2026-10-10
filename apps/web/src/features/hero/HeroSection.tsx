import { useI18n } from "../../i18n/index.ts";
import { Reveal, Section } from "../../ui/index.ts";
import { AvatarSwap, HeroIntro } from "./components/index.ts";
import { heroContent } from "./content/index.ts";
import "./HeroSection.css";

// The real-life photo greets visitors first, then it alternates with the original avatar.
const AVATARS = ["/avatar-irl.jpg", "/avatar.jpg"] as const;

export function HeroSection() {
  const { locale, t } = useI18n();
  const { name, role, pitch } = heroContent[locale];
  const { heading, actions } = t.sections.hero;
  return (
    <Section id="hero" heading={heading} headingLevel="h1">
      <div className="hero-layout">
        <HeroIntro
          name={name}
          role={role}
          pitch={pitch}
          actions={[
            { label: actions.projects, href: "#projects", variant: "primary" },
            { label: actions.contact, href: "#contact" },
          ]}
        />
        <Reveal className="hero-layout__avatar">
          <AvatarSwap sources={AVATARS} alt="Facundo Tomás Farneda" size={220} />
        </Reveal>
      </div>
    </Section>
  );
}
