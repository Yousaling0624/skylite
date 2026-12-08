/**
 * Weather source adapters.
 *
 * Every provider is normalized to the same Open-Meteo-shaped model used by the
 * renderer: °C, km/h, mm and epoch seconds. Weather condition codes are mapped
 * to WMO codes so `describeWeather()` and the inline icons keep working.
 */

import { ApiError, fetchJSON, fetchForecast } from "./api.js";

export const SOURCE_META = {
  "open-meteo": {
    id: "open-meteo",
    name: { zh: "Open-Meteo", en: "Open-Meteo" },
    note: {
      zh: "免费、无需 API Key，默认数据源。",
      en: "Free, no API key required. Default source.",
    },
    url: "https://open-meteo.com/",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
  qweather: {
    id: "qweather",
    name: { zh: "和风天气", en: "QWeather" },
    note: {
      zh: "需要 API Host 与 API Key。",
      en: "Requires an API Host and API key.",
    },
    url: "https://www.qweather.com/",
    console: "https://console.qweather.com/",
  },
  caiyun: {
    id: "caiyun",
    name: { zh: "彩云天气", en: "Caiyun Weather" },
    note: {
      zh: "需要 API Token，通过 JSONP 请求。",
      en: "Requires an API token and uses JSONP.",
    },
    url: "https://www.caiyunapp.com/",
    console: "https://dashboard.caiyunapp.com/",
  },
  google: {
    id: "google",
    name: { zh: "Google 天气", en: "Google Weather" },
    note: {
      zh: "需要 Google Maps Platform API Key，并启用结算。",
      en: "Requires a Google Maps Platform API key with billing enabled.",
    },
    url: "https://developers.google.com/maps/documentation/weather",
    console: "https://console.cloud.google.com/apis/library/weather.googleapis.com",
  },
};

export function sourceName(id, lang = "zh") {
  const meta = SOURCE_META[id] || SOURCE_META["open-meteo"];
  return meta.name[lang === "en" ? "en" : "zh"];
}

export function sourceAttribution(id, lang = "zh") {
  const meta = SOURCE_META[id] || SOURCE_META["open-meteo"];
  const text =
    id === "qweather"
      ? lang === "en"
        ? "QWeather"
        : "和风天气 QWeather"
      : id === "caiyun"
        ? lang === "en"
          ? "Caiyun Weather"
          : "彩云天气 Caiyun"
        : id === "google"
          ? "Google Weather API"
          : "Open-Meteo.com";
  return {
    text,
    url: meta.url,
    note:
      id === "open-meteo"
        ? "CC BY 4.0"
        : id === "google"
          ? lang === "en"
            ? "Powered by Google"
            : "由 Google 提供"
          : "",
  };
}

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

function num(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

function valueOf(value) {
  if (value == null) return NaN;
  if (typeof value === "number" || typeof value === "string") return num(value);
  if (typeof value === "object" && "value" in value) return num(value.value);
  return NaN;
}

/** Provider percentages are sometimes 0–1 and sometimes 0–100. */
function percent(value) {
  const parsed = num(value);
  if (!Number.isFinite(parsed)) return NaN;
  return parsed >= 0 && parsed <= 1 ? parsed * 100 : parsed;
}

function windKmh(speed) {
  const value = valueOf(speed);
  if (!Number.isFinite(value)) return NaN;
  const unit = String(speed?.unit || "").toLowerCase();
  if (unit.includes("m/s") || unit === "mps") return value * 3.6;
  if (unit.includes("mph")) return value * 1.609344;
  if (unit.includes("knot") || unit === "kn") return value * 1.852;
  return value;
}

function tempC(temperature) {
  const value = valueOf(temperature);
  if (!Number.isFinite(value)) return NaN;
  const unit = String(temperature?.unit || "").toUpperCase();
  if (unit.includes("F")) return ((value - 32) * 5) / 9;
  return value;
}

function parseEpoch(value) {
  if (typeof value !== "string" || !value) return NaN;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed / 1000 : NaN;
}

function offsetSeconds(iso) {
  const match = /([+-])(\d{2}):?(\d{2})$/.exec(String(iso || ""));
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 3600 + Number(match[3]) * 60);
}

/**
 * Convert an ISO timestamp to a "wall clock" epoch: the UTC epoch plus the
 * timestamp's own offset. Pair this with `timezone: "UTC"` when a provider does
 * not expose an IANA zone. Each timestamp keeps its own offset, so DST changes
 * inside a forecast are handled correctly.
 */
function wallEpoch(iso) {
  const epoch = parseEpoch(iso);
  if (!Number.isFinite(epoch)) return NaN;
  return epoch + offsetSeconds(iso);
}

function minutesOfDay(hhmm) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ""));
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

