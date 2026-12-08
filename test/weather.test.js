import { beforeAll, describe, expect, it } from "vitest";
import { setLang } from "../js/i18n.js";
import {
  compassDirection,
  describeWeather,
  uvLevel,
} from "../js/weather.js";

describe("describeWeather", () => {
  it("switches clear skies to a moon icon at night", () => {
    expect(describeWeather(0, false, "en")).toEqual({
      label: "Clear sky",
      icon: "moon",
      sky: "clear-night",
    });
  });

  it("uses the partly-cloudy variants by day", () => {
    expect(describeWeather(2, true, "zh").icon).toBe("partly-day");
    expect(describeWeather(2, false, "zh").icon).toBe("partly-night");
  });

  it("falls back to a cloud icon for unknown codes", () => {
    expect(describeWeather(1234, true, "en").icon).toBe("cloud");
  });
});

describe("compassDirection", () => {
  it("rounds to the nearest 16-wind direction", () => {
    expect(compassDirection(0, "en")).toBe("N");
    expect(compassDirection(90, "en")).toBe("E");
    expect(compassDirection(225, "zh")).toBe("西南风");
  });

  it("returns a placeholder for missing data", () => {
    expect(compassDirection(NaN, "en")).toBe("--");
  });
});

describe("uvLevel", () => {
  beforeAll(() => setLang("en"));

  it("maps UV values to risk labels", () => {
    expect(uvLevel(1, "en")).toBe("Low");
    expect(uvLevel(5, "en")).toBe("Moderate");
    expect(uvLevel(7, "en")).toBe("High");
    expect(uvLevel(9, "en")).toBe("Very high");
    expect(uvLevel(12, "en")).toBe("Extreme");
  });

  it("returns an empty label without a value", () => {
    expect(uvLevel(NaN, "en")).toBe("");
  });
});
