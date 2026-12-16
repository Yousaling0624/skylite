/**
 * SkyLite application entry point.
 */

import {
  searchCities,
  reverseGeocode,
  getPosition,
} from "./api.js";
import {
  fetchWeather,
  sourceName,
  sourceAttribution,
  normalizeQWeatherHost,
  isValidQWeatherHost,
} from "./sources.js";
import { t, setLang, applyTranslations } from "./i18n.js";
import { describeWeather, compassDirection, uvLevel } from "./weather.js";
import { uiIcon, weatherIcon } from "./icons.js";
import { placeLabel } from "./place.js";
import { store } from "./store.js";

const REFRESH_MS = 10 * 60 * 1000;
const SEARCH_DEBOUNCE_MS = 320;
const TAP_FEEDBACK_MS = 440;

const DEFAULT_CITIES = {
  zh: {
    id: "g:1816670",
    name: "北京",
    admin1: "北京市",
    country: "中国",
    latitude: 39.9042,
    longitude: 116.4074,
  },
  en: {
    id: "g:5128581",
    name: "New York",
    admin1: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
  },
};

const state = {
  cities: [],
  activeId: null,
  prefs: {
    lang: "zh",
    theme: "auto",
    unit: "c",
    autoLocated: false,
  },
  data: null,
  dataCityId: null,
  dataSource: null,
  source: store.getSourceConfig(),
  lastError: null,
  lastFetchAt: 0,
  loading: false,
  forecastAbort: null,
  searchAbort: null,
  searchTimer: 0,
  searchItems: [],
  searchIndex: -1,
  geoBusy: false,
  installPrompt: null,
  toastTimer: 0,
  refreshTimer: 0,
  enterTimer: 0,
  switchTimer: 0,
  edgeTimer: 0,
};

const dom = {};
const colorSchemeMedia = window.matchMedia("(prefers-color-scheme: dark)");
const tapFeedbackTimers = new WeakMap();
const activeTapPresses = new Map();
let statusColorCanvas = null;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function $(selector) {
  return document.querySelector(selector);
}

function cacheDom() {
  Object.assign(dom, {
    cityBar: $(".city-bar"),
    cityTabs: $("#cityTabs"),
    searchWrap: $(".search-wrap"),
    searchForm: $("#searchForm"),
    searchInput: $("#searchInput"),
    searchResults: $("#searchResults"),
    searchSpinner: $("#searchSpinner"),
    searchIcon: $("#searchIcon"),
    searchBtn: $("#searchBtn"),
    searchBtnIcon: $("#searchBtnIcon"),
    searchDialog: $("#searchDialog"),
    searchCloseBtn: $("#searchCloseBtn"),
    searchCloseIcon: $("#searchCloseIcon"),
    cityDialog: $("#cityDialog"),
    cityCloseBtn: $("#cityCloseBtn"),
    cityCloseIcon: $("#cityCloseIcon"),
    citySwitchBtn: $("#citySwitchBtn"),
    citySwitchChevron: $("#citySwitchChevron"),
    cityPages: $("#cityPages"),
    addCityBtn: $("#addCityBtn"),
    locateBtn: $("#locateBtn"),
    locateIcon: $("#locateIcon"),
    settingsBtn: $("#settingsBtn"),
    settingsIcon: $("#settingsIcon"),
    settingsDialog: $("#settingsDialog"),
    sourceForm: $("#sourceForm"),
    sourceHeading: $("#sourceHeading"),
    settingsCloseBtn: $("#settingsCloseBtn"),
    settingsCloseIcon: $("#settingsCloseIcon"),
    settingsCancelBtn: $("#settingsCancelBtn"),
    qweatherFields: $("#qweatherFields"),
    qweatherHost: $("#qweatherHost"),
    qweatherKey: $("#qweatherKey"),
    caiyunFields: $("#caiyunFields"),
    caiyunToken: $("#caiyunToken"),
    googleFields: $("#googleFields"),
    googleKey: $("#googleKey"),
    sourceError: $("#sourceError"),
    sourceLink: $("#sourceLink"),
    sourceNote: $("#sourceNote"),
    errorSettingsBtn: $("#errorSettingsBtn"),
    themeRadios: document.querySelectorAll('input[name="theme"]'),
    unitRadios: document.querySelectorAll('input[name="unit"]'),
    langRadios: document.querySelectorAll('input[name="lang"]'),
    installBtn: $("#installBtn"),
    installIcon: $("#installIcon"),
    weather: $("#weather"),
    skeleton: $("#skeleton"),
    liveStatus: $("#liveStatus"),
    emptyState: $("#emptyState"),
    errorState: $("#errorState"),
    errorTitle: $("#errorTitle"),
    errorBody: $("#errorBody"),
    retryBtn: $("#retryBtn"),
    emptyLocateBtn: $("#emptyLocateBtn"),
    emptyIcon: $("#emptyIcon"),
    errorIcon: $("#errorIcon"),
    toast: $("#toast"),
    toastContent: $("#toastContent"),
    cityName: $("#cityName"),
    citySub: $("#citySub"),
    localTime: $("#localTime"),
    currentIcon: $("#currentIcon"),
    currentTemp: $("#currentTemp"),
    currentUnit: $("#currentUnit"),
    condition: $("#condition"),
    feelsLike: $("#feelsLike"),
    highLow: $("#highLow"),
    updatedAt: $("#updatedAt"),
    refreshBtn: $("#refreshBtn"),
    refreshIcon: $("#refreshIcon"),
    hourly: $("#hourly"),
    daily: $("#daily"),
    dailyTitle: $("#dailyTitle"),
    details: $("#details"),
    themeColorMeta: $("#themeColorMeta"),
    statusScrim: $(".status-scrim"),
  });
}

function setStaticIcons() {
  dom.searchIcon.innerHTML = uiIcon("search", 20);
  dom.searchBtnIcon.innerHTML = uiIcon("search", 20);
  dom.searchCloseIcon.innerHTML = uiIcon("close", 18);
  dom.cityCloseIcon.innerHTML = uiIcon("close", 18);
  dom.citySwitchChevron.innerHTML = uiIcon("chevron", 16);
  dom.locateIcon.innerHTML = uiIcon("locate", 20);
  dom.settingsIcon.innerHTML = uiIcon("settings", 20);
  dom.settingsCloseIcon.innerHTML = uiIcon("close", 18);
  dom.installIcon.innerHTML = uiIcon("install", 18);
  dom.refreshIcon.innerHTML = uiIcon("refresh", 15);
  dom.emptyIcon.innerHTML = weatherIcon("partly-day", 64, { animated: true });
  dom.errorIcon.innerHTML = uiIcon("alert", 64);
}

function detectLang() {
  const languages = navigator.languages || [navigator.language || "zh"];
  const primary = languages[0] || "zh";
  return /^zh\b/i.test(primary) ? "zh" : "en";
}

function activeCity() {
  return state.cities.find((city) => city.id === state.activeId) || null;
}

function rerenderCurrent() {
  if (
    state.data &&
    state.dataCityId === state.activeId &&
    state.dataSource === state.source.id
  ) {
    const city = activeCity();
    if (city) renderWeather(city, state.data);
  }
}

function persistPrefs() {
  store.savePrefs(state.prefs);
}

function hideToast() {
  dom.toast.querySelectorAll(".toast-action").forEach((action) => {
    action.tabIndex = -1;
  });
  dom.toast.classList.remove("is-visible");
}

