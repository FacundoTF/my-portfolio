import type { Locale } from "@portfolio/shared";
import { createContext, useContext } from "react";
import type { Dictionary } from "./dictionaries/index.ts";

export interface I18n {
  locale: Locale;
  t: Dictionary;
  switchLocale: (locale: Locale) => void;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
