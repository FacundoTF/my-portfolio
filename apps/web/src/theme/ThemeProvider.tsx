import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./ThemeContext.ts";
import { applyTheme, resolveTheme, storeTheme, type Theme } from "./theme.ts";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(resolveTheme);

  useEffect(() => applyTheme(theme), [theme]);

  // Only an explicit toggle is persisted; until then the system preference stays the default.
  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    storeTheme(next);
    setTheme(next);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