function toast(message, type = "info", { actionLabel, onAction, duration } = {}) {
  const el = dom.toast;
  const content = dom.toastContent;
  const text = document.createElement("span");
  text.className = "toast-text";
  text.textContent = message;
  content.replaceChildren(text);

  if (actionLabel && onAction) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "toast-action";
    action.textContent = actionLabel;
    action.addEventListener("click", () => {
      hideToast();
      action.blur();
      onAction();
    });
    content.append(action);
  }

  el.dataset.type = type;
  el.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(
    hideToast,
    duration || (actionLabel ? 9000 : 4200)
  );
}

const preconnectedOrigins = new Set();

function preconnect(origin) {
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:") return;
    const key = url.origin;
    if (preconnectedOrigins.has(key)) return;
    preconnectedOrigins.add(key);

    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = key;
    link.crossOrigin = "anonymous";
    document.head.append(link);
  } catch {
    /* Ignore malformed origins. */
  }
}

function preconnectSource(config) {
  if (!config) return;
  if (config.id === "qweather" && isValidQWeatherHost(config.qweather?.host)) {
    preconnect(`https://${normalizeQWeatherHost(config.qweather.host)}`);
  } else if (config.id === "caiyun") {
    preconnect("https://api.caiyunapp.com");
  } else if (config.id === "google") {
    preconnect("https://weather.googleapis.com");
  }
}

/* -------------------------------------------------------------------------- */
/* Preferences, language, theme, units                                        */
/* -------------------------------------------------------------------------- */

function loadInitialState() {
  const saved = store.getPrefs();
  const lang =
    saved.lang === "zh" || saved.lang === "en" ? saved.lang : detectLang();
  const theme = ["auto", "light", "dark"].includes(saved.theme)
    ? saved.theme
    : "auto";
  const unit = saved.unit === "f" ? "f" : "c";

  state.prefs = { ...saved, lang, theme, unit };
  state.source = store.getSourceConfig();
  state.cities = store.getCities();
  state.activeId = store.getActiveId();
  preconnectSource(state.source);
}

function ensureCities() {
  if (!state.cities.length) {
    const fallback = DEFAULT_CITIES[state.prefs.lang] || DEFAULT_CITIES.zh;
    state.cities = [{ ...fallback }];
    state.activeId = state.cities[0].id;
    store.saveCities(state.cities);
    store.saveActiveId(state.activeId);
  }

  if (!state.cities.some((city) => city.id === state.activeId)) {
    state.activeId = state.cities[0].id;
    store.saveActiveId(state.activeId);
  }
}

function applyLanguage(lang) {
  state.prefs.lang = lang;
  setLang(lang);
  persistPrefs();

  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("documentTitle");
  applyTranslations();
  syncDisplayControls();

  dom.searchResults.setAttribute("aria-label", t("searchResultsLabel"));
  if (dom.cityBar) dom.cityBar.setAttribute("aria-label", t("savedCities"));

  if (dom.errorState && !dom.errorState.hidden) {
    renderErrorText(state.lastError);
  }

  renderAttribution();
  if (dom.sourceError && !dom.sourceError.hidden) showSourceError("");
  renderCityTabs();

  if (
    state.data &&
    state.dataCityId === state.activeId &&
    state.dataSource === state.source.id
  ) {
    const city = activeCity();
    if (city) renderWeather(city, state.data);
  }

  if (state.searchItems.length && !dom.searchResults.hidden) {
    renderSearchResults(state.searchItems);
  }
}

function resolvedTheme() {
  if (state.prefs.theme === "light" || state.prefs.theme === "dark") {
    return state.prefs.theme;
  }
  return colorSchemeMedia.matches ? "dark" : "light";
}

/* Turn any CSS colour (including color(srgb …) from color-mix) into an opaque
   rgb() string, so it is safe to write into <meta name="theme-color">. */
function normalizeColor(value, fallback) {
  try {
    if (!statusColorCanvas) {
      statusColorCanvas = document.createElement("canvas");
      statusColorCanvas.width = 1;
      statusColorCanvas.height = 1;
    }
    const ctx = statusColorCanvas.getContext("2d");
    if (!ctx) return fallback;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = fallback;
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
    if (alpha === 0) return fallback;
    return `rgb(${r}, ${g}, ${b})`;
  } catch {
    return fallback;
  }
}

/* Keep the system status bar on the same colour as the top of the sky wash. */
function syncThemeColor() {
  if (!dom.themeColorMeta) return;

  const fallback = resolvedTheme() === "dark" ? "#334153" : "#b5d5f4";
  const resolved = dom.statusScrim
    ? getComputedStyle(dom.statusScrim).backgroundColor
    : fallback;
  dom.themeColorMeta.content = normalizeColor(resolved, fallback);
}

/* Sky and phase always move together; refresh the status bar with them. */
function setSky(sky, phase) {
  document.body.dataset.sky = sky;
  document.body.dataset.phase = phase;
  syncThemeColor();
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  syncThemeColor();
}

function syncDisplayControls() {
  const sync = (inputs, value) => {
    inputs.forEach((input) => {
      input.checked = input.value === value;
    });
  };
  sync(dom.themeRadios, state.prefs.theme);
  sync(dom.unitRadios, state.prefs.unit);
  sync(dom.langRadios, state.prefs.lang);
}

function setTheme(theme) {
  if (!["auto", "light", "dark"].includes(theme)) return;
  if (state.prefs.theme === theme) return;

  state.prefs.theme = theme;
  persistPrefs();
  syncDisplayControls();

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (typeof document.startViewTransition === "function" && !reduceMotion) {
    try {
      document.startViewTransition(() => applyTheme());
      return;
    } catch {
      /* A transition may already be running; fall back to a direct update. */
    }
  }

  applyTheme();
}

function setUnit(unit) {
  if (unit !== "c" && unit !== "f") return;
  if (state.prefs.unit === unit) return;

  state.prefs.unit = unit;
  persistPrefs();
  syncDisplayControls();
  rerenderCurrent();
}

function setLanguage(lang) {
  if (lang !== "zh" && lang !== "en") return;
  if (state.prefs.lang === lang) return;

  applyLanguage(lang);
  refreshCurrentLocationName();

  if (
    !dom.searchResults.hidden &&
    dom.searchInput.value.trim().length >= 2
  ) {
    runSearch(dom.searchInput.value.trim());
  }
}

