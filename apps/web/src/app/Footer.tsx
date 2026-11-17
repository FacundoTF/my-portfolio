import { useI18n } from "../i18n/index.ts";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <p>
        &copy; {new Date().getFullYear()} {t.brand}. {t.footer.rights}
      </p>
    </footer>
  );
}
