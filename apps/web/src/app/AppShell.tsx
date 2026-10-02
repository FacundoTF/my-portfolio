import { useI18n } from "../i18n/index.ts";
import { Section } from "../ui/index.ts";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import { SECTION_IDS } from "./sections.ts";
import "./app.css";

export function AppShell() {
  const { t } = useI18n();
  return (
    <>
      <a href="#main" className="skip-link">{t.skipLink}</a>
      <Header />
      <main id="main" className="site-main">
        {SECTION_IDS.map((id) => (
          <Section
            key={id}
            id={id}
            heading={t.sections[id].heading}
            headingLevel={id === "hero" ? "h1" : "h2"}
          >
            <p>{t.sections.placeholder}</p>
          </Section>
        ))}
      </main>
      <Footer />
    </>
  );
}