function renderAttribution() {
  if (!dom.sourceLink) return;
  const attribution = sourceAttribution(
    state.source.id,
    state.prefs.lang
  );
  dom.sourceLink.textContent = attribution.text;
  dom.sourceLink.href = attribution.url;
  if (dom.sourceNote) {
    dom.sourceNote.textContent = attribution.note;
    dom.sourceNote.hidden = !attribution.note;
  }
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                 */
/* -------------------------------------------------------------------------- */

function tempValue(celsius) {
  if (!Number.isFinite(celsius)) return NaN;
  return state.prefs.unit === "f" ? (celsius * 9) / 5 + 32 : celsius;
}

function formatTemp(celsius) {
  const value = tempValue(celsius);
  return Number.isFinite(value) ? String(Math.round(value)) : "--";
}

function tempUnit() {
  return state.prefs.unit === "f" ? "°F" : "°C";
}

function formatWind(kmh) {
  if (!Number.isFinite(kmh)) return "--";
  const value = state.prefs.unit === "f" ? kmh * 0.621371 : kmh;
  return `${Math.round(value)} ${state.prefs.unit === "f" ? "mph" : "km/h"}`;
}

function formatPrecip(mm) {
  if (!Number.isFinite(mm)) return "--";
  if (state.prefs.unit === "f") return `${(mm / 25.4).toFixed(2)} in`;
  return `${mm.toFixed(1)} mm`;
}

const dateFormatters = new Map();

function dateFormatter(locale, options) {
  const key = `${locale}\u0000${JSON.stringify(options)}`;
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

function formatTime(epochSeconds, timeZone, options) {
  if (!Number.isFinite(epochSeconds)) return "--";
  const locale = state.prefs.lang === "en" ? "en-US" : "zh-CN";
  const date = new Date(epochSeconds * 1000);
  const base = { ...options };
  if (timeZone) base.timeZone = timeZone;

  try {
    return dateFormatter(locale, base).format(date);
  } catch (error) {
    console.warn(
      `Invalid time zone "${timeZone}", falling back to the local zone.`,
      error
    );
    const withoutZone = { ...base };
    delete withoutZone.timeZone;
    return dateFormatter(locale, withoutZone).format(date);
  }
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

function showOnly(target) {
  [dom.weather, dom.skeleton, dom.emptyState, dom.errorState].forEach((el) => {
    if (el) el.hidden = el !== target;
  });
}

function showLoading() {
  showOnly(dom.skeleton);
  setSky("partly-day", "day");
}

function showWeather() {
  const wasHidden = dom.weather ? dom.weather.hidden : false;
  showOnly(dom.weather);
  if (wasHidden) startWeatherEnter();
}

/* Only animate the forecast lists when weather is freshly revealed, so silent
   refreshes, unit switches and language changes stay calm. */
function startWeatherEnter() {
  if (!dom.weather) return;
  dom.weather.classList.add("is-entering");
  clearTimeout(state.enterTimer);
  state.enterTimer = window.setTimeout(() => {
    dom.weather.classList.remove("is-entering");
  }, 1200);
}

function showEmpty() {
  showOnly(dom.emptyState);
  setSky("partly-day", "day");
  if (dom.liveStatus) dom.liveStatus.textContent = t("emptyTitle");
}

function isConfigError(error) {
  return error?.kind === "config" || error?.kind === "auth";
}

function renderErrorText(error) {
  const config = isConfigError(error);
  dom.errorTitle.textContent = config
    ? t("errorConfigTitle")
    : navigator.onLine
      ? t("errorTitle")
      : t("offlineTitle");
  dom.errorBody.textContent = errorMessage(error);
  if (dom.errorSettingsBtn) dom.errorSettingsBtn.hidden = !config;
  if (dom.liveStatus) {
    dom.liveStatus.textContent = `${dom.errorTitle.textContent} ${dom.errorBody.textContent}`;
  }
}

function showError(error) {
  state.lastError = error || null;
  showOnly(dom.errorState);
  renderErrorText(error);
  setSky("cloudy", "day");
}

function errorMessage(error) {
  if (error?.kind === "config") return t("errorConfig");
  if (error?.kind === "auth") {
    return state.source.id === "google"
      ? t("errorGoogleAuth")
      : t("errorAuth");
  }
  if (error?.kind === "source") return t("errorSource");
  if (error && (error.status === 429 || error.kind === "rate-limit")) {
    return t("errorRateLimit");
  }
  return t("errorBody");
}

function renderCityTabs() {
  const wrap = dom.cityTabs;
  wrap.replaceChildren();

  if (!state.cities.length) {
    if (dom.cityBar) dom.cityBar.hidden = true;
    return;
  }
  if (dom.cityBar) dom.cityBar.hidden = false;

  const fragment = document.createDocumentFragment();

  state.cities.forEach((city, index) => {
    const active = city.id === state.activeId;
    const label = placeLabel(city);
    const tab = document.createElement("div");
    tab.className = `city-tab${active ? " is-active" : ""}`;
    tab.dataset.cityId = city.id;
    tab.style.setProperty("--i", String(index));

    const main = document.createElement("button");
    main.type = "button";
    main.className = "city-tab-main";
    main.textContent = label.title;
    main.title = label.subtitle || label.title;
    main.setAttribute("aria-current", active ? "true" : "false");
    main.addEventListener("click", () => selectCity(city.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "city-tab-remove";
    remove.innerHTML = uiIcon("close", 13);
    remove.setAttribute("aria-label", t("removeCity", { name: label.title }));
    remove.title = t("removeCity", { name: label.title });
    remove.addEventListener("click", (event) => {
      event.stopPropagation();
      removeCity(city.id);
    });

    tab.append(main, remove);
    fragment.append(tab);
  });

  wrap.append(fragment);
  renderCityPages();
}

/* A quiet page indicator under the date, so the swipe gesture is visible
   before the first swipe. Decorative: the city sheet carries the real list. */
function renderCityPages() {
  const wrap = dom.cityPages;
  if (!wrap) return;

  if (state.cities.length < 2) {
    wrap.replaceChildren();
    wrap.hidden = true;
    return;
  }

  const activeIndex = state.cities.findIndex(
    (city) => city.id === state.activeId
  );
  const fragment = document.createDocumentFragment();
  state.cities.forEach((city, index) => {
    const dot = document.createElement("span");
    dot.className = `city-page${index === activeIndex ? " is-active" : ""}`;
    fragment.append(dot);
  });
  wrap.replaceChildren(fragment);
  wrap.hidden = false;
}

/* A coarse phase for the sky wash: dawn/dusk get a warm horizon, night gets a
   deep indigo one. Falls back to the API's is_day flag when sun times are
   unavailable (for example near the poles). */
function skyPhase(current, daily) {
  const now = current?.time;
  const sunrise = daily?.sunrise?.[0];
  const sunset = daily?.sunset?.[0];
  const fallback = current?.is_day === 1 ? "day" : "night";

  if (!Number.isFinite(now) || !Number.isFinite(sunrise) || !Number.isFinite(sunset)) {
    return fallback;
  }

  const windowSeconds = 60 * 60;
  if (now >= sunrise - windowSeconds && now < sunrise + windowSeconds) {
    return "dawn";
  }
  if (now >= sunset - windowSeconds && now < sunset + windowSeconds) {
    return "dusk";
  }
  if (now >= sunrise && now < sunset) return "day";
  return "night";
}

function renderWeather(city, data) {
  const current = data.current;
  const daily = data.daily;
  const lang = state.prefs.lang;
  const info = describeWeather(
    current.weather_code,
    current.is_day === 1,
    lang
  );
  const label = placeLabel(city);

  setSky(info.sky, skyPhase(current, daily));

  dom.cityName.textContent = label.title;
  dom.citySub.textContent = label.subtitle;

  dom.localTime.textContent = formatTime(current.time, data.timezone, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  dom.currentIcon.dataset.condition = info.icon;
  dom.currentIcon.innerHTML = weatherIcon(info.icon, 128, { animated: true });
  dom.currentTemp.textContent = formatTemp(current.temperature_2m);
  dom.currentUnit.textContent = tempUnit();
  dom.condition.textContent = info.label;

  dom.feelsLike.textContent = t("feelsLike", {
    temp: `${formatTemp(current.apparent_temperature)}°`,
  });
  dom.highLow.textContent = t("highLow", {
    max: formatTemp(daily.temperature_2m_max?.[0]),
    min: formatTemp(daily.temperature_2m_min?.[0]),
  });
  const updatedLabel = t("updated", {
    time: formatTime(current.time, data.timezone, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: lang === "en",
    }),
  });
  dom.updatedAt.textContent = navigator.onLine
    ? updatedLabel
    : `${updatedLabel} · ${t("offlineBadge")}`;

  if (dom.liveStatus) {
    dom.liveStatus.textContent = t("liveWeather", {
      city: label.title,
      condition: info.label,
      temp: formatTemp(current.temperature_2m),
    });
  }

  renderHourly(data);
  renderDaily(data);
  renderDetails(data);
}

function renderHourly(data) {
  const hourly = data.hourly;
  const wrap = dom.hourly;
  wrap.replaceChildren();
  if (!hourly || !Array.isArray(hourly.time)) return;

  const lang = state.prefs.lang;
  let start = hourly.time.findIndex(
    (time) => time >= data.current.time - 3600
  );
  if (start < 0) start = 0;

  const end = Math.min(start + 24, hourly.time.length);
  const fragment = document.createDocumentFragment();

  for (let index = start; index < end; index += 1) {
    const info = describeWeather(
      hourly.weather_code[index],
      hourly.is_day[index] === 1,
      lang
    );

    const item = document.createElement("div");
    item.className = `hour-item${index === start ? " is-now" : ""}`;
    item.style.setProperty("--i", String(Math.min(index - start, 12)));

    const timeLabel =
      index === start
        ? t("now")
        : formatTime(hourly.time[index], data.timezone, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: lang === "en",
          });
    const tempLabel = `${formatTemp(hourly.temperature_2m[index])}°`;
    item.title = `${timeLabel} · ${info.label} · ${tempLabel}`;

    const time = document.createElement("span");
    time.className = "hour-time";
    time.textContent = timeLabel;

    const icon = document.createElement("span");
    icon.className = "hour-icon";
    icon.innerHTML = weatherIcon(info.icon, 34, {
      animated: index === start,
    });

    const temp = document.createElement("span");
    temp.className = "hour-temp";
    temp.textContent = tempLabel;

    const pop = document.createElement("span");
    pop.className = "hour-pop";
    const probability = hourly.precipitation_probability?.[index];
    if (Number.isFinite(probability) && probability >= 10) {
      pop.textContent = `${Math.round(probability)}%`;
    } else {
      pop.textContent = "0%";
      pop.classList.add("is-empty");
    }

    item.append(time, icon, temp, pop);
    fragment.append(item);
  }

  wrap.append(fragment);
}

function renderDaily(data) {
  const daily = data.daily;
  const wrap = dom.daily;
  wrap.replaceChildren();
  if (!daily || !Array.isArray(daily.time)) return;

  if (dom.dailyTitle && daily.time.length) {
    dom.dailyTitle.textContent = t("dailyCount", {
      count: daily.time.length,
    });
  }

  const lang = state.prefs.lang;
  const mins = daily.temperature_2m_min || [];
  const maxs = daily.temperature_2m_max || [];
  const validMins = mins.filter((value) => Number.isFinite(value));
  const validMaxs = maxs.filter((value) => Number.isFinite(value));

  const weekMin = validMins.length ? Math.min(...validMins) : 0;
  const weekMax = validMaxs.length ? Math.max(...validMaxs) : 1;
  const span = Math.max(weekMax - weekMin, 1);

  const fragment = document.createDocumentFragment();

  daily.time.forEach((epoch, index) => {
    const info = describeWeather(daily.weather_code[index], true, lang);
    const row = document.createElement("div");
    row.className = "day-row";
    row.style.setProperty("--i", String(index));

    const name = document.createElement("span");
    name.className = "day-name";
    if (index === 0) name.textContent = t("today");
    else if (index === 1) name.textContent = t("tomorrow");
    else name.textContent = formatTime(epoch, data.timezone, { weekday: "short" });

    const icon = document.createElement("span");
    icon.className = "day-icon";
    icon.innerHTML = weatherIcon(info.icon, 34, { animated: index === 0 });

    const pop = document.createElement("span");
    pop.className = "day-pop";
    const probability = daily.precipitation_probability_max?.[index];
    if (Number.isFinite(probability) && probability >= 10) {
      pop.innerHTML = uiIcon("drop", 12);
      const popText = document.createElement("span");
      popText.textContent = `${Math.round(probability)}%`;
      pop.append(popText);
    }

    const bar = document.createElement("div");
    bar.className = "day-bar";
    const fill = document.createElement("div");
    fill.className = "day-bar-fill";

    const min = Number.isFinite(mins[index]) ? mins[index] : weekMin;
    const max = Number.isFinite(maxs[index]) ? maxs[index] : weekMax;
    fill.style.left = `${((min - weekMin) / span) * 100}%`;
    fill.style.width = `${Math.max(((max - min) / span) * 100, 6)}%`;
    bar.append(fill);

    const temps = document.createElement("span");
    temps.className = "day-temps";
    const minEl = document.createElement("span");
    minEl.className = "min";
    minEl.textContent = `${formatTemp(min)}°`;
    const maxEl = document.createElement("span");
    maxEl.className = "max";
    maxEl.textContent = `${formatTemp(max)}°`;
    temps.append(minEl, maxEl);

    row.title = `${name.textContent} · ${info.label}`;
    row.append(name, icon, pop, bar, temps);
    fragment.append(row);
  });

  wrap.append(fragment);
}

function renderDetails(data) {
  const current = data.current;
  const daily = data.daily;
  const lang = state.prefs.lang;
  const uv = daily.uv_index_max?.[0];

  const items = [
    {
      icon: "humidity",
      label: t("humidity"),
      value: Number.isFinite(current.relative_humidity_2m)
        ? `${Math.round(current.relative_humidity_2m)}%`
        : "--",
    },
    {
      icon: "wind",
      label: t("wind"),
      value: formatWind(current.wind_speed_10m),
      sub: compassDirection(current.wind_direction_10m, lang),
    },
    {
      icon: "uv",
      label: t("uvIndex"),
      value: Number.isFinite(uv) ? uv.toFixed(1) : "--",
      sub: uvLevel(uv, lang),
    },
    {
      icon: "pressure",
      label: t("pressure"),
      value: Number.isFinite(current.pressure_msl)
        ? `${Math.round(current.pressure_msl)} hPa`
        : "--",
    },
    {
      icon: "cloud",
      label: t("cloudCover"),
      value: Number.isFinite(current.cloud_cover)
        ? `${Math.round(current.cloud_cover)}%`
        : "--",
    },
    {
      icon: "drop",
      label: t("precipitation"),
      value: formatPrecip(daily.precipitation_sum?.[0]),
    },
    {
      icon: "sunrise",
      label: t("sunrise"),
      value: formatTime(daily.sunrise?.[0], data.timezone, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: lang === "en",
      }),
    },
    {
      icon: "sunset",
      label: t("sunset"),
      value: formatTime(daily.sunset?.[0], data.timezone, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: lang === "en",
      }),
    },
  ];

  const fragment = document.createDocumentFragment();

  items.forEach((item, index) => {
    const tile = document.createElement("div");
    tile.className = "detail";
    tile.dataset.metric = item.icon;
    tile.style.setProperty("--i", String(index));

    const head = document.createElement("div");
    head.className = "detail-head";
    const icon = document.createElement("span");
    icon.innerHTML = uiIcon(item.icon, 16);
    const label = document.createElement("span");
    label.textContent = item.label;
    head.append(icon, label);

    const value = document.createElement("div");
    value.className = "detail-value";
    value.textContent = item.value;

    tile.append(head, value);

    if (item.sub) {
      const sub = document.createElement("div");
      sub.className = "detail-sub";
      sub.textContent = item.sub;
      tile.append(sub);
    }

    fragment.append(tile);
  });

  dom.details.replaceChildren(fragment);
}

/* -------------------------------------------------------------------------- */
/* Weather loading                                                            */
/* -------------------------------------------------------------------------- */

function setRefreshBusy(busy) {
  if (!dom.refreshBtn) return;
  dom.refreshBtn.disabled = busy;
  dom.refreshBtn.setAttribute("aria-busy", busy ? "true" : "false");
  dom.refreshBtn.classList.toggle("is-busy", busy);
}

function refreshActiveWeather() {
  const city = activeCity();
  if (!city || state.loading) return;
  loadWeather(city, { silent: true });
}

async function loadWeather(city, { silent = false, direction = 0 } = {}) {
  if (!city) {
    showEmpty();
    return;
  }

  if (state.forecastAbort) state.forecastAbort.abort();
  const controller = new AbortController();
  state.forecastAbort = controller;
  state.loading = true;
  setRefreshBusy(true);
  const sourceId = state.source.id;
  const sourceConfig = state.source;

  if (!silent) showLoading();

  try {
    const data = await fetchWeather(city, {
      source: sourceConfig,
      lang: state.prefs.lang,
      signal: controller.signal,
    });
    if (
      controller.signal.aborted ||
      state.activeId !== city.id ||
      state.source.id !== sourceId
    ) {
      return;
    }

    state.data = data;
    state.dataCityId = city.id;
    state.dataSource = sourceId;
    state.lastFetchAt = Date.now();

    renderWeather(city, data);
    showWeather();
    dom.weather?.classList.remove("is-city-loading");
    if (direction) animateCitySwitch(direction);

    if (data.__cached || !navigator.onLine) {
      toast(t("offlineToast"), "warn");
    }
  } catch (error) {
    if (controller.signal.aborted || error?.kind === "abort") return;

    if (silent && state.data && state.dataCityId === city.id) {
      toast(errorMessage(error), "error");
    } else {
      showError(error);
    }
  } finally {
    if (state.forecastAbort === controller) {
      state.forecastAbort = null;
      state.loading = false;
      setRefreshBusy(false);
      dom.weather?.classList.remove("is-city-loading");
    }
  }
}

function selectCity(id, { direction = 0 } = {}) {
  closeCityDialog();
  if (id === state.activeId) return;
  const city = state.cities.find((item) => item.id === id);
  if (!city) return;

  state.activeId = id;
  store.saveActiveId(id);
  renderCityTabs();
  loadWeather(city, direction ? { silent: true, direction } : {});
}

function animateCitySwitch(direction) {
  if (!dom.weather) return;

  const cls = direction > 0 ? "is-city-next" : "is-city-prev";
  dom.weather.classList.remove("is-city-next", "is-city-prev");
  // Restart the animation when two swipes land in quick succession.
  void dom.weather.offsetWidth;
  dom.weather.classList.add(cls);

  clearTimeout(state.switchTimer);
  state.switchTimer = window.setTimeout(() => {
    dom.weather.classList.remove(cls);
  }, 460);
}

function bumpCityEdge(direction) {
  if (!dom.weather) return;

  const cls = direction > 0 ? "is-city-edge-next" : "is-city-edge-prev";
  dom.weather.classList.remove("is-city-edge-next", "is-city-edge-prev");
  void dom.weather.offsetWidth;
  dom.weather.classList.add(cls);

  clearTimeout(state.edgeTimer);
  state.edgeTimer = window.setTimeout(() => {
    dom.weather.classList.remove(cls);
  }, 360);
}

/* Swipe left/right on the forecast to move through saved cities, like paging
   between weather pages. The hourly strip and controls keep their own gestures. */
function switchCityByOffset(delta) {
  if (!dom.weather || dom.weather.hidden) return;

  const cities = state.cities;
  if (cities.length < 2) return;

  const index = cities.findIndex((city) => city.id === state.activeId);
  if (index < 0) return;

  const next = cities[index + delta];
  if (!next) {
    bumpCityEdge(delta);
    return;
  }

  dom.weather.classList.remove("is-city-next", "is-city-prev");
  dom.weather.classList.add("is-city-loading");
  selectCity(next.id, { direction: delta });
}

function setupCitySwipe() {
  if (!dom.weather) return;

  /* Gestures that already have a job: buttons open sheets, the hourly strip
     scrolls sideways, and form controls need their own drag behaviour. */
  const interactive =
    "button, a, input, select, textarea, label, .hourly, .toast, .skip-link";
  let start = null;

  dom.weather.addEventListener(
    "touchstart",
    (event) => {
      start = null;
      if (event.touches.length !== 1) return;
      if (dom.weather.hidden || state.cities.length < 2) return;
      if (event.target.closest(interactive)) return;

      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    },
    { passive: true }
  );

  dom.weather.addEventListener(
    "touchend",
    (event) => {
      if (!start) return;

      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const elapsed = Date.now() - start.time;
      start = null;

      if (elapsed > 900) return;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.3) return;

      switchCityByOffset(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  dom.weather.addEventListener(
    "touchcancel",
    () => {
      start = null;
    },
    { passive: true }
  );
}

function samePlace(a, b) {
  return (
    Math.abs(a.latitude - b.latitude) < 0.02 &&
    Math.abs(a.longitude - b.longitude) < 0.02
  );
}

function addCity(city) {
  if (
    !city ||
    !Number.isFinite(city.latitude) ||
    !Number.isFinite(city.longitude)
  ) {
    return;
  }

  const existing = state.cities.find(
    (item) => item.id === city.id || samePlace(item, city)
  );

  if (existing) {
    state.activeId = existing.id;
    store.saveActiveId(existing.id);
    renderCityTabs();
    loadWeather(existing);
    return;
  }

  state.cities.push(city);
  store.saveCities(state.cities);
  state.activeId = city.id;
  store.saveActiveId(city.id);
  renderCityTabs();
  loadWeather(city);
}

function focusCityTab(cityId) {
  if (!cityId) {
    if (dom.cityDialog?.open) {
      dom.addCityBtn?.focus();
    } else {
      dom.searchInput.focus();
    }
    return;
  }
  const tab = [...dom.cityTabs.querySelectorAll(".city-tab")].find(
    (item) => item.dataset.cityId === cityId
  );
  const target = tab?.querySelector(".city-tab-main") || dom.searchInput;
  target.focus();
}

function undoRemoveCity(city, index, wasActive) {
  if (state.cities.some((item) => item.id === city.id)) return;

  state.cities.splice(Math.min(index, state.cities.length), 0, city);
  store.saveCities(state.cities);

  if (wasActive || !state.activeId) {
    state.activeId = city.id;
    store.saveActiveId(city.id);
    renderCityTabs();
    focusCityTab(city.id);
    loadWeather(city);
  } else {
    renderCityTabs();
    focusCityTab(city.id);
  }
}

function removeCity(id) {
  const index = state.cities.findIndex((city) => city.id === id);
  if (index < 0) return;

  const [removed] = state.cities.splice(index, 1);
  const wasActive = state.activeId === id;
  const hadFocus = dom.cityTabs.contains(document.activeElement);
  store.saveCities(state.cities);

  if (wasActive) {
    const next =
      state.cities[Math.min(index, state.cities.length - 1)] || null;
    state.activeId = next ? next.id : null;
    store.saveActiveId(state.activeId);

    if (next) {
      loadWeather(next);
    } else {
      state.data = null;
      state.dataCityId = null;
      state.dataSource = null;
      showEmpty();
    }
  }

  const focusId =
    state.cities[Math.min(index, state.cities.length - 1)]?.id || null;
  renderCityTabs();
  if (hadFocus) focusCityTab(focusId);

  toast(t("cityRemoved", { name: placeLabel(removed).title }), "info", {
    actionLabel: t("undo"),
    onAction: () => undoRemoveCity(removed, index, wasActive),
  });
}

/* -------------------------------------------------------------------------- */
/* Geolocation                                                                */
/* -------------------------------------------------------------------------- */

function setLocateBusy(busy) {
  dom.locateBtn.disabled = busy;
  dom.locateBtn.setAttribute("aria-busy", busy ? "true" : "false");
  dom.locateIcon.innerHTML = busy
    ? '<span class="search-spinner" aria-hidden="true"></span>'
    : uiIcon("locate", 20);
}

async function locate({ silent = false } = {}) {
  if (state.geoBusy) return;

  state.geoBusy = true;
  setLocateBusy(true);
  preconnect("https://api.bigdatacloud.net");
  preconnect("https://photon.komoot.io");
  preconnect("https://nominatim.openstreetmap.org");

  try {
    const position = await getPosition();

    let info = store.getGeoCache(
      state.prefs.lang,
      position.latitude,
      position.longitude
    );

    if (!info) {
      info = await reverseGeocode(
        position.latitude,
        position.longitude,
        state.prefs.lang
      );
      if (info) {
        store.saveGeoCache(
          state.prefs.lang,
          position.latitude,
          position.longitude,
          info
        );
      }
    }

    const previous = state.cities.find((item) => item.id === "loc");
    const nearbyPrevious =
      previous &&
      Math.abs(previous.latitude - position.latitude) < 0.35 &&
      Math.abs(previous.longitude - position.longitude) < 0.35
        ? previous
        : null;

    const city = {
      id: "loc",
      name: info?.name || nearbyPrevious?.name || t("currentLocation"),
      district: info?.district || nearbyPrevious?.district || "",
      city: info?.city || nearbyPrevious?.city || "",
      admin1: info?.admin1 || nearbyPrevious?.admin1 || "",
      country: info?.country || nearbyPrevious?.country || "",
      latitude: position.latitude,
      longitude: position.longitude,
      isCurrent: true,
    };

    const index = state.cities.findIndex((item) => item.id === "loc");
    if (index >= 0) state.cities[index] = city;
    else state.cities.push(city);

    store.saveCities(state.cities);
    state.activeId = "loc";
    store.saveActiveId("loc");
    renderCityTabs();

    await loadWeather(city);
    if (!silent) {
      const hasName = Boolean(info?.name || nearbyPrevious?.name);
      toast(
        t(hasName ? "located" : "locatedWithoutName"),
        hasName ? "info" : "warn"
      );
    }
  } catch (error) {
    const key =
      error?.kind === "geo-denied"
        ? "geoDenied"
        : error?.kind === "geo-timeout"
          ? "geoTimeout"
          : error?.kind === "geo-unsupported"
            ? "geoNotSupported"
            : "geoUnavailable";
    toast(t(key), "error");
  } finally {
    state.geoBusy = false;
    setLocateBusy(false);
  }
}

async function maybeAutoLocate() {
  if (state.prefs.autoLocated) return;

  state.prefs.autoLocated = true;
  persistPrefs();

  if (!navigator.permissions || !navigator.permissions.query) return;

  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    if (status.state === "granted") {
      locate({ silent: true });
    }
  } catch {
    /* Permissions API not supported for geolocation. */
  }
}

async function refreshCurrentLocationName() {
  const city = state.cities.find((item) => item.id === "loc");
  if (!city) return;

  let info = store.getGeoCache(
    state.prefs.lang,
    city.latitude,
    city.longitude
  );

  if (!info) {
    info = await reverseGeocode(
      city.latitude,
      city.longitude,
      state.prefs.lang
    );
    if (info) {
      store.saveGeoCache(
        state.prefs.lang,
        city.latitude,
        city.longitude,
        info
      );
    }
  }

  if (!info) return;

  city.name = info.name;
  city.district = info.district || "";
  city.city = info.city || "";
  city.admin1 = info.admin1;
  city.country = info.country;
  store.saveCities(state.cities);

  renderCityTabs();
  if (
    state.activeId === "loc" &&
    state.data &&
    state.dataSource === state.source.id
  ) {
    renderWeather(city, state.data);
  }
}

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

function closeSearch() {
  dom.searchResults.hidden = true;
  dom.searchInput.setAttribute("aria-expanded", "false");
  dom.searchInput.removeAttribute("aria-activedescendant");
  dom.searchSpinner.hidden = true;
  state.searchIndex = -1;

  if (state.searchAbort) {
    state.searchAbort.abort();
    state.searchAbort = null;
  }
}

function updateActiveDescendant() {
  if (state.searchIndex >= 0) {
    dom.searchInput.setAttribute(
      "aria-activedescendant",
      `search-option-${state.searchIndex}`
    );
  } else {
    dom.searchInput.removeAttribute("aria-activedescendant");
  }
}

function renderSearchResults(items) {
  const list = dom.searchResults;
  list.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "search-empty";
    empty.setAttribute("role", "option");
    empty.setAttribute("aria-disabled", "true");
    empty.setAttribute("aria-selected", "false");
    empty.textContent = t("noResults");
    list.append(empty);
  } else {
    items.forEach((item, index) => {
      const label = placeLabel(item);
      const li = document.createElement("li");
      li.className = `search-result${
        index === state.searchIndex ? " is-active" : ""
      }`;
      li.id = `search-option-${index}`;
      li.setAttribute("role", "option");
      li.style.setProperty("--i", String(index));
      li.setAttribute(
        "aria-selected",
        index === state.searchIndex ? "true" : "false"
      );

      const name = document.createElement("span");
      name.className = "sr-name";
      name.textContent = label.title;

      const meta = document.createElement("span");
      meta.className = "sr-meta";
      meta.textContent = label.subtitle;

      li.append(name, meta);
      li.addEventListener("mousedown", (event) => event.preventDefault());
      li.addEventListener("click", () => chooseCity(item));
      list.append(li);
    });
  }

  list.hidden = false;
  dom.searchInput.setAttribute("aria-expanded", "true");
  updateActiveDescendant();
}

function renderSearchMessage(message) {
  const list = dom.searchResults;
  list.replaceChildren();
  const item = document.createElement("li");
  item.className = "search-empty";
  item.setAttribute("role", "option");
  item.setAttribute("aria-disabled", "true");
  item.setAttribute("aria-selected", "false");
  item.textContent = message;
  list.append(item);
  list.hidden = false;
  dom.searchInput.setAttribute("aria-expanded", "true");
}

function moveSearch(delta) {
  if (dom.searchResults.hidden || !state.searchItems.length) return;
  state.searchIndex =
    (state.searchIndex + delta + state.searchItems.length) %
    state.searchItems.length;
  renderSearchResults(state.searchItems);
}

function chooseCity(item) {
  addCity(item);
  closeSearchDialog();
}

async function runSearch(query) {
  if (state.searchAbort) state.searchAbort.abort();

  const controller = new AbortController();
  state.searchAbort = controller;
  dom.searchSpinner.hidden = false;

  try {
    const items = await searchCities(
      query,
      state.prefs.lang,
      controller.signal
    );
    if (controller.signal.aborted) return;

    state.searchItems = items;
    state.searchIndex = -1;
    renderSearchResults(items);
  } catch (error) {
    if (controller.signal.aborted || error?.kind === "abort") return;
    state.searchItems = [];
    renderSearchMessage(t("searchError"));
  } finally {
    if (state.searchAbort === controller) {
      state.searchAbort = null;
      dom.searchSpinner.hidden = true;
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Weather source settings                                                    */
/* -------------------------------------------------------------------------- */

function selectedSourceId() {
  const checked = document.querySelector(
    'input[name="weatherSource"]:checked'
  );
  return checked ? checked.value : "open-meteo";
}

function showSourceError(message) {
  dom.sourceError.textContent = message;
  dom.sourceError.hidden = !message;
}

function updateSourceFields() {
  const id = selectedSourceId();
  dom.qweatherFields.hidden = id !== "qweather";
  dom.caiyunFields.hidden = id !== "caiyun";
  dom.googleFields.hidden = id !== "google";
  showSourceError("");
}

function populateSourceForm() {
  const config = state.source;
  document.querySelectorAll('input[name="weatherSource"]').forEach((input) => {
    input.checked = input.value === config.id;
  });
  dom.qweatherHost.value = config.qweather.host;
  dom.qweatherKey.value = config.qweather.key;
  dom.caiyunToken.value = config.caiyun.token;
  dom.googleKey.value = config.google.key;
  updateSourceFields();
}

function openSettings({ focusSource = false } = {}) {
  if (!dom.settingsDialog) return;
  populateSourceForm();
  syncDisplayControls();
  if (typeof dom.settingsDialog.showModal === "function") {
    if (!dom.settingsDialog.open) dom.settingsDialog.showModal();
  } else {
    dom.settingsDialog.setAttribute("open", "");
  }

  if (focusSource) {
    window.requestAnimationFrame(() => {
      const target =
        dom.settingsDialog.querySelector(
          'input[name="weatherSource"]:checked'
        ) || dom.sourceHeading;
      if (!target) return;
      target.scrollIntoView({ block: "start" });
      if (typeof target.focus === "function") {
        target.focus({ preventScroll: true });
      }
    });
  } else {
    window.requestAnimationFrame(() => {
      dom.settingsCloseBtn?.focus({ preventScroll: true });
    });
  }
}

function closeSettings() {
  if (!dom.settingsDialog) return;
  if (typeof dom.settingsDialog.close === "function") {
    dom.settingsDialog.close();
  } else {
    dom.settingsDialog.removeAttribute("open");
  }
}

function openSearchDialog() {
  if (!dom.searchDialog) return;
  dom.searchBtn?.setAttribute("aria-expanded", "true");
  if (typeof dom.searchDialog.showModal === "function") {
    if (!dom.searchDialog.open) dom.searchDialog.showModal();
  } else {
    dom.searchDialog.setAttribute("open", "");
  }
  window.requestAnimationFrame(() => {
    dom.searchInput.focus({ preventScroll: true });
  });
}

function onSearchDialogClosed() {
  dom.searchBtn?.setAttribute("aria-expanded", "false");
  dom.searchInput.value = "";
  closeSearch();
}

function closeSearchDialog() {
  if (!dom.searchDialog) return;
  if (
    dom.searchDialog.open &&
    typeof dom.searchDialog.close === "function"
  ) {
    dom.searchDialog.close();
    return;
  }
  dom.searchDialog.removeAttribute("open");
  onSearchDialogClosed();
}

function openCityDialog() {
  if (!dom.cityDialog) return;
  dom.citySwitchBtn?.setAttribute("aria-expanded", "true");
  if (typeof dom.cityDialog.showModal === "function") {
    if (!dom.cityDialog.open) dom.cityDialog.showModal();
  } else {
    dom.cityDialog.setAttribute("open", "");
  }
  window.requestAnimationFrame(() => {
    const active = dom.cityTabs.querySelector(
      ".city-tab.is-active .city-tab-main"
    );
    (active || dom.addCityBtn || dom.cityCloseBtn)?.focus({
      preventScroll: true,
    });
  });
}

function onCityDialogClosed() {
  dom.citySwitchBtn?.setAttribute("aria-expanded", "false");
}

function closeCityDialog() {
  if (!dom.cityDialog) return;
  if (dom.cityDialog.open && typeof dom.cityDialog.close === "function") {
    dom.cityDialog.close();
    return;
  }
  dom.cityDialog.removeAttribute("open");
  onCityDialogClosed();
}

function validateSource(config) {
  if (config.id === "qweather") {
    if (!config.qweather.host) return t("sourceHostRequired");
    if (!isValidQWeatherHost(config.qweather.host)) {
      return t("sourceHostInvalid");
    }
    if (!config.qweather.key) return t("sourceKeyRequired");
  } else if (config.id === "caiyun") {
    if (!config.caiyun.token) return t("sourceTokenRequired");
  } else if (config.id === "google") {
    if (!config.google.key) return t("sourceKeyRequired");
  }
  return "";
}

function saveSourceForm(event) {
  event.preventDefault();

  const config = {
    id: selectedSourceId(),
    qweather: {
      host: normalizeQWeatherHost(dom.qweatherHost.value),
      key: dom.qweatherKey.value.trim(),
    },
    caiyun: { token: dom.caiyunToken.value.trim() },
    google: { key: dom.googleKey.value.trim() },
  };

  const error = validateSource(config);
  if (error) {
    showSourceError(error);
    return;
  }

  const changed = JSON.stringify(state.source) !== JSON.stringify(config);
  store.saveSourceConfig(config);
  state.source = config;
  preconnectSource(config);
  closeSettings();
  renderAttribution();

  if (!changed) return;

  if (state.forecastAbort) state.forecastAbort.abort();
  state.data = null;
  state.dataCityId = null;
  state.dataSource = null;
  state.lastError = null;

  const city = activeCity();
  if (city) loadWeather(city);
  else showEmpty();

  toast(
    t("sourceSaved", {
      source: sourceName(config.id, state.prefs.lang),
    })
  );
}

/* -------------------------------------------------------------------------- */
/* Service worker & install                                                   */
/* -------------------------------------------------------------------------- */

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const secure =
    location.protocol === "https:" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";

  if (!secure) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((registration) => {
        const offerUpdate = (worker) => {
          toast(t("updateReady"), "info", {
            actionLabel: t("refresh"),
            onAction: () => worker.postMessage({ type: "SKIP_WAITING" }),
          });
        };

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              offerUpdate(worker);
            }
          });
        });
      })
      .catch((error) => {
        console.warn("Service worker registration failed:", error);
      });
  });
}

