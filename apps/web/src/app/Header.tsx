import { useI18n } from "../i18n/index.ts";
import { LanguageSwitch } from "./LanguageSwitch.tsx";
import { SiteNav } from "./SiteNav.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";

export function Header() {
  const { t } = useI18n();
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <p className="site-header__brand">{t.brand}</p>
        <SiteNav />
        <div className="site-header__controls">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
