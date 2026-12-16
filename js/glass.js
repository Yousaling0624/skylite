import { define } from "./vendor/liquid-glass/element.mjs";

define();

const SHEET_TINT = {
  light: "rgb(255 255 255 / 0.58)",
  dark: "rgb(14 24 40 / 0.60)",
};

const SETTINGS_TINT = {
  light: "rgb(255 255 255 / 0.82)",
  dark: "rgb(16 24 38 / 0.86)",
};

const DOCK_TINT = {
  light: "rgb(255 255 255 / 0.64)",
  dark: "rgb(18 27 43 / 0.58)",
};

function glassTint(glass, scheme) {
  if (glass.classList.contains("settings-glass")) {
    return SETTINGS_TINT[scheme];
  }
  if (glass.classList.contains("dock-glass")) {
    return DOCK_TINT[scheme];
  }
  if (glass.classList.contains("sheet-glass")) {
    return SHEET_TINT[scheme];
  }
  return null;
}

function syncGlassTheme() {
  const scheme =
    document.documentElement.dataset.theme === "dark" ? "dark" : "light";

  document.querySelectorAll("liquid-glass").forEach((glass) => {
    if (glass.getAttribute("scheme") !== scheme) {
      glass.setAttribute("scheme", scheme);
    }
    const tint = glassTint(glass, scheme);
    if (tint && glass.getAttribute("tint") !== tint) {
      glass.setAttribute("tint", tint);
    }
  });
}

syncGlassTheme();

new MutationObserver(syncGlassTheme).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
});
