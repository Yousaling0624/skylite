/**
 * Tiny i18n layer. No dependencies.
 */

const TRANSLATIONS = {
  zh: {
    documentTitle: "SkyLite · 轻天气",
    skipToContent: "跳到主要内容",
    tagline: "轻量开源天气",
    quickActions: "快捷操作",
    settingsTitle: "设置",
    settingsButton: "设置",
    displaySettings: "显示",
    theme: "主题",
    themeAuto: "自动",
    themeLightOption: "浅色",
    themeDarkOption: "深色",
    units: "单位",
    language: "语言",
    displayImmediate: "显示设置会立即生效。",
    saveSource: "保存数据源",
    install: "安装",
    useMyLocation: "使用我的位置",
    searchPlaceholder: "搜索城市，例如：南宁",
    searchLabel: "搜索城市",
    searchResultsLabel: "搜索结果",
    savedCities: "已保存的城市",
    addCity: "添加城市",
    hourly: "逐小时预报",
    daily: "7 天预报",
    dailyCount: "{count} 天预报",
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
    toggleLanguage: "切换到英文",
    switchToFahrenheit: "切换到华氏度",
    switchToCelsius: "切换到摄氏度",
    uvLow: "低",
    uvModerate: "中等",
    uvHigh: "高",
    uvVeryHigh: "很高",
    uvExtreme: "极高",
    removeCity: "删除 {name}",
    cityRemoved: "已删除 {name}",
    undo: "撤销",
    updateReady: "新版本已就绪",
    refresh: "刷新",
    located: "已更新为当前位置",
    locatedWithoutName: "已更新为当前位置，区县名称暂时无法获取",
    weatherSource: "天气数据源",
    sourceConfigTitle: "天气数据源",
    sourceConfigIntro:
      "选择一个天气服务。API Key 只保存在此浏览器中，并直接发送给对应服务商。",
    sourceOpenMeteo: "Open-Meteo",
    sourceOpenMeteoNote: "免费、无需 API Key，默认数据源",
    sourceQWeather: "和风天气",
    sourceQWeatherNote: "需要 API Host 与 API Key",
    sourceCaiyun: "彩云天气",
    sourceCaiyunNote: "需要 API Token，通过 JSONP 请求",
    sourceGoogle: "Google 天气",
    sourceGoogleNote: "需要 API Key，并启用结算账户",
    getKey: "获取密钥",
    qweatherHost: "API Host",
    qweatherHostPlaceholder: "例如 abcxyz.qweatherapi.com",
    qweatherHostHelp: "在控制台 → 设置中查看 API Host。",
    qweatherKey: "API Key",
    qweatherKeyPlaceholder: "粘贴和风天气 API Key",
    caiyunToken: "API Token",
    caiyunTokenPlaceholder: "粘贴彩云天气 API Token",
    googleKey: "API Key",
    googleKeyPlaceholder: "粘贴 Google API Key",
    googleKeyHelp:
      "需要在 Google Cloud 中启用 Weather API，并绑定有效的结算账户。",
    sourcePrivacy:
      "密钥只保存在本机浏览器（localStorage），不会上传到 SkyLite 的服务器；天气请求会直接发往对应服务商。",
    save: "保存",
    cancel: "取消",
    close: "关闭",
    sourceRequired: "请填写该数据源所需的密钥。",
    sourceHostRequired: "请填写和风天气 API Host。",
    sourceHostInvalid:
      "API Host 格式不正确，例如 abcxyz.qweatherapi.com。",
    sourceKeyRequired: "请填写 API Key。",
    sourceTokenRequired: "请填写 API Token。",
    sourceSaved: "已切换到 {source}",
    errorConfigTitle: "天气数据源未配置",
    errorConfig:
      "请在设置中填写该数据源的密钥，或切换回 Open-Meteo。",
    errorAuth:
      "密钥无效或权限不足。请检查密钥、API Host 或账户状态。",
    errorGoogleAuth:
      "请检查 Google API Key、是否已启用 Weather API，以及结算账户状态。",
    errorSource: "该数据源暂时没有返回可用的天气数据。",
    openSettings: "配置数据源",
  },
  en: {
    documentTitle: "SkyLite · Weather",
    skipToContent: "Skip to main content",
    tagline: "Lightweight open-source weather",
    quickActions: "Quick actions",
    settingsTitle: "Settings",
    settingsButton: "Settings",
    displaySettings: "Display",
    theme: "Theme",
    themeAuto: "Auto",
    themeLightOption: "Light",
    themeDarkOption: "Dark",
    units: "Units",
    language: "Language",
    displayImmediate: "Display settings apply immediately.",
    saveSource: "Save source",
    install: "Install",
    useMyLocation: "Use my location",
    searchPlaceholder: "Search a city, e.g. Nanning",
    searchLabel: "Search city",
    searchResultsLabel: "Search results",
    savedCities: "Saved cities",
    addCity: "Add city",
    hourly: "Hourly forecast",
    daily: "7-day forecast",
    dailyCount: "{count}-day forecast",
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
    toggleLanguage: "Switch to Chinese",
    switchToFahrenheit: "Switch to Fahrenheit",
    switchToCelsius: "Switch to Celsius",
    uvLow: "Low",
    uvModerate: "Moderate",
    uvHigh: "High",
    uvVeryHigh: "Very high",
    uvExtreme: "Extreme",
    removeCity: "Remove {name}",
    cityRemoved: "Removed {name}",
    undo: "Undo",
    updateReady: "A new version is ready",
    refresh: "Refresh",
    located: "Updated to your current location",
    locatedWithoutName:
      "Updated to your current location, but the district name is unavailable",
    weatherSource: "Weather source",
    sourceConfigTitle: "Weather source",
    sourceConfigIntro:
      "Choose a weather service. API keys stay in this browser and are sent directly to the provider.",
    sourceOpenMeteo: "Open-Meteo",
    sourceOpenMeteoNote: "Free, no API key, default source",
    sourceQWeather: "QWeather",
    sourceQWeatherNote: "Requires API Host and API key",
    sourceCaiyun: "Caiyun Weather",
    sourceCaiyunNote: "Requires an API token and uses JSONP",
    sourceGoogle: "Google Weather",
    sourceGoogleNote: "Requires an API key and billing enabled",
    getKey: "Get a key",
    qweatherHost: "API Host",
    qweatherHostPlaceholder: "e.g. abcxyz.qweatherapi.com",
    qweatherHostHelp: "Find it in the QWeather Console under Settings.",
    qweatherKey: "API Key",
    qweatherKeyPlaceholder: "Paste your QWeather API key",
    caiyunToken: "API Token",
    caiyunTokenPlaceholder: "Paste your Caiyun API token",
    googleKey: "API Key",
    googleKeyPlaceholder: "Paste your Google API key",
    googleKeyHelp:
      "Enable the Weather API in Google Cloud and link an active billing account.",
    sourcePrivacy:
      "Keys are stored only in this browser (localStorage) and are never uploaded to a SkyLite server. Weather requests go directly to the provider.",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    sourceRequired: "Enter the credentials required by this source.",
    sourceHostRequired: "Enter your QWeather API Host.",
    sourceHostInvalid: "Invalid API Host, e.g. abcxyz.qweatherapi.com.",
    sourceKeyRequired: "Enter an API key.",
    sourceTokenRequired: "Enter an API token.",
    sourceSaved: "Switched to {source}",
    errorConfigTitle: "Weather source not configured",
    errorConfig:
      "Add credentials for this source in settings, or switch back to Open-Meteo.",
    errorAuth:
      "The key is invalid or lacks permission. Check the key, API Host, or account status.",
    errorGoogleAuth:
      "Check your Google API key, that the Weather API is enabled, and your billing account status.",
    errorSource: "This source did not return usable weather data.",
    openSettings: "Configure source",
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