const zoneFormatters = new Map();

function zoneFormatter(timeZone) {
  let formatter = zoneFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    zoneFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * UTC offset of an IANA zone at a given instant, in milliseconds.
 * Returns 0 for UTC and for invalid zones so callers always get a number.
 */
function timeZoneOffsetMs(epochMs, timeZone) {
  if (!timeZone || timeZone === "UTC") return 0;

  try {
    const parts = {};
    for (const part of zoneFormatter(timeZone).formatToParts(
      new Date(epochMs)
    )) {
      if (part.type !== "literal") parts[part.type] = part.value;
    }
    const asUTC = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour) % 24,
      Number(parts.minute),
      Number(parts.second)
    );
    return asUTC - epochMs;
  } catch {
    return 0;
  }
}

/**
 * Convert a date plus a local wall-clock time in `timeZone` into a true UTC
 * epoch (seconds). Unlike `wallEpoch()`, the result is an absolute instant, so
 * it can be rendered with the same IANA zone by `Intl.DateTimeFormat`.
 */
function zonedEpoch(dateString, hhmm, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateString || ""));
  const minutes = minutesOfDay(hhmm);
  if (!match || !Number.isFinite(minutes)) return NaN;

  const wallUTC = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Math.floor(minutes / 60),
    minutes % 60
  );

  const offset = timeZoneOffsetMs(wallUTC, timeZone);
  let epoch = wallUTC - offset;
  // Re-check at the resolved instant so DST transitions resolve correctly.
  const adjusted = timeZoneOffsetMs(epoch, timeZone);
  if (adjusted !== offset) epoch = wallUTC - adjusted;
  return epoch / 1000;
}

function pressureHpa(value) {
  const parsed = num(value);
  if (!Number.isFinite(parsed)) return NaN;
  return parsed > 2000 ? parsed / 100 : parsed;
}

function configError(message) {
  return new ApiError(message, { kind: "config" });
}

/* -------------------------------------------------------------------------- */
/* QWeather (和风天气)                                                        */
/* -------------------------------------------------------------------------- */

const QWEATHER_WMO = {
  100: 0,
  101: 2,
  102: 1,
  103: 2,
  104: 3,
  150: 0,
  151: 2,
  152: 1,
  153: 2,
  300: 80,
  301: 82,
  302: 95,
  303: 95,
  304: 96,
  305: 61,
  306: 63,
  307: 65,
  308: 65,
  309: 51,
  310: 65,
  311: 65,
  312: 65,
  313: 66,
  314: 63,
  315: 65,
  316: 65,
  317: 65,
  318: 65,
  399: 61,
  400: 71,
  401: 73,
  402: 75,
  403: 75,
  404: 66,
  405: 66,
  406: 66,
  407: 85,
  408: 73,
  409: 75,
  410: 75,
  499: 71,
  500: 45,
  501: 45,
  502: 45,
  503: 45,
  504: 45,
  507: 45,
  508: 45,
  509: 48,
  510: 48,
  511: 45,
  512: 45,
  513: 45,
  514: 48,
  515: 48,
  900: 0,
  901: 0,
  999: 3,
};

export function qweatherCodeToWmo(code) {
  const parsed = num(code);
  if (!Number.isFinite(parsed)) return 3;
  if (QWEATHER_WMO[parsed] != null) return QWEATHER_WMO[parsed];
  if (parsed >= 200 && parsed < 300) return 3;
  if (parsed >= 300 && parsed < 400) return 61;
  if (parsed >= 400 && parsed < 500) return 71;
  if (parsed >= 500 && parsed < 600) return 45;
  if (parsed >= 900 && parsed < 1000) return 0;
  return 3;
}

function qweatherIsNight(code) {
  const parsed = num(code);
  return Number.isFinite(parsed) && parsed >= 150 && parsed <= 153;
}

