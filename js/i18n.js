/**
 * Tiny i18n layer. No dependencies.
 */

const TRANSLATIONS = {
  zh: {
    documentTitle: "SkyLite · 轻天气",
    skipToContent: "跳到主要内容",
    tagline: "轻量开源天气",
    install: "安装",
    useMyLocation: "使用我的位置",
    searchPlaceholder: "搜索城市，例如：南宁",
    searchLabel: "搜索城市",
    searchResultsLabel: "搜索结果",
    savedCities: "已保存的城市",
    hourly: "逐小时预报",
    daily: "7 天预报",
    details: "详细信息",
    emptyTitle: "还没有添加城市",
    emptyBody: "搜索一个城市，或使用你的当前位置。",
    errorTitle: "获取天气失败",
    retry: "重试",
    dataBy: "天气数据来自",
    license: "MIT 许可证",
    openSource: "开源项目",
    footerNote: "所有天气数据仅供参考，不构成任何决策依据。",
    now: "现在",
    today: "今天",
    tomorrow: "明天",
    loading: "正在获取天气…",
    liveWeather: "{city}，{condition}，{temp} 度",
    offlineBadge: "离线",
    feelsLike: "体感 {temp}",
    highLow: "最高 {max}° / 最低 {min}°",
    updated: "更新于 {time}",
    humidity: "湿度",
    wind: "风",
    uvIndex: "紫外线",
    pressure: "气压",
    cloudCover: "云量",
    precipitation: "降水",
    sunrise: "日出",
    sunset: "日落",
    errorBody: "请检查网络连接后重试。",
    errorRateLimit: "请求过于频繁，请稍后再试。",
    offlineTitle: "当前处于离线状态",
    offlineBody: "显示的是缓存数据，可能不是最新。",
    offlineToast: "网络已断开，正在使用缓存数据。",
    noResults: "没有找到匹配的城市",
    searchError: "搜索失败，请稍后再试",
    geoDenied: "定位权限被拒绝，请在浏览器设置中允许定位。",
    geoUnavailable: "无法获取当前位置，请检查定位服务。",
    geoTimeout: "定位超时，请重试。",
    geoNotSupported: "当前浏览器不支持定位。",
    currentLocation: "当前位置",
    installSuccess: "应用已安装",
    themeLight: "切换到浅色模式",
    themeDark: "切换到深色模式",
    toggleLanguage: "Switch to English",
    uvLow: "低",
    uvModerate: "中等",
    uvHigh: "高",
    uvVeryHigh: "很高",
    uvExtreme: "极高",
    removeCity: "删除 {name}",
    located: "已更新为当前位置",
  },
  en: {
    documentTitle: "SkyLite · Weather",
    skipToContent: "Skip to main content",
    tagline: "Lightweight open-source weather",
    install: "Install",
    useMyLocation: "Use my location",
    searchPlaceholder: "Search a city, e.g. Nanning",
    searchLabel: "Search city",
    searchResultsLabel: "Search results",
    savedCities: "Saved cities",
    hourly: "Hourly forecast",
    daily: "7-day forecast",
    details: "Details",
    emptyTitle: "No cities yet",
    emptyBody: "Search for a city, or use your current location.",
    errorTitle: "Could not load weather",
    retry: "Retry",
    dataBy: "Weather data by",
    license: "MIT License",
    openSource: "Open source",
    footerNote: "Weather data is for reference only and not a basis for decisions.",
    now: "Now",
    today: "Today",
    tomorrow: "Tomorrow",
    loading: "Loading weather…",
    liveWeather: "{city}, {condition}, {temp} degrees",
    offlineBadge: "Offline",
    feelsLike: "Feels like {temp}",
    highLow: "H {max}° / L {min}°",
    updated: "Updated {time}",
    humidity: "Humidity",
    wind: "Wind",
    uvIndex: "UV index",
    pressure: "Pressure",
    cloudCover: "Cloud cover",
    precipitation: "Precipitation",
    sunrise: "Sunrise",
    sunset: "Sunset",
    errorBody: "Check your connection and try again.",
    errorRateLimit: "Too many requests. Please try again later.",
    offlineTitle: "You are offline",
    offlineBody: "Showing cached data, which may be out of date.",
    offlineToast: "Network lost. Showing cached data.",
    noResults: "No matching cities found",
    searchError: "Search failed. Please try again.",
    geoDenied: "Location permission denied. Allow it in your browser settings.",
    geoUnavailable: "Could not determine your location. Check location services.",
    geoTimeout: "Location request timed out. Try again.",
    geoNotSupported: "Geolocation is not supported by this browser.",
    currentLocation: "Current location",
    installSuccess: "App installed",
    themeLight: "Switch to light mode",
    themeDark: "Switch to dark mode",
    toggleLanguage: "切换到中文",
    uvLow: "Low",
    uvModerate: "Moderate",
    uvHigh: "High",
    uvVeryHigh: "Very high",
    uvExtreme: "Extreme",
    removeCity: "Remove {name}",
    located: "Updated to your current location",
  },
};

let currentLang = "zh";

export function setLang(lang) {
  currentLang = lang === "en" ? "en" : "zh";
}

export function getLang() {
  return currentLang;
}

/**
 * Translate a key, interpolating {placeholders}.
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 */
export function t(key, vars) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.zh;
  let text = dict[key] ?? TRANSLATIONS.zh[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

/**
 * Apply translations to static markup.
 * @param {ParentNode} [root]
 */
export function applyTranslations(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
}
