import { afterEach, describe, expect, it, vi } from "vitest";
import {
  parseNominatimReverse,
  parsePhotonReverse,
  parseReverseGeocode,
  reverseGeocode,
} from "../js/api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseReverseGeocode", () => {
  it("prefers the level-6 county or district name", () => {
    const result = parseReverseGeocode({
      city: "南宁市",
      locality: "新竹街道",
      principalSubdivision: "广西壮族自治区",
      countryName: "中华人民共和国",
      localityInfo: {
        administrative: [
          { name: "中华人民共和国", adminLevel: 2 },
          { name: "广西壮族自治区", adminLevel: 4 },
          { name: "南宁市", adminLevel: 5 },
          { name: "青秀区", adminLevel: 6 },
          { name: "新竹街道", adminLevel: 8 },
        ],
      },
    });

    expect(result).toEqual({
      name: "青秀区",
      district: "青秀区",
      city: "南宁市",
      admin1: "广西壮族自治区",
      country: "中华人民共和国",
    });
  });

  it("falls back to locality when no administrative level is supplied", () => {
    const result = parseReverseGeocode({
      city: "玉林市",
      locality: "陆川县",
      principalSubdivision: "广西壮族自治区",
      countryName: "中华人民共和国",
    });

    expect(result.name).toBe("陆川县");
    expect(result.city).toBe("玉林市");
  });

  it("returns null for an empty payload", () => {
    expect(parseReverseGeocode({})).toBeNull();
    expect(parseReverseGeocode(null)).toBeNull();
  });
});

describe("fallback reverse geocoders", () => {
  it("extracts a county and prefecture from Photon", () => {
    const result = parsePhotonReverse({
      features: [
        {
          properties: {
            name: "温泉大道中",
            city: "陆川县",
            county: "陆川县",
            state: "广西壮族自治区",
            country: "中国",
          },
        },
      ],
    });

    expect(result).toEqual({
      name: "陆川县",
      district: "陆川县",
      city: "",
      admin1: "广西壮族自治区",
      country: "中国",
    });
  });

  it("extracts a district, prefecture and province from Nominatim", () => {
    const result = parseNominatimReverse({
      address: {
        city: "陆川县",
        county: "陆川县",
        region: "玉林市",
        state: "广西壮族自治区",
        country: "中国",
      },
    });

    expect(result).toEqual({
      name: "陆川县",
      district: "陆川县",
      city: "玉林市",
      admin1: "广西壮族自治区",
      country: "中国",
    });
  });

  it("keeps the city separate from a city district", () => {
    const result = parseNominatimReverse({
      address: {
        city: "南宁市",
        district: "西乡塘区",
        state: "广西壮族自治区",
        country: "中国",
      },
    });

    expect(result.name).toBe("西乡塘区");
    expect(result.city).toBe("南宁市");
  });

  it("falls back to Photon when BigDataCloud is unreachable", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("blocked"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            features: [
              {
                properties: {
                  district: "西乡塘街道",
                  city: "南宁市",
                  state: "广西壮族自治区",
                  country: "中国",
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await reverseGeocode(22.833, 108.3, "zh");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain(
      "photon.komoot.io/reverse"
    );
    expect(result).toMatchObject({
      name: "西乡塘街道",
      city: "南宁市",
      admin1: "广西壮族自治区",
    });
  });
});
