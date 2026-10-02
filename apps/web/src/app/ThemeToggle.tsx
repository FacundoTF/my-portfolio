import { useI18n } from "../i18n/index.ts";
import { useTheme } from "../theme/index.ts";
import { PixelButton } from "../ui/index.ts";

export function ThemeToggle() {
  const { t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  return (
    <PixelButton aria-pressed={theme === "dark"} onClick={toggleTheme}>
      {t.theme.toggle}
    </PixelButton>
  );
}
