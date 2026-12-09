/**
 * WMO weather code mapping and small weather helpers.
 */

import { t } from "./i18n.js";

const WEATHER_CODES = {
  0: { zh: "晴", en: "Clear sky", icon: "sun" },
  1: { zh: "大致晴朗", en: "Mainly clear", icon: "sun" },
  2: { zh: "多云", en: "Partly cloudy", icon: "partly" },
  3: { zh: "阴", en: "Overcast", icon: "cloud" },
  45: { zh: "雾", en: "Fog", icon: "fog" },
  48: { zh: "雾凇", en: "Depositing rime fog", icon: "fog" },
  51: { zh: "小毛毛雨", en: "Light drizzle", icon: "drizzle" },
  53: { zh: "毛毛雨", en: "Moderate drizzle", icon: "drizzle" },
  55: { zh: "浓毛毛雨", en: "Dense drizzle", icon: "drizzle" },
  56: { zh: "冻毛毛雨", en: "Light freezing drizzle", icon: "sleet" },
  57: { zh: "浓冻毛毛雨", en: "Dense freezing drizzle", icon: "sleet" },
  61: { zh: "小雨", en: "Slight rain", icon: "rain" },
  63: { zh: "中雨", en: "Moderate rain", icon: "rain" },
  65: { zh: "大雨", en: "Heavy rain", icon: "rain" },
  66: { zh: "冻雨", en: "Light freezing rain", icon: "sleet" },
  67: { zh: "强冻雨", en: "Heavy freezing rain", icon: "sleet" },
  71: { zh: "小雪", en: "Slight snow", icon: "snow" },
  73: { zh: "中雪", en: "Moderate snow", icon: "snow" },
  75: { zh: "大雪", en: "Heavy snow", icon: "snow" },
  77: { zh: "米雪", en: "Snow grains", icon: "snow" },
  80: { zh: "小阵雨", en: "Slight rain showers", icon: "rain" },
  81: { zh: "阵雨", en: "Moderate rain showers", icon: "rain" },
  82: { zh: "强阵雨", en: "Violent rain showers", icon: "rain" },
  85: { zh: "小阵雪", en: "Slight snow showers", icon: "snow" },
  86: { zh: "强阵雪", en: "Heavy snow showers", icon: "snow" },
  95: { zh: "雷阵雨", en: "Thunderstorm", icon: "thunder" },
  96: { zh: "雷阵雨伴冰雹", en: "Thunderstorm with slight hail", icon: "thunder" },
  99: { zh: "强雷阵雨伴冰雹", en: "Thunderstorm with heavy hail", icon: "thunder" },
};

const SKY_BY_ICON = {
  sun: "clear-day",
  moon: "clear-night",
  "partly-day": "partly-day",
  "partly-night": "partly-night",
  cloud: "cloudy",
  fog: "fog",
  drizzle: "rain",
  rain: "rain",
  snow: "snow",
  sleet: "sleet",
  thunder: "thunder",
};

/**
 * @param {number} code WMO weather code
 * @param {boolean} isDay
 * @param {"zh"|"en"} lang
 */
export function describeWeather(code, isDay, lang = "zh") {
  const entry = WEATHER_CODES[code] || {
    zh: "未知天气",
    en: "Unknown",
    icon: "cloud",
  };

  let icon = entry.icon;
  if (icon === "sun" && !isDay) icon = "moon";
  if (icon === "partly") icon = isDay ? "partly-day" : "partly-night";

  return {
    label: lang === "en" ? entry.en : entry.zh,
    icon,
    sky: SKY_BY_ICON[icon] || "cloudy",
  };
}

const DIRECTIONS_ZH = [
  "北",
  "东北偏北",
  "东北",
  "东北偏东",
  "东",
  "东南偏东",
  "东南",
  "东南偏南",
  "南",
  "西南偏南",
  "西南",
  "西南偏西",
  "西",
  "西北偏西",
  "西北",
  "西北偏北",
];

const DIRECTIONS_EN = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];

/**
 * Convert a meteorological wind direction into a readable compass label.
 * @param {number} degrees Direction the wind comes FROM (0 = north).
 * @param {"zh"|"en"} lang
 */
export function compassDirection(degrees, lang = "zh") {
  if (!Number.isFinite(degrees)) return "--";
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  if (lang === "en") return DIRECTIONS_EN[index];
  return `${DIRECTIONS_ZH[index]}风`;
}

/**
 * Localized UV risk level.
 * @param {number} value
 * @param {"zh"|"en"} lang
 */
export function uvLevel(value, _lang = "zh") {
  if (!Number.isFinite(value)) return "";
  let key = "uvLow";
  if (value >= 11) key = "uvExtreme";
  else if (value >= 8) key = "uvVeryHigh";
  else if (value >= 6) key = "uvHigh";
  else if (value >= 3) key = "uvModerate";
  return t(key);
}
