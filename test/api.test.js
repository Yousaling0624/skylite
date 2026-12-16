import { describe, expect, it } from "vitest";
import { parseReverseGeocode } from "../js/api.js";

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
