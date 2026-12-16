import { define } from "./vendor/liquid-glass/element.mjs";

define();

const SHEET_TINT = {
  light: "rgb(255 255 255 / 0.58)",
  dark: "rgb(14 24 40 / 0.60)",
};

function syncGlassTheme() {
  const scheme =
    document.documentElement.dataset.theme === "dark" ? "dark" : "light";

  document.querySelectorAll("liquid-glass").forEach((glass) => {
    if (glass.getAttribute("scheme") !== scheme) {
      glass.setAttribute("scheme", scheme);
    }
    if (
      glass.classList.contains("sheet-glass") &&
      glass.getAttribute("tint") !== SHEET_TINT[scheme]
    ) {
      glass.setAttribute("tint", SHEET_TINT[scheme]);
    }
  });
}

syncGlassTheme();

new MutationObserver(syncGlassTheme).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
});
