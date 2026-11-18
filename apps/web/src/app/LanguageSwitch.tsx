import { LOCALES } from "@portfolio/shared";
import { useI18n } from "../i18n/index.ts";
import { PixelButton } from "../ui/index.ts";

export function LanguageSwitch() {
  const { locale, t, switchLocale } = useI18n();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of toggle buttons, not a form fieldset.
    <div role="group" aria-label={t.language.label} className="language-switch">
      {LOCALES.map((option) => (
        <PixelButton
          key={option}
          lang={option}
          aria-label={t.language.names[option]}
          aria-current={option === locale ? "true" : undefined}
          onClick={() => switchLocale(option)}
        >
          {option.toUpperCase()}
        </PixelButton>
      ))}
    </div>
  );
}