export function normalizeQWeatherHost(value) {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .toLowerCase();
}

export function isValidQWeatherHost(value) {
  const host = normalizeQWeatherHost(value);
  return /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(
    host
  );
}

function assertQWeatherPayload(data) {
  if (!data || typeof data !== "object") {
    throw new ApiError("Empty QWeather response", { kind: "source" });
  }
  const code = data.code != null ? String(data.code) : "";
  if (code && code !== "200") {
    const kind =
      code === "401" || code === "403"
        ? "auth"
        : code === "429"
          ? "rate-limit"
          : "http";
    throw new ApiError(`QWeather ${code}`, {
      kind,
      status: Number(code) || 0,
    });
  }
  if (data.error) {
    throw new ApiError(String(data.error.message || "QWeather error"), {
      kind: "auth",
    });
  }
}

function isDayIso(iso, ranges, code) {
  const key = String(iso || "").slice(0, 10);
  const range = ranges.get(key);
  const epoch = wallEpoch(iso);
  if (
    range &&
    Number.isFinite(range.sunrise) &&
    Number.isFinite(range.sunset) &&
    Number.isFinite(epoch)
  ) {
    return epoch >= range.sunrise && epoch < range.sunset;
  }
  return !qweatherIsNight(code);
}

export function normalizeQWeather(payload, _city) {
  const current = payload?.current || {};
  const hours = Array.isArray(payload?.hourly?.hours)
    ? payload.hourly.hours
    : [];
  const days = Array.isArray(payload?.daily?.days) ? payload.daily.days : [];

  if (!hours.length && !days.length) {
    throw new ApiError("QWeather returned no forecast", { kind: "source" });
  }

  const ranges = new Map();
  days.forEach((day) => {
    const key = String(day?.forecastStartTime || "").slice(0, 10);
    if (!key) return;
    ranges.set(key, {
      sunrise: wallEpoch(day?.astro?.sunrise),
      sunset: wallEpoch(day?.astro?.sunset),
    });
  });

  const nowIso =
    current.validTime ||
    current.obsTime ||
    hours[0]?.forecastTime ||
    new Date().toISOString();
  const now = wallEpoch(nowIso);

  const currentOut = {
    time: Number.isFinite(now) ? now : Date.now() / 1000,
    temperature_2m: tempC(current.temperature),
    apparent_temperature: tempC(current.feelsLike),
    relative_humidity_2m: percent(current.humidity),
    is_day: isDayIso(nowIso, ranges, current.condition?.code) ? 1 : 0,
    precipitation: valueOf(current.precipitation?.amount),
    weather_code: qweatherCodeToWmo(current.condition?.code),
    cloud_cover: percent(current.cloudCover),
    pressure_msl: valueOf(current.pressure),
    wind_speed_10m: windKmh(current.wind?.speed),
    wind_direction_10m: num(current.wind?.direction?.degree),
    uv_index: num(current.uvIndex),
  };

  const hourly = {
    time: hours.map((hour) => wallEpoch(hour?.forecastTime)),
    temperature_2m: hours.map((hour) => tempC(hour?.temperature)),
    apparent_temperature: hours.map((hour) => tempC(hour?.feelsLike)),
    precipitation_probability: hours.map((hour) =>
      percent(hour?.precipitation?.probability)
    ),
    weather_code: hours.map((hour) =>
      qweatherCodeToWmo(hour?.condition?.code)
    ),
    wind_speed_10m: hours.map((hour) => windKmh(hour?.wind?.speed)),
    relative_humidity_2m: hours.map((hour) => percent(hour?.humidity)),
    is_day: hours.map((hour) =>
      isDayIso(hour?.forecastTime, ranges, hour?.condition?.code) ? 1 : 0
    ),
  };

  const daily = {
    time: days.map((day) => wallEpoch(day?.forecastStartTime)),
    weather_code: days.map((day) =>
      qweatherCodeToWmo(
        day?.daytime?.condition?.code ?? day?.condition?.code
      )
    ),
    temperature_2m_max: days.map((day) => tempC(day?.temperatureMax)),
    temperature_2m_min: days.map((day) => tempC(day?.temperatureMin)),
    sunrise: days.map((day) => wallEpoch(day?.astro?.sunrise)),
    sunset: days.map((day) => wallEpoch(day?.astro?.sunset)),
    precipitation_probability_max: days.map((day) =>
      percent(day?.precipitation?.probability)
    ),
    precipitation_sum: days.map((day) =>
      valueOf(day?.precipitation?.amount)
    ),
    uv_index_max: days.map((day) => num(day?.uvIndexMax)),
    wind_speed_10m_max: days.map((day) =>
      windKmh(day?.daytime?.wind?.speed)
    ),
  };

  return {
    source: "qweather",
    timezone: "UTC",
    current: currentOut,
    hourly,
    daily,
    attribution: Array.isArray(current.metadata?.attributions)
      ? current.metadata.attributions
      : [],
  };
}