function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
    dom.installBtn.hidden = false;
  });

  dom.installBtn.addEventListener("click", async () => {
    const prompt = state.installPrompt;
    if (!prompt) return;

    state.installPrompt = null;
    dom.installBtn.hidden = true;
    prompt.prompt();

    try {
      await prompt.userChoice;
    } catch {
      /* ignore */
    }
  });

  window.addEventListener("appinstalled", () => {
    state.installPrompt = null;
    dom.installBtn.hidden = true;
    toast(t("installSuccess"));
  });
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

function resolveTapFeedbackTarget(target) {
  if (!(target instanceof Element)) return null;

  const segment = target.closest(".segment");
  if (segment) return segment.querySelector("span");

  const sourceOption = target.closest(".source-option");
  if (sourceOption) return sourceOption;

  if (target.closest(".hourly, input, select, textarea, .skip-link")) {
    return null;
  }

  return target.closest("button, .footer-brand");
}

function triggerTapFeedback(event) {
  if (event.pointerType !== "touch" && event.pointerType !== "pen") return;

  const control = resolveTapFeedbackTarget(event.target);
  if (!control || control.matches(":disabled, [aria-disabled='true']")) return;

  const rect = control.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));

  control.style.setProperty("--tap-x", `${x}px`);
  control.style.setProperty("--tap-y", `${y}px`);
  control.classList.remove("is-tapped");
  control.classList.add("tap-feedback");
  control.classList.add("is-pressed");
  activeTapPresses.set(event.pointerId, control);
  void control.offsetWidth;
  control.classList.add("is-tapped");

  window.clearTimeout(tapFeedbackTimers.get(control));
  tapFeedbackTimers.set(
    control,
    window.setTimeout(() => {
      control.classList.remove("is-tapped");
      tapFeedbackTimers.delete(control);
    }, TAP_FEEDBACK_MS)
  );
}

