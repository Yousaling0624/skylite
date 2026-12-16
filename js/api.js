/**
 * Open-Meteo + BigDataCloud API client.
 * No API key required. All requests are client-side and CORS-enabled.
 */

const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const GEOCODE_ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
const REVERSE_ENDPOINT =
  "https://api.bigdatacloud.net/data/reverse-geocode-client";
const PHOTON_REVERSE_ENDPOINT = "https://photon.komoot.io/reverse";
const NOMINATIM_REVERSE_ENDPOINT =
  "https://nominatim.openstreetmap.org/reverse";
const REVERSE_BUDGET_MS = 12000;

export class ApiError extends Error {
  constructor(message, { kind = "unknown", status = 0, cause } = {}) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.cause = cause;
  }
}

export async function fetchJSON(
  url,
  { timeout = 15000, signal, headers, cache = "no-store" } = {}
) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", ...(headers || {}) },
      mode: "cors",
      credentials: "omit",
      cache,
    });

    if (!response.ok) {
      const kind =
        response.status === 429
          ? "rate-limit"
          : response.status === 401 || response.status === 403
            ? "auth"
            : "http";
      throw new ApiError(`HTTP ${response.status}`, {
        kind,
        status: response.status,
      });
    }

    const data = await response.json();

    // The service worker marks cached API responses with this header.
    if (response.headers.get("X-Skylite-Cached") === "1") {
      Object.defineProperty(data, "__cached", {
        value: true,
        enumerable: false,
        configurable: true,
      });
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error && error.name === "AbortError") {
      throw new ApiError(timedOut ? "Request timed out" : "Request aborted", {
        kind: timedOut ? "timeout" : "abort",
        cause: error,
      });
    }
    throw new ApiError("Network error", { kind: "network", cause: error });
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", forwardAbort);
  }
}

/**
 * Search for cities by name.
 * @param {string} query
 * @param {"zh"|"en"} lang
 * @param {AbortSignal} [signal]
 */
export async function searchCities(query, lang, signal) {
  const url = new URL(GEOCODE_ENDPOINT);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", lang === "en" ? "en" : "zh");
  url.searchParams.set("format", "json");

  const data = await fetchJSON(url, { signal, timeout: 12000 });
  const results = Array.isArray(data.results) ? data.results : [];

  return results
    .map((item) => {
      const latitude = Number(item.latitude);
      const longitude = Number(item.longitude);
      const fallbackId = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
      const admin2 = item.admin2 ? String(item.admin2) : "";
      const admin3 = item.admin3 ? String(item.admin3) : "";
      return {
        id: `g:${item.id != null ? item.id : fallbackId}`,
        name: String(item.name || ""),
        admin1: item.admin1 ? String(item.admin1) : "",
        district: admin3,
        city: admin2,
        country: item.country ? String(item.country) : "",
        countryCode: item.country_code ? String(item.country_code) : "",
        latitude,
        longitude,
        timezone: item.timezone ? String(item.timezone) : "auto",
      };
    })
    .filter(
      (item) =>
        item.name &&
        Number.isFinite(item.latitude) &&
        Number.isFinite(item.longitude)
    );
}

/**
 * Fetch current conditions, hourly and daily forecasts.
 * @param {{latitude:number, longitude:number}} city
 * @param {AbortSignal} [signal]
 */
export async function fetchForecast(city, signal) {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set("latitude", Number(city.latitude).toFixed(4));
  url.searchParams.set("longitude", Number(city.longitude).toFixed(4));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "wind_direction_10m",
    ].join(",")
  );
  url.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "apparent_temperature",
      "precipitation_probability",
      "weather_code",
      "wind_speed_10m",
      "relative_humidity_2m",
      "is_day",
    ].join(",")
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "sunrise",
      "sunset",
      "precipitation_probability_max",
      "precipitation_sum",
      "uv_index_max",
      "wind_speed_10m_max",
    ].join(",")
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("timeformat", "unixtime");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  // Open-Meteo rounds current conditions to 15-minute intervals. A
  // minute-scoped cache buster keeps browser/CDN caches from pinning an old
  // condition while the service worker stores all buckets under one key.
  url.searchParams.set("_skylite", String(Math.floor(Date.now() / 60000)));

  return fetchJSON(url, { signal, timeout: 20000 });
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function firstText(...values) {
  for (const value of values) {
    const text = cleanText(value);
    if (text) return text;
  }
  return "";
}

function comparablePlace(value) {
  return value.replace(
    /(?:\s+(?:County|District|City|Town)$|(?:各族)?自治(?:州|县|旗)$|[市区县旗州盟])$/i,
    ""
  );
}

/**
 * Convert a BigDataCloud reverse-geocode payload into the place fields used
 * by SkyLite. Prefer the administrative county/district entry (level 6 in
 * China), because `locality` can also be a street or neighbourhood.
 *
 * @param {Record<string, any>} data
 */
export function parseReverseGeocode(data) {
  if (!data || typeof data !== "object") return null;

  const administrative = Array.isArray(data.localityInfo?.administrative)
    ? data.localityInfo.administrative.filter(
        (item) => item && cleanText(item.name)
      )
    : [];

  const atLevel = (level) =>
    administrative.find((item) => Number(item.adminLevel) === level);

  const locality = cleanText(data.locality);
  const city =
    cleanText(data.city) || cleanText(atLevel(5)?.name);
  const province =
    cleanText(data.principalSubdivision) || cleanText(atLevel(4)?.name);
  const district =
    cleanText(atLevel(6)?.name) ||
    (locality && locality !== city ? locality : "") ||
    cleanText(atLevel(7)?.name);
  const name = district || locality || city || province;

  if (!name) return null;

  return {
    name,
    district,
    city,
    admin1: province,
    country: cleanText(data.countryName),
  };
}