async function fetchQWeather(city, config, lang, signal) {
  const host = normalizeQWeatherHost(config?.host);
  const key = String(config?.key || "").trim();

  if (!host || !key) throw configError("QWeather credentials missing");
  if (!isValidQWeatherHost(host)) {
    throw configError("Invalid QWeather API host");
  }

  const params = new URLSearchParams({
    key,
    localTime: "true",
    lang: lang === "en" ? "en" : "zh",
  });
  const latitude = Number(city.latitude).toFixed(2);
  const longitude = Number(city.longitude).toFixed(2);
  const base = `https://${host}/weather/v1`;
  const options = { signal, timeout: 20000 };

  const [current, hourly, daily] = await Promise.all([
    fetchJSON(`${base}/current/${latitude}/${longitude}?${params}`, options),
    fetchJSON(
      `${base}/hourly/${latitude}/${longitude}?hours=24&${params}`,
      options
    ),
    fetchJSON(
      `${base}/daily/${latitude}/${longitude}?days=7&${params}`,
      options
    ),
  ]);

  [current, hourly, daily].forEach(assertQWeatherPayload);
  return normalizeQWeather({ current, hourly, daily }, city);
}

/* -------------------------------------------------------------------------- */
/* Caiyun (彩云天气)                                                          */
/* -------------------------------------------------------------------------- */

const CAIYUN_WMO = {
  CLEAR_DAY: 0,
  CLEAR_NIGHT: 0,
  PARTLY_CLOUDY_DAY: 2,
  PARTLY_CLOUDY_NIGHT: 2,
  CLOUDY: 3,
  LIGHT_HAZE: 45,
  MODERATE_HAZE: 45,
  HEAVY_HAZE: 45,
  LIGHT_RAIN: 61,
  MODERATE_RAIN: 63,
  HEAVY_RAIN: 65,
  STORM_RAIN: 82,
  FOG: 45,
  LIGHT_SNOW: 71,
  MODERATE_SNOW: 73,
  HEAVY_SNOW: 75,
  STORM_SNOW: 75,
  DUST: 45,
  SAND: 45,
  WIND: 3,
};

export function caiyunSkyconToWmo(skycon) {
  return CAIYUN_WMO[String(skycon || "").toUpperCase()] ?? 3;
}

export function caiyunIsDay(skycon) {
  return !String(skycon || "").toUpperCase().endsWith("_NIGHT");
}

function assertCaiyunPayload(data) {
  if (!data || data.status === "failed") {
    const message = String(data?.error || "Caiyun request failed");
    const kind = /rate limit|too many/i.test(message)
      ? "rate-limit"
      : /token|auth|key|permission/i.test(message)
        ? "auth"
        : "source";
    throw new ApiError(message, { kind });
  }
  if (!data.result) {
    throw new ApiError("Empty Caiyun response", { kind: "source" });
  }
}

function byDate(list) {
  return new Map(
    (Array.isArray(list) ? list : [])
      .filter((item) => item && typeof item.date === "string")
      .map((item) => [item.date, item])
  );
}

function byDateTime(list) {
  return new Map(
    (Array.isArray(list) ? list : [])
      .filter((item) => item && typeof item.datetime === "string")
      .map((item) => [item.datetime, item])
  );
}

function dailyProbability(value) {
  const parsed = num(value);
  if (!Number.isFinite(parsed)) return NaN;
  return parsed >= 0 && parsed <= 1 ? parsed * 100 : parsed;
}

function sunEvent(date, hhmm, timeZone) {
  return zonedEpoch(date, hhmm, timeZone);
}

