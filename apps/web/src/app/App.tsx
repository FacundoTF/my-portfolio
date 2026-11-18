import { Analytics } from "@vercel/analytics/react";
import { I18nProvider } from "../i18n/index.ts";
import { ThemeProvider } from "../theme/index.ts";
import { AppShell } from "./AppShell.tsx";

export function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AppShell />
        <Analytics />
      </ThemeProvider>
    </I18nProvider>
  );
}
