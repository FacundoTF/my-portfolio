import { ExperienceSection } from "../features/experience/ExperienceSection.tsx";
import { HeroSection } from "../features/hero/HeroSection.tsx";
import { ProjectsSection } from "../features/projects/ProjectsSection.tsx";
import { SkillsSection } from "../features/skills/SkillsSection.tsx";
import { useI18n } from "../i18n/index.ts";
import { Section } from "../ui/index.ts";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import "./app.css";

/** Stands in for a section whose feature has not been built yet. */
function PlaceholderSection({ id }: { id: "contact" }) {
  const { t } = useI18n();
  return (
    <Section id={id} heading={t.sections[id].heading}>
      <p>{t.sections.placeholder}</p>
    </Section>
  );
}

export function AppShell() {
  const { t } = useI18n();
  return (
    <>
      <a href="#main" className="skip-link">{t.skipLink}</a>
      <Header />
      <main id="main" className="site-main">
        <HeroSection />
        <ProjectsSection />
        <SkillsSection />
        <ExperienceSection />
        <PlaceholderSection id="contact" />
      </main>
      <Footer />
    </>
  );
}