export function normalizeCaiyun(payload, _city) {
  const realtime = payload?.realtime?.result?.realtime || {};
  const dailySrc = payload?.daily?.result?.daily || {};
  const hourlySrc = payload?.hourly?.result?.hourly || {};
  const timezone =
    payload?.realtime?.timezone ||
    payload?.daily?.timezone ||
    payload?.hourly?.timezone ||
    "Asia/Shanghai";

  const dates = (
    Array.isArray(dailySrc.temperature)
      ? dailySrc.temperature
      : Array.isArray(dailySrc.skycon)
        ? dailySrc.skycon
        : []
  )
    .map((item) => item?.date)
    .filter(Boolean);

  const tempMap = byDate(dailySrc.temperature);
  const skyMap = byDate(dailySrc.skycon);
  const precipMap = byDate(dailySrc.precipitation);
  const astroMap = byDate(dailySrc.astro);
  const uvMap = byDate(dailySrc.life_index?.ultraviolet);
  const windMap = byDate(dailySrc.wind);

  const daily = {
    // Noon in the provider's zone keeps the weekday stable in every time zone.
    time: dates.map((date) => zonedEpoch(date, "12:00", timezone)),
    weather_code: dates.map((date) =>
      caiyunSkyconToWmo(skyMap.get(date)?.value)
    ),
    temperature_2m_max: dates.map((date) => num(tempMap.get(date)?.max)),
    temperature_2m_min: dates.map((date) => num(tempMap.get(date)?.min)),
    sunrise: dates.map((date) =>
      sunEvent(date, astroMap.get(date)?.sunrise?.time, timezone)
    ),
    sunset: dates.map((date) =>
      sunEvent(date, astroMap.get(date)?.sunset?.time, timezone)
    ),
    precipitation_probability_max: dates.map((date) =>
      dailyProbability(precipMap.get(date)?.probability)
    ),
    precipitation_sum: dates.map((date) => num(precipMap.get(date)?.max)),
    uv_index_max: dates.map((date) => num(uvMap.get(date)?.index)),
    wind_speed_10m_max: dates.map((date) =>
      num(windMap.get(date)?.max?.speed)
    ),
  };

  const hourlyTimes = (
    Array.isArray(hourlySrc.temperature)
      ? hourlySrc.temperature
      : Array.isArray(hourlySrc.skycon)
        ? hourlySrc.skycon
        : []
  )
    .map((item) => item?.datetime)
    .filter(Boolean);

  const hourlyTemp = byDateTime(hourlySrc.temperature);
  const hourlyApparent = byDateTime(hourlySrc.apparent_temperature);
  const hourlyPrecip = byDateTime(hourlySrc.precipitation);
  const hourlySky = byDateTime(hourlySrc.skycon);
  const hourlyWind = byDateTime(hourlySrc.wind);
  const hourlyHumidity = byDateTime(hourlySrc.humidity);

  const hourly = {
    time: hourlyTimes.map((datetime) => parseEpoch(datetime)),
    temperature_2m: hourlyTimes.map((datetime) =>
      num(hourlyTemp.get(datetime)?.value)
    ),
    apparent_temperature: hourlyTimes.map((datetime) =>
      num(hourlyApparent.get(datetime)?.value)
    ),
    precipitation_probability: hourlyTimes.map((datetime) =>
      num(hourlyPrecip.get(datetime)?.probability)
    ),
    weather_code: hourlyTimes.map((datetime) =>
      caiyunSkyconToWmo(hourlySky.get(datetime)?.value)
    ),
    wind_speed_10m: hourlyTimes.map((datetime) =>
      num(hourlyWind.get(datetime)?.speed)
    ),
    relative_humidity_2m: hourlyTimes.map((datetime) =>
      percent(hourlyHumidity.get(datetime)?.value)
    ),
    is_day: hourlyTimes.map((datetime) =>
      caiyunIsDay(hourlySky.get(datetime)?.value) ? 1 : 0
    ),
  };

  const current = {
    time: num(payload?.realtime?.server_time) || Date.now() / 1000,
    temperature_2m: num(realtime.temperature),
    apparent_temperature: num(realtime.apparent_temperature),
    relative_humidity_2m: percent(realtime.humidity),
    is_day: caiyunIsDay(realtime.skycon) ? 1 : 0,
    precipitation:
      realtime.precipitation?.local?.status === "none"
        ? 0
        : num(realtime.precipitation?.local?.intensity),
    weather_code: caiyunSkyconToWmo(realtime.skycon),
    cloud_cover: percent(realtime.cloudrate),
    pressure_msl: pressureHpa(realtime.pressure),
    wind_speed_10m: num(realtime.wind?.speed),
    wind_direction_10m: num(realtime.wind?.direction),
    uv_index: num(realtime.life_index?.ultraviolet?.index),
  };

  return {
    source: "caiyun",
    timezone,
    current,
    hourly,
    daily,
  };
}

