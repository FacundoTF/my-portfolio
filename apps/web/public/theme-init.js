// Runs before first paint to avoid a flash of the wrong theme. External file: the CSP forbids
// inline scripts. Keep the storage key and values in sync with src/theme/theme.ts.
(function () {
  try {
    let theme = localStorage.getItem("theme");
    if (theme !== "light" && theme !== "dark") {
      theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.setAttribute("data-theme", theme);
  } catch (_error) {
    // Storage or matchMedia unavailable: the CSS defaults to the light theme.
  }
})();
