import { describe, expect, it } from "vitest";
import { weatherIcon } from "../js/icons.js";

describe("weatherIcon", () => {
  it("adds the animated hook only when requested", () => {
    expect(weatherIcon("sun", 64)).not.toContain("wi-animated");
    expect(weatherIcon("sun", 64, { animated: true })).toContain(
      "wi wi-sun wi-animated"
    );
  });

  it("renders separately animated sun and rain parts", () => {
    const sun = weatherIcon("sun", 64, { animated: true });
    expect(sun).toContain('class="wi-rays"');
    expect(sun).toContain('class="wi-sun-core"');
    expect(sun).toContain('class="wi-sun-glow"');

    const rain = weatherIcon("rain", 64, { animated: true });
    expect(rain.match(/class="wi-drop /g)).toHaveLength(4);
    expect(rain).toContain('class="wi-cloud-main"');
  });

  it("renders multiple particles for snow and thunder", () => {
    expect(weatherIcon("snow").match(/class="wi-flake /g)).toHaveLength(3);
    expect(weatherIcon("thunder")).toContain('class="wi-bolt"');
  });
});