let jsonpCounter = 0;

function fetchJSONP(url, { timeout = 15000, signal } = {}) {
  return new Promise((resolve, reject) => {
    const callback = `__skylite_jsonp_${Date.now().toString(36)}_${++jsonpCounter}`;
    const script = document.createElement("script");
    let settled = false;
    let timer = 0;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      // Keep a no-op in place briefly: a script that is already in flight may
      // still call the callback after the request was aborted.
      window[callback] = () => {};
      setTimeout(() => {
        try {
          delete window[callback];
        } catch {
          /* ignore */
        }
      }, 5000);
      script.remove();
      if (signal) signal.removeEventListener("abort", onAbort);
    };

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn(value);
    };

    const onAbort = () =>
      finish(reject, new ApiError("Request aborted", { kind: "abort" }));

    window[callback] = (data) => finish(resolve, data);
    script.onerror = () =>
      finish(reject, new ApiError("Network error", { kind: "network" }));

    timer = setTimeout(() => {
      finish(reject, new ApiError("Request timed out", { kind: "timeout" }));
    }, timeout);

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    const target = new URL(url);
    target.searchParams.set("callback", callback);
    script.src = target.toString();
    script.async = true;
    document.head.append(script);
  });
}

async function fetchCaiyun(city, config, lang, signal) {
  const token = String(config?.token || "").trim();
  if (!token) throw configError("Caiyun token missing");

  const latitude = Number(city.latitude).toFixed(4);
  const longitude = Number(city.longitude).toFixed(4);
  const base = `https://api.caiyunapp.com/v2.6/${encodeURIComponent(
    token
  )}/${longitude},${latitude}`;
  const langParam = lang === "en" ? "en_US" : "zh_CN";
  const options = { signal, timeout: 20000 };

  // Use the combined endpoint: Caiyun's free tier rate-limits parallel calls,
  // and this returns realtime + hourly + daily in a single request.
  const data = await fetchJSONP(
    `${base}/weather.jsonp?dailysteps=7&hourlysteps=24&lang=${langParam}`,
    options
  );
  assertCaiyunPayload(data);
  return normalizeCaiyun({ realtime: data, daily: data, hourly: data }, city);
}

/* -------------------------------------------------------------------------- */
/* Google Maps Platform Weather API                                           */
/* -------------------------------------------------------------------------- */

const GOOGLE_WMO = {
  CLEAR: 0,
  MOSTLY_CLEAR: 1,
  PARTLY_CLOUDY: 2,
  MOSTLY_CLOUDY: 3,
  CLOUDY: 3,
  OVERCAST: 3,
  WINDY: 3,
  FOG: 45,
  HAZE: 45,
  SMOKE: 45,
  DUST: 45,
  SAND: 45,
  LIGHT_DRIZZLE: 51,
  DRIZZLE: 51,
  LIGHT_RAIN: 61,
  LIGHT_RAIN_SHOWERS: 61,
  CHANCE_OF_SHOWERS: 61,
  SCATTERED_SHOWERS: 61,
  RAIN_SHOWERS: 61,
  SHOWERS: 61,
  LIGHT_TO_MODERATE_RAIN: 63,
  MODERATE_RAIN: 63,
  RAIN: 63,
  MODERATE_TO_HEAVY_RAIN: 65,
  HEAVY_RAIN: 65,
  HEAVY_RAIN_SHOWERS: 65,
  FREEZING_RAIN: 66,
  LIGHT_SLEET: 66,
  SLEET: 66,
  MIXED_RAIN_AND_SNOW: 66,
  RAIN_AND_SNOW: 66,
  LIGHT_SNOW: 71,
  LIGHT_SNOW_SHOWERS: 71,
  SNOW: 71,
  MODERATE_SNOW: 73,
  SNOW_SHOWERS: 73,
  HEAVY_SNOW: 75,
  HEAVY_SNOW_SHOWERS: 75,
  BLIZZARD: 75,
  THUNDERSTORM: 95,
  THUNDERSTORMS: 95,
  STORM: 95,
  HAIL: 96,
  ICE_PELLETS: 96,
};

