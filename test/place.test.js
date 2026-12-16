import { describe, expect, it } from "vitest";
import { placeLabel, shortPlaceName } from "../js/place.js";

describe("shortPlaceName", () => {
  it("shortens Chinese administrative divisions", () => {
    expect(shortPlaceName("广西壮族自治区")).toBe("广西");
    expect(shortPlaceName("内蒙古自治区")).toBe("内蒙古");
    expect(shortPlaceName("北京市")).toBe("北京");
    expect(shortPlaceName("南宁市")).toBe("南宁");
    expect(shortPlaceName("西乡塘区")).toBe("西乡塘");
    expect(shortPlaceName("陆川县")).toBe("陆川");
    expect(shortPlaceName("西乡塘街道")).toBe("西乡塘");
    expect(shortPlaceName("延边朝鲜族自治州")).toBe("延边");
    expect(shortPlaceName("隆林各族自治县")).toBe("隆林");
    expect(shortPlaceName("巴马瑶族自治县")).toBe("巴马");
  });

  it("normalizes the country name and preserves foreign places", () => {
    expect(shortPlaceName("中华人民共和国")).toBe("中国");
    expect(shortPlaceName("China")).toBe("China");
    expect(shortPlaceName("New York")).toBe("New York");
    expect(shortPlaceName(" Île-de-France  ")).toBe("Île-de-France");
    expect(shortPlaceName("Xixiangtang District")).toBe("Xixiangtang");
    expect(shortPlaceName("Guangxi Zhuangzu Zizhiqu")).toBe("Guangxi");
  });
});

describe("placeLabel", () => {
  it("shows district, city and province for a reverse-geocoded location", () => {
    expect(
      placeLabel({
        name: "西乡塘区",
        city: "南宁市",
        admin1: "广西壮族自治区",
        country: "中华人民共和国",
      })
    ).toEqual({
      title: "西乡塘",
      subtitle: "南宁 · 广西",
    });
  });

  it("shows a searched county with its city and province", () => {
    expect(
      placeLabel({
        name: "陆川县",
        city: "玉林市",
        admin1: "广西壮族自治区",
        country: "中国",
      })
    ).toEqual({
      title: "陆川",
      subtitle: "玉林 · 广西",
    });
  });

  it("avoids repeating municipality names", () => {
    expect(
      placeLabel({
        name: "东城区",
        city: "北京市",
        admin1: "北京市",
        country: "中国",
      })
    ).toEqual({
      title: "东城",
      subtitle: "北京",
    });
  });

  it("keeps the country when no smaller region is available", () => {
    expect(
      placeLabel({
        name: "北京",
        admin1: "北京市",
        country: "中国",
      })
    ).toEqual({
      title: "北京",
      subtitle: "中国",
    });
  });

  it("uses the same compact hierarchy in English", () => {
    expect(
      placeLabel({
        name: "Xixiangtang",
        city: "Nanning",
        admin1: "Guangxi Zhuangzu Zizhiqu",
        country: "China",
      })
    ).toEqual({
      title: "Xixiangtang",
      subtitle: "Nanning · Guangxi",
    });
  });
});
