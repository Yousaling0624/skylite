/**
 * Inline SVG icon set.
 * All strings here are static and safe to inject with innerHTML.
 */

const CLOUD = `
  <circle cx="23" cy="39" r="10.5"/>
  <circle cx="35" cy="34" r="13"/>
  <circle cx="45" cy="41" r="8.5"/>
  <rect x="16" y="39" width="35" height="11" rx="5.5"/>`;

const CLOUD_SHIFTED = `
  <circle cx="23" cy="35" r="10"/>
  <circle cx="35" cy="30" r="12.5"/>
  <circle cx="45" cy="37" r="8"/>
  <rect x="16" y="35" width="35" height="10" rx="5"/>`;

const CLOUD_BACK = `
  <g class="wi-cloud-back" fill="#64748b" opacity=".42">
    <circle cx="22" cy="35" r="9.5"/>
    <circle cx="34" cy="30" r="12"/>
    <circle cx="44" cy="37" r="7.5"/>
    <rect x="15" y="35" width="34" height="9.5" rx="4.75"/>
  </g>`;

const CLOUD_FRONT = `
  <g class="wi-cloud-front" fill="#94a3b8">${CLOUD}</g>`;

const CLOUD_MAIN = `
  <g class="wi-cloud-main" fill="#94a3b8">${CLOUD_SHIFTED}</g>`;

const SUN_RAYS = `
  <path d="M32 4v7M32 53v7M4 32h7M53 32h7M12.2 12.2l5 5M46.8 46.8l5 5M51.8 12.2l-5 5M17.2 46.8l-5 5"/>`;

const SMALL_SUN_RAYS = `
  <path d="M42 8v4M42 32v4M28 22h4M52 22h4M32.1 12.1l2.8 2.8M49.1 29.1l2.8 2.8M51.9 12.1l-2.8 2.8M34.9 29.1l-2.8 2.8"/>`;

const RAIN_DROPS = `
  <g class="wi-precip" fill="none" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round">
    <line class="wi-drop wi-drop-1" x1="21" y1="48" x2="19" y2="56"/>
    <line class="wi-drop wi-drop-2" x1="31" y1="47" x2="29" y2="57"/>
    <line class="wi-drop wi-drop-3" x1="41" y1="48" x2="39" y2="56"/>
    <line class="wi-drop wi-drop-4" x1="50" y1="47" x2="48" y2="57"/>
  </g>`;

const SNOW_FLAKES = `
  <g class="wi-snowflakes" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round">
    <g transform="translate(22 51)">
      <g class="wi-flake wi-flake-1">
        <path d="M0-3.5V3.5M-3 0H3M-2.1-2.1 2.1 2.1M2.1-2.1-2.1 2.1"/>
      </g>
    </g>
    <g transform="translate(37 55)">
      <g class="wi-flake wi-flake-2">
        <path d="M0-3V3M-2.6 0H2.6M-1.8-1.8 1.8 1.8M1.8-1.8-1.8 1.8"/>
      </g>
    </g>
    <g transform="translate(49 48)">
      <g class="wi-flake wi-flake-3">
        <path d="M0-2.8V2.8M-2.4 0H2.4M-1.7-1.7 1.7 1.7M1.7-1.7-1.7 1.7"/>
      </g>
    </g>
  </g>`;

