import { CertificationsSection } from "../features/certifications/CertificationsSection.tsx";
import { ContactSection } from "../features/contact/ContactSection.tsx";
import { EducationSection } from "../features/education/EducationSection.tsx";
import { ExperienceSection } from "../features/experience/ExperienceSection.tsx";
import { HeroSection } from "../features/hero/HeroSection.tsx";
import { ProjectsSection } from "../features/projects/ProjectsSection.tsx";
import { SkillsSection } from "../features/skills/SkillsSection.tsx";
import { useI18n } from "../i18n/index.ts";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import "./app.css";

export function AppShell() {
  const { t } = useI18n();
  return (
    <>
      <a href="#main" className="skip-link">
        {t.skipLink}
      </a>
      <Header />
      <main id="main" className="site-main">
        <HeroSection />
        <ProjectsSection />
        <SkillsSection />
        <ExperienceSection />
        <EducationSection />
        <CertificationsSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