export function googleCodeToWmo(type) {
  const key = String(type || "").toUpperCase();
  if (GOOGLE_WMO[key] != null) return GOOGLE_WMO[key];
  if (key.includes("THUNDER") || key.includes("STORM")) return 95;
  if (key.includes("HAIL")) return 96;
  if (key.includes("SLEET") || (key.includes("RAIN") && key.includes("SNOW"))) {
    return 66;
  }
  if (key.includes("FREEZING")) return 66;
  if (key.includes("SNOW") || key.includes("BLIZZARD") || key.includes("FLURR")) {
    if (key.includes("HEAVY")) return 75;
    if (key.includes("MODERATE")) return 73;
    return 71;
  }
  if (key.includes("DRIZZLE")) return 51;
  if (key.includes("RAIN") || key.includes("SHOWER")) {
    if (key.includes("HEAVY")) return 65;
    if (key.includes("MODERATE")) return 63;
    return 61;
  }
  if (
    key.includes("FOG") ||
    key.includes("HAZE") ||
    key.includes("SMOKE") ||
    key.includes("DUST") ||
    key.includes("SAND")
  ) {
    return 45;
  }
  if (key.includes("PARTLY")) return 2;
  if (key.includes("MOSTLY_CLEAR")) return 1;
  if (
    key.includes("CLOUD") ||
    key.includes("OVERCAST") ||
    key.includes("WINDY")
  ) {
    return 3;
  }
  if (key === "CLEAR") return 0;
  return 3;
}

function googleUv(day) {
  const values = [
    num(day?.daytimeForecast?.uvIndex),
    num(day?.nighttimeForecast?.uvIndex),
  ].filter(Number.isFinite);
  return values.length ? Math.max(...values) : NaN;
}

function googleProbability(day) {
  const values = [
    num(day?.daytimeForecast?.precipitation?.probability?.percent),
    num(day?.nighttimeForecast?.precipitation?.probability?.percent),
  ].filter(Number.isFinite);
  return values.length ? Math.max(...values) : NaN;
}

function googleQpf(forecast) {
  return num(forecast?.precipitation?.qpf?.quantity);
}

function googleDailyTime(day) {
  const interval = parseEpoch(day?.interval?.startTime);
  if (Number.isFinite(interval)) return interval;
  const display = day?.displayDate;
  if (display && Number.isFinite(display.year)) {
    return Date.UTC(display.year, display.month - 1, display.day, 12) / 1000;
  }
  return NaN;
}

function googleWindMax(day) {
  const values = [
    num(day?.daytimeForecast?.wind?.speed?.value),
    num(day?.nighttimeForecast?.wind?.speed?.value),
  ].filter(Number.isFinite);
  return values.length ? Math.max(...values) : NaN;
}

function googlePrecipSum(day) {
  const values = [
    googleQpf(day?.daytimeForecast),
    googleQpf(day?.nighttimeForecast),
  ].filter(Number.isFinite);
  return values.length ? values.reduce((sum, value) => sum + value, 0) : NaN;
}