const WEATHER_ICONS = {
  sun: `
    <circle class="wi-sun-glow" cx="32" cy="32" r="23" fill="#fbbf24" opacity=".16"/>
    <g class="wi-rays" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round">${SUN_RAYS}</g>
    <circle class="wi-sun-core" cx="32" cy="32" r="11.5" fill="#fbbf24"/>`,

  moon: `
    <circle class="wi-moon-glow" cx="31" cy="33" r="24" fill="#a5b4fc" opacity=".16"/>
    <g class="wi-moon-core">
      <path d="M42 6a26 26 0 1 0 16 46A28 28 0 0 1 42 6Z" fill="#94a3b8"/>
    </g>
    <circle class="wi-star wi-star-1" cx="46" cy="12" r="1.8" fill="#f8fafc"/>
    <circle class="wi-star wi-star-2" cx="53" cy="22" r="1.25" fill="#f8fafc"/>
    <circle class="wi-star wi-star-3" cx="14" cy="16" r="1.15" fill="#f8fafc"/>`,

  "partly-day": `
    <circle class="wi-sun-glow" cx="42" cy="22" r="15" fill="#fbbf24" opacity=".16"/>
    <g class="wi-rays" stroke="#f59e0b" stroke-width="3" stroke-linecap="round">${SMALL_SUN_RAYS}</g>
    <circle class="wi-sun-core" cx="42" cy="22" r="8.5" fill="#fbbf24"/>
    <g class="wi-cloud-front" fill="#94a3b8">
      <circle cx="23" cy="41" r="10"/>
      <circle cx="35" cy="36" r="12.5"/>
      <circle cx="45" cy="42" r="8"/>
      <rect x="16" y="41" width="35" height="10" rx="5"/>
    </g>`,

  "partly-night": `
    <g class="wi-moon-core">
      <path d="M46 9a12 12 0 1 0 8 21 13.5 13.5 0 0 1-8-21Z" fill="#94a3b8"/>
    </g>
    <circle class="wi-star wi-star-1" cx="49" cy="13" r="1.5" fill="#f8fafc"/>
    <circle class="wi-star wi-star-2" cx="56" cy="23" r="1" fill="#f8fafc"/>
    <g class="wi-cloud-front" fill="#94a3b8">
      <circle cx="23" cy="41" r="10"/>
      <circle cx="35" cy="36" r="12.5"/>
      <circle cx="45" cy="42" r="8"/>
      <rect x="16" y="41" width="35" height="10" rx="5"/>
    </g>`,

  cloud: `
    ${CLOUD_BACK}
    ${CLOUD_FRONT}`,

  fog: `
    ${CLOUD_MAIN}
    <g fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round" opacity=".78">
      <line class="wi-fog-line wi-fog-1" x1="11" y1="49" x2="52" y2="49"/>
      <line class="wi-fog-line wi-fog-2" x1="17" y1="55" x2="47" y2="55"/>
      <line class="wi-fog-line wi-fog-3" x1="24" y1="61" x2="43" y2="61"/>
    </g>`,

  drizzle: `
    ${CLOUD_MAIN}
    <g class="wi-precip" fill="none" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round">
      <line class="wi-drop wi-drop-1" x1="25" y1="51" x2="23" y2="58"/>
      <line class="wi-drop wi-drop-2" x1="36" y1="50" x2="34" y2="57"/>
      <line class="wi-drop wi-drop-3" x1="45" y1="51" x2="43" y2="58"/>
    </g>`,

  rain: `
    ${CLOUD_MAIN}
    ${RAIN_DROPS}`,

  snow: `
    ${CLOUD_MAIN}
    ${SNOW_FLAKES}`,

  sleet: `
    ${CLOUD_MAIN}
    <g class="wi-precip" fill="none" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round">
      <line class="wi-drop wi-drop-1" x1="24" y1="49" x2="21" y2="58"/>
      <line class="wi-drop wi-drop-2" x1="31" y1="48" x2="28" y2="57"/>
    </g>
    <g class="wi-snowflakes" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round">
      <g transform="translate(43 54)">
        <g class="wi-flake wi-flake-2">
          <path d="M0-3.2V3.2M-2.8 0H2.8M-2-2 2 2M2-2-2 2"/>
        </g>
      </g>
    </g>`,

  thunder: `
    ${CLOUD_MAIN}
    <g class="wi-precip" fill="none" stroke="#60a5fa" stroke-width="2.8" stroke-linecap="round">
      <line class="wi-drop wi-drop-1" x1="19" y1="49" x2="17" y2="57"/>
      <line class="wi-drop wi-drop-2" x1="49" y1="49" x2="47" y2="57"/>
      <line class="wi-drop wi-drop-3" x1="56" y1="47" x2="54" y2="55"/>
    </g>
    <path class="wi-bolt" d="M35 43l-8 12h7l-3 9 13-16h-7l4-5z" fill="#facc15"/>`,
};

const UI_ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  locate:
    '<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>',
  sun:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 9 9 0 1 0 20.5 14.5Z"/>',
  install:
    '<path d="M12 3v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  drop: '<path d="M12 2.5S5.5 9.5 5.5 14a6.5 6.5 0 0 0 13 0c0-4.5-6.5-11.5-6.5-11.5Z"/>',
  wind: '<path d="M3 8h10.5a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12h15a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 16h6"/>',
  uv: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  pressure:
    '<path d="M5 17a8 8 0 1 1 14 0"/><path d="M12 13l4-3"/><circle cx="12" cy="13" r="1.5" fill="currentColor" stroke="none"/><path d="M3 21h18"/>',
  cloud:
    '<path d="M7 18a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 18 18H7Z"/>',
  sunrise:
    '<path d="M12 3v5M9.5 5.5 12 3l2.5 2.5"/><path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M2 22h20"/>',
  sunset:
    '<path d="M12 8V3M9.5 5.5 12 8l2.5-2.5"/><path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M2 22h20"/>',
  humidity:
    '<path d="M12 2.5S5.5 9.5 5.5 14a6.5 6.5 0 0 0 13 0c0-4.5-6.5-11.5-6.5-11.5Z"/><path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5"/>',
  refresh:
    '<path d="M20 11a8 8 0 1 0-2.3 6.7"/><path d="M20 4v7h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  alert:
    '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.5v.01"/>',
  offline:
    '<path d="M3 3l18 18"/><path d="M7 18a4 4 0 0 1-.8-7.9A6 6 0 0 1 17 7.5"/><path d="M18.5 10.5A3.5 3.5 0 0 1 18 18h-1"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  thermometer:
    '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
};

/**
 * Build a UI icon SVG.
 * @param {keyof typeof UI_ICONS} name
 * @param {number} size
 */
export function uiIcon(name, size = 20) {
  const body = UI_ICONS[name] || UI_ICONS.alert;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/**
 * Build a weather icon SVG.
 * @param {string} name
 * @param {number} size
 * @param {{animated?: boolean}} [options]
 */
export function weatherIcon(name, size = 64, { animated = false } = {}) {
  const body = WEATHER_ICONS[name] || WEATHER_ICONS.cloud;
  const animationClass = animated ? " wi-animated" : "";
  return `<svg class="wi wi-${name}${animationClass}" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-hidden="true" focusable="false">${body}</svg>`;
}