function releaseTapFeedback(event) {
  const control = activeTapPresses.get(event.pointerId);
  if (!control) return;
  control.classList.remove("is-pressed");
  activeTapPresses.delete(event.pointerId);
}

function bindEvents() {
  document.addEventListener("pointerdown", triggerTapFeedback, {
    passive: true,
  });
  window.addEventListener("pointerup", releaseTapFeedback, { passive: true });
  window.addEventListener("pointercancel", releaseTapFeedback, {
    passive: true,
  });
  window.addEventListener("blur", () => {
    activeTapPresses.forEach((control) => {
      control.classList.remove("is-pressed");
    });
    activeTapPresses.clear();
  });

  dom.searchBtn?.addEventListener("click", openSearchDialog);
  dom.searchCloseBtn?.addEventListener("click", closeSearchDialog);
  dom.searchDialog?.addEventListener("close", onSearchDialogClosed);
  dom.searchDialog?.addEventListener("click", (event) => {
    if (event.target === dom.searchDialog) closeSearchDialog();
  });
  dom.citySwitchBtn?.addEventListener("click", openCityDialog);
  dom.cityCloseBtn?.addEventListener("click", closeCityDialog);
  dom.cityDialog?.addEventListener("close", onCityDialogClosed);
  dom.cityDialog?.addEventListener("click", (event) => {
    if (event.target === dom.cityDialog) closeCityDialog();
  });
  dom.addCityBtn?.addEventListener("click", () => {
    closeCityDialog();
    openSearchDialog();
  });

  setupCitySwipe();

  dom.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(state.searchTimer);
    const query = dom.searchInput.value.trim();
    if (query.length >= 2) runSearch(query);
  });

  dom.searchInput.addEventListener("input", () => {
    clearTimeout(state.searchTimer);
    const query = dom.searchInput.value.trim();

    if (query.length < 2) {
      state.searchItems = [];
      closeSearch();
      return;
    }

    state.searchTimer = window.setTimeout(
      () => runSearch(query),
      SEARCH_DEBOUNCE_MS
    );
  });

  dom.searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSearch();
      dom.searchInput.blur();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSearch(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSearch(-1);
      return;
    }
    if (event.key === "Enter" && state.searchIndex >= 0) {
      const item = state.searchItems[state.searchIndex];
      if (item) {
        event.preventDefault();
        chooseCity(item);
      }
    }
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest(".search-wrap")) closeSearch();
  });

  dom.searchWrap.addEventListener("focusout", () => {
    window.setTimeout(() => {
      if (!dom.searchWrap.contains(document.activeElement)) closeSearch();
    }, 120);
  });

  dom.locateBtn.addEventListener("click", () => locate());
  dom.emptyLocateBtn.addEventListener("click", () => locate());

  dom.settingsBtn.addEventListener("click", () => openSettings());
  dom.errorSettingsBtn.addEventListener("click", () =>
    openSettings({ focusSource: true })
  );
  dom.settingsCloseBtn.addEventListener("click", closeSettings);
  dom.settingsCancelBtn.addEventListener("click", closeSettings);
  dom.sourceForm.addEventListener("submit", saveSourceForm);
  document.querySelectorAll('input[name="weatherSource"]').forEach((input) => {
    input.addEventListener("change", updateSourceFields);
  });
  dom.settingsDialog.addEventListener("click", (event) => {
    if (event.target === dom.settingsDialog) closeSettings();
  });

  dom.retryBtn.addEventListener("click", () => {
    const city = activeCity();
    if (city) loadWeather(city);
  });
  dom.refreshBtn?.addEventListener("click", refreshActiveWeather);

  dom.themeRadios.forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) setTheme(input.value);
    });
  });

  dom.unitRadios.forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) setUnit(input.value);
    });
  });

  dom.langRadios.forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) setLanguage(input.value);
    });
  });

  colorSchemeMedia.addEventListener?.("change", () => {
    if (state.prefs.theme === "auto") applyTheme();
  });

  window.addEventListener("online", () => {
    rerenderCurrent();
    const city = activeCity();
    if (city) loadWeather(city, { silent: true });
    if (state.cities.some((item) => item.id === "loc")) {
      refreshCurrentLocationName();
    }
  });

  window.addEventListener("offline", () => {
    toast(t("offlineToast"), "warn");
    rerenderCurrent();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    const city = activeCity();
    if (city && Date.now() - state.lastFetchAt > REFRESH_MS) {
      loadWeather(city, { silent: true });
    }
  });

  window.addEventListener("pageshow", (event) => {
    if (!event.persisted || state.loading) return;
    if (Date.now() - state.lastFetchAt > REFRESH_MS) refreshActiveWeather();
  });
}

function startRefreshLoop() {
  clearInterval(state.refreshTimer);
  state.refreshTimer = window.setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (state.loading) return;

    const city = activeCity();
    if (!city) return;
    if (Date.now() - state.lastFetchAt < REFRESH_MS - 1000) return;

    loadWeather(city, { silent: true });
  }, 60 * 1000);
}

/* -------------------------------------------------------------------------- */
/* Init                                                                       */
/* -------------------------------------------------------------------------- */

function init() {
  cacheDom();
  setStaticIcons();
  loadInitialState();
  ensureCities();

  applyLanguage(state.prefs.lang);
  applyTheme();
  syncDisplayControls();
  renderAttribution();

  bindEvents();
  setupInstallPrompt();
  registerServiceWorker();
  startRefreshLoop();

  renderCityTabs();
  if (state.cities.some((city) => city.id === "loc")) {
    refreshCurrentLocationName();
  }

  const city = activeCity();
  if (city) loadWeather(city);
  else showEmpty();

  maybeAutoLocate();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
