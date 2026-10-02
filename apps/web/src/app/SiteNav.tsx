import { useI18n } from "../i18n/index.ts";
import { SECTION_IDS } from "./sections.ts";

export function SiteNav() {
  const { t } = useI18n();
  return (
    <nav aria-label={t.nav.label} className="site-nav">
      <ul role="list" className="site-nav__list">
        {SECTION_IDS.map((id) => (
          <li key={id}>
            <a href={`#${id}`}>{t.sections[id].nav}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