export function normalizeGoogle(payload, _city) {
  const currentSrc = payload?.current || {};
  const days = Array.isArray(payload?.daily?.forecastDays)
    ? payload.daily.forecastDays
    : [];
  const hours = Array.isArray(payload?.hourly?.forecastHours)
    ? payload.hourly.forecastHours
    : [];
  const timezone =
    currentSrc.timeZone?.id ||
    payload?.daily?.timeZone?.id ||
    payload?.hourly?.timeZone?.id ||
    "UTC";

  const current = {
    time: parseEpoch(currentSrc.currentTime) || Date.now() / 1000,
    temperature_2m: num(currentSrc.temperature?.degrees),
    apparent_temperature: num(currentSrc.feelsLikeTemperature?.degrees),
    relative_humidity_2m: num(currentSrc.relativeHumidity),
    is_day: currentSrc.isDaytime ? 1 : 0,
    precipitation: num(currentSrc.precipitation?.qpf?.quantity),
    weather_code: googleCodeToWmo(currentSrc.weatherCondition?.type),
    cloud_cover: num(currentSrc.cloudCover),
    pressure_msl: num(currentSrc.airPressure?.meanSeaLevelMillibars),
    wind_speed_10m: num(currentSrc.wind?.speed?.value),
    wind_direction_10m: num(currentSrc.wind?.direction?.degrees),
    uv_index: num(currentSrc.uvIndex),
  };

  const daily = {
    time: days.map((day) => googleDailyTime(day)),
    weather_code: days.map((day) =>
      googleCodeToWmo(day?.daytimeForecast?.weatherCondition?.type)
    ),
    temperature_2m_max: days.map((day) =>
      num(day?.maxTemperature?.degrees)
    ),
    temperature_2m_min: days.map((day) =>
      num(day?.minTemperature?.degrees)
    ),
    sunrise: days.map((day) => parseEpoch(day?.sunEvents?.sunriseTime)),
    sunset: days.map((day) => parseEpoch(day?.sunEvents?.sunsetTime)),
    precipitation_probability_max: days.map((day) => googleProbability(day)),
    precipitation_sum: days.map((day) => googlePrecipSum(day)),
    uv_index_max: days.map((day) => googleUv(day)),
    wind_speed_10m_max: days.map((day) => googleWindMax(day)),
  };

  const hourly = {
    time: hours.map((hour) => parseEpoch(hour?.interval?.startTime)),
    temperature_2m: hours.map((hour) => num(hour?.temperature?.degrees)),
    apparent_temperature: hours.map((hour) =>
      num(hour?.feelsLikeTemperature?.degrees)
    ),
    precipitation_probability: hours.map((hour) =>
      num(hour?.precipitation?.probability?.percent)
    ),
    weather_code: hours.map((hour) =>
      googleCodeToWmo(hour?.weatherCondition?.type)
    ),
    wind_speed_10m: hours.map((hour) => num(hour?.wind?.speed?.value)),
    relative_humidity_2m: hours.map((hour) => num(hour?.relativeHumidity)),
    is_day: hours.map((hour) => (hour?.isDaytime ? 1 : 0)),
  };

  return {
    source: "google",
    timezone,
    current,
    hourly,
    daily,
  };
}

async function fetchGoogle(city, config, lang, signal) {
  const key = String(config?.key || "").trim();
  if (!key) throw configError("Google API key missing");

  const params = new URLSearchParams({
    key,
    "location.latitude": Number(city.latitude).toFixed(4),
    "location.longitude": Number(city.longitude).toFixed(4),
    unitsSystem: "METRIC",
  });
  const base = "https://weather.googleapis.com/v1";
  const options = { signal, timeout: 20000 };

  try {
    const [current, daily, hourly] = await Promise.all([
      fetchJSON(`${base}/currentConditions:lookup?${params}`, options),
      fetchJSON(
        `${base}/forecast/days:lookup?${params}&days=7&pageSize=7`,
        options
      ),
      fetchJSON(
        `${base}/forecast/hours:lookup?${params}&hours=24&pageSize=24`,
        options
      ),
    ]);
    return normalizeGoogle({ current, daily, hourly }, city);
  } catch (error) {
    if (
      error instanceof ApiError &&
      [400, 401, 403].includes(error.status)
    ) {
      throw new ApiError(error.message, {
        kind: "config",
        status: error.status,
        cause: error,
      });
    }
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/* Registry                                                                   */
/* -------------------------------------------------------------------------- */

export async function fetchWeather(
  city,
  { source, lang = "zh", signal } = {}
) {
  const id = source?.id || "open-meteo";

  if (id === "qweather") {
    return fetchQWeather(city, source.qweather, lang, signal);
  }
  if (id === "caiyun") {
    return fetchCaiyun(city, source.caiyun, lang, signal);
  }
  if (id === "google") {
    return fetchGoogle(city, source.google, lang, signal);
  }

  const data = await fetchForecast(city, signal);
  data.source = "open-meteo";
  return data;
}