/**
 * Convert a Photon reverse-geocode response. Photon is a CORS-friendly
 * fallback; its `district` can be a street-level district, so county-level
 * entries are preferred whenever they are present.
 *
 * @param {Record<string, any>} data
 */
export function parsePhotonReverse(data) {
  const properties = data?.features?.[0]?.properties;
  if (!properties || typeof properties !== "object") return null;

  const state = firstText(properties.state, properties.province);
  const county = firstText(
    properties.county,
    properties.city_district,
    properties.borough
  );
  const district = firstText(
    county,
    properties.city_district,
    properties.borough,
    properties.district,
    properties.suburb
  );
  const rawCity = firstText(
    properties.city,
    properties.town,
    properties.municipality
  );

  let city = rawCity;
  if (
    county &&
    rawCity &&
    comparablePlace(county) === comparablePlace(rawCity)
  ) {
    city = cleanText(properties.region);
  } else if (!city && properties.region) {
    const region = cleanText(properties.region);
    if (comparablePlace(region) !== comparablePlace(state)) city = region;
  }

  const name = district || city || state;
  if (!name) return null;

  return {
    name,
    district,
    city,
    admin1: state,
    country: cleanText(properties.country),
  };
}

/**
 * Convert an OpenStreetMap Nominatim reverse-geocode payload.
 *
 * @param {Record<string, any>} data
 */
export function parseNominatimReverse(data) {
  const address = data?.address;
  if (!address || typeof address !== "object") return null;

  const state = firstText(address.state, address.province);
  const county = firstText(
    address.city_district,
    address.district,
    address.county,
    address.borough
  );
  const district =
    county ||
    firstText(address.suburb, address.quarter, address.neighbourhood);
  const rawCity = firstText(
    address.city,
    address.municipality,
    address.town
  );
  const region = cleanText(address.region);

  let city = rawCity;
  if (
    county &&
    rawCity &&
    comparablePlace(county) === comparablePlace(rawCity)
  ) {
    if (region && comparablePlace(region) !== comparablePlace(state)) {
      city = region;
    } else {
      city = "";
    }
  } else if (
    !city &&
    region &&
    comparablePlace(region) !== comparablePlace(state)
  ) {
    city = region;
  }

  const name = district || city || state;
  if (!name) return null;

  return {
    name,
    district,
    city,
    admin1: state,
    country: firstText(address.country, data.countryName),
  };
}

let jsonpCounter = 0;

function fetchJSONP(
  url,
  { timeout = 8000, signal, callbackParam = "json_callback" } = {}
) {
  return new Promise((resolve, reject) => {
    const callback = `__skylite_reverse_${Date.now().toString(36)}_${++jsonpCounter}`;
    const script = document.createElement("script");
    let settled = false;
    let timer = 0;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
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

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    const target = new URL(url);
    target.searchParams.set(callbackParam, callback);
    script.src = target.toString();
    script.async = true;
    document.head.append(script);
  });
}

async function reverseFromBigDataCloud(latitude, longitude, lang, timeout) {
  const url = new URL(REVERSE_ENDPOINT);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set(
    "localityLanguage",
    lang === "en" ? "en" : "zh-Hans"
  );
  const data = await fetchJSON(url, { timeout });
  return parseReverseGeocode(data);
}

async function reverseFromPhoton(latitude, longitude, lang, timeout) {
  const url = new URL(PHOTON_REVERSE_ENDPOINT);
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lang", lang === "en" ? "en" : "default");
  const data = await fetchJSON(url, { timeout });
  return parsePhotonReverse(data);
}

async function reverseFromNominatim(latitude, longitude, lang, timeout) {
  const url = new URL(NOMINATIM_REVERSE_ENDPOINT);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", lang === "en" ? "en" : "zh-CN");
  const data = await fetchJSONP(url, { timeout });
  return parseNominatimReverse(data);
}

/**
 * Reverse geocode coordinates into a human-readable place name. Providers are
 * tried in order because public reverse-geocoding services can be slow or
 * unavailable on some networks.
 * @param {number} latitude
 * @param {number} longitude
 * @param {"zh"|"en"} lang
 */
export async function reverseGeocode(latitude, longitude, lang) {
  const deadline = Date.now() + REVERSE_BUDGET_MS;
  const providers = [
    [reverseFromBigDataCloud, 3500],
    [reverseFromNominatim, 6000],
    [reverseFromPhoton, 4500],
  ];

  for (const [provider, preferredTimeout] of providers) {
    const remaining = deadline - Date.now();
    if (remaining < 800) break;
    try {
      const info = await provider(
        latitude,
        longitude,
        lang,
        Math.min(preferredTimeout, remaining)
      );
      if (info) return info;
    } catch {
      /* Try the next provider. */
    }
  }

  return null;
}

/**
 * Promise wrapper around navigator.geolocation.
 * @param {{timeout?: number}} [options]
 */
export function getPosition({ timeout = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(
        new ApiError("Geolocation unsupported", { kind: "geo-unsupported" })
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        let kind = "geo-unavailable";
        if (error.code === error.PERMISSION_DENIED) kind = "geo-denied";
        else if (error.code === error.TIMEOUT) kind = "geo-timeout";
        reject(new ApiError(error.message || "Geolocation error", { kind }));
      },
      {
        enableHighAccuracy: false,
        timeout,
        maximumAge: 10 * 60 * 1000,
      }
    );
  });
}
