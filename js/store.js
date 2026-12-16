/**
 * localStorage helpers with defensive parsing.
 * All keys are namespaced under "skylite.".
 */

const PREFIX = "skylite.";
const GEO_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days
const GEO_VERSION = 2;

const PREF_DEFAULTS = {
  lang: null,
  theme: "auto",
  unit: "c",
  autoLocated: false,
};

const SOURCE_IDS = ["open-meteo", "qweather", "caiyun", "google"];

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

function isCity(value) {
  return (
    value &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    Number.isFinite(value.latitude) &&
    Number.isFinite(value.longitude)
  );
}

function roundCoord(value) {
  return Math.round(value * 100) / 100;
}

export const store = {
  getPrefs() {
    const saved = read("prefs", {});
    if (!saved || typeof saved !== "object") return { ...PREF_DEFAULTS };
    return { ...PREF_DEFAULTS, ...saved };
  },

  savePrefs(prefs) {
    write("prefs", prefs);
  },

  getCities() {
    const saved = read("cities", []);
    return Array.isArray(saved) ? saved.filter(isCity) : [];
  },

  saveCities(cities) {
    write("cities", cities.filter(isCity));
  },

  getActiveId() {
    const id = read("activeId", null);
    return typeof id === "string" ? id : null;
  },

  saveActiveId(id) {
    write("activeId", typeof id === "string" ? id : null);
  },

  getSourceConfig() {
    const saved = read("source", {});
    const id = SOURCE_IDS.includes(saved?.id) ? saved.id : "open-meteo";
    return {
      id,
      qweather: {
        host: cleanString(saved?.qweather?.host),
        key: cleanString(saved?.qweather?.key),
      },
      caiyun: { token: cleanString(saved?.caiyun?.token) },
      google: { key: cleanString(saved?.google?.key) },
    };
  },

  saveSourceConfig(config) {
    const id = SOURCE_IDS.includes(config?.id) ? config.id : "open-meteo";
    write("source", {
      id,
      qweather: {
        host: cleanString(config?.qweather?.host),
        key: cleanString(config?.qweather?.key),
      },
      caiyun: { token: cleanString(config?.caiyun?.token) },
      google: { key: cleanString(config?.google?.key) },
    });
  },

  getGeoCache(lang, latitude, longitude) {
    const cached = read(`geo.${lang}`, null);
    if (!cached || typeof cached !== "object") return null;
    if (cached.version !== GEO_VERSION) return null;
    if (typeof cached.name !== "string") return null;
    if (Date.now() - Number(cached.ts || 0) > GEO_TTL) return null;
    if (roundCoord(cached.lat) !== roundCoord(latitude)) return null;
    if (roundCoord(cached.lon) !== roundCoord(longitude)) return null;
    return {
      name: cached.name,
      district: typeof cached.district === "string" ? cached.district : "",
      city: typeof cached.city === "string" ? cached.city : "",
      admin1: typeof cached.admin1 === "string" ? cached.admin1 : "",
      country: typeof cached.country === "string" ? cached.country : "",
    };
  },

  saveGeoCache(lang, latitude, longitude, info) {
    write(`geo.${lang}`, {
      version: GEO_VERSION,
      lat: roundCoord(latitude),
      lon: roundCoord(longitude),
      name: info.name,
      district: info.district || "",
      city: info.city || "",
      admin1: info.admin1 || "",
      country: info.country || "",
      ts: Date.now(),
    });
  },

  clearGeoCache(lang) {
    remove(`geo.${lang}`);
  },
};
