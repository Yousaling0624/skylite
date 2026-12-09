import { describe, expect, it } from "vitest";
import {
  caiyunSkyconToWmo,
  googleCodeToWmo,
  normalizeCaiyun,
  normalizeQWeather,
  qweatherCodeToWmo,
} from "../js/sources.js";

const CITY = { latitude: 31.23, longitude: 121.47 };

function formatIn(epochSeconds, timeZone, options) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    ...options,
  }).format(new Date(epochSeconds * 1000));
}

function caiyunPayload(overrides = {}) {
  const timezone = overrides.timezone || "Asia/Shanghai";
  const date = overrides.date || "2024-06-01";
  const hour = `${date}T12:00+08:00`;
  const data = {
    status: "ok",
    timezone,
    server_time: Date.parse(`${date}T12:00:00+08:00`) / 1000,
    result: {
      realtime: {
        skycon: "CLEAR_DAY",
        temperature: 26,
        apparent_temperature: 27,
        humidity: 0.5,
        cloudrate: 0.1,
        pressure: 100000,
        wind: { speed: 10, direction: 90 },
        precipitation: { local: { status: "none", intensity: 0 } },
        life_index: { ultraviolet: { index: 5 } },
      },
      daily: {
        temperature: [{ date, max: 30, min: 20 }],
        skycon: [{ date, value: "CLEAR_DAY" }],
        precipitation: [{ date, probability: 0.1, max: 0 }],
        astro: [
          {
            date,
            sunrise: { time: "05:30" },
            sunset: { time: "18:45" },
          },
        ],
        life_index: { ultraviolet: [{ date, index: 6 }] },
        wind: [{ date, max: { speed: 15 } }],
      },
      hourly: {
        temperature: [{ datetime: hour, value: 30 }],
        apparent_temperature: [{ datetime: hour, value: 31 }],
        precipitation: [{ datetime: hour, probability: 0.1 }],
        skycon: [{ datetime: hour, value: "CLEAR_DAY" }],
        wind: [{ datetime: hour, speed: 10 }],
        humidity: [{ datetime: hour, value: 0.5 }],
      },
    },
  };

  return { realtime: data, daily: data, hourly: data };
}

describe("normalizeCaiyun", () => {
  it("returns true UTC instants for sunrise and sunset", () => {
    const data = normalizeCaiyun(caiyunPayload(), CITY);

    expect(data.timezone).toBe("Asia/Shanghai");
    expect(formatIn(data.daily.sunrise[0], data.timezone, {
      hour: "2-digit",
      minute: "2-digit",
    })).toBe("05:30");
    expect(formatIn(data.daily.sunset[0], data.timezone, {
      hour: "2-digit",
      minute: "2-digit",
    })).toBe("18:45");
  });

  it("keeps the daily weekday stable in western time zones", () => {
    const data = normalizeCaiyun(
      caiyunPayload({ timezone: "America/Los_Angeles" }),
      CITY
    );

    expect(formatIn(data.daily.time[0], data.timezone, {
      weekday: "short",
    })).toBe("Sat");
  });

  it("normalizes current and hourly values", () => {
    const data = normalizeCaiyun(caiyunPayload(), CITY);

    expect(data.current.temperature_2m).toBe(26);
    expect(data.current.weather_code).toBe(0);
    expect(data.current.is_day).toBe(1);
    expect(data.hourly.time[0]).toBe(
      Date.parse("2024-06-01T12:00+08:00") / 1000
    );
  });
});

describe("normalizeQWeather", () => {
  const payload = {
    current: {
      temperature: 20,
      feelsLike: 19,
      humidity: 40,
      precipitation: { amount: 0 },
      condition: { code: "100" },
      cloudCover: 10,
      pressure: 1010,
      wind: { speed: 5, direction: { degree: 90 } },
      uvIndex: 3,
      validTime: "2024-06-01T12:00+08:00",
    },
    hourly: {
      hours: [
        {
          forecastTime: "2024-06-01T13:00+08:00",
          temperature: 21,
          feelsLike: 20,
          humidity: 40,
          condition: { code: "100" },
          wind: { speed: 5 },
          precipitation: { probability: 10 },
        },
      ],
    },
    daily: {
      days: [
        {
          forecastStartTime: "2024-06-01T00:00+08:00",
          temperatureMax: 28,
          temperatureMin: 18,
          astro: {
            sunrise: "2024-06-01T05:30+08:00",
            sunset: "2024-06-01T18:45+08:00",
          },
          precipitation: { probability: 20, amount: 0 },
          uvIndexMax: 6,
          daytime: {
            condition: { code: "100" },
            wind: { speed: 8 },
          },
        },
      ],
    },
  };

  it("renders wall-clock times against the UTC zone", () => {
    const data = normalizeQWeather(payload, CITY);

    expect(data.timezone).toBe("UTC");
    expect(formatIn(data.daily.sunrise[0], data.timezone, {
      hour: "2-digit",
      minute: "2-digit",
    })).toBe("05:30");
    expect(formatIn(data.daily.time[0], data.timezone, {
      weekday: "short",
    })).toBe("Sat");
  });
});

describe("provider code mappings", () => {
  it("maps QWeather codes", () => {
    expect(qweatherCodeToWmo(100)).toBe(0);
    expect(qweatherCodeToWmo(999)).toBe(3);
    expect(qweatherCodeToWmo(305)).toBe(61);
  });

  it("maps Caiyun skycons", () => {
    expect(caiyunSkyconToWmo("CLEAR_DAY")).toBe(0);
    expect(caiyunSkyconToWmo("HEAVY_RAIN")).toBe(65);
  });

  it("maps Google conditions, including unknown text", () => {
    expect(googleCodeToWmo("PARTLY_CLOUDY")).toBe(2);
    expect(googleCodeToWmo("HEAVY_RAIN")).toBe(65);
    expect(googleCodeToWmo("THUNDERSTORM")).toBe(95);
    expect(googleCodeToWmo("SOMETHING_NEW")).toBe(3);
  });
});
