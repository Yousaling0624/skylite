/**
 * Human-friendly place labels.
 *
 * Administrative suffixes are useful in raw geocoding data but noisy in a
 * compact weather header. Keep the stored names untouched and shorten only
 * what is rendered.
 */

const ETHNIC_GROUPS = [
  "维吾尔",
  "柯尔克孜",
  "乌孜别克",
  "鄂温克",
  "鄂伦春",
  "塔吉克",
  "塔塔尔",
  "哈萨克",
  "达斡尔",
  "俄罗斯",
  "布依",
  "朝鲜",
  "土家",
  "哈尼",
  "傈僳",
  "景颇",
  "拉祜",
  "纳西",
  "仫佬",
  "撒拉",
  "毛南",
  "仡佬",
  "锡伯",
  "阿昌",
  "普米",
  "德昂",
  "保安",
  "裕固",
  "独龙",
  "赫哲",
  "门巴",
  "珞巴",
  "基诺",
  "蒙古",
  "回",
  "藏",
  "苗",
  "彝",
  "壮",
  "满",
  "侗",
  "瑶",
  "白",
  "傣",
  "黎",
  "佤",
  "畲",
  "水",
  "东乡",
  "土",
  "羌",
  "布朗",
  "怒",
  "京",
].sort((a, b) => b.length - a.length);

const CHINA_NAMES = new Set([
  "中国",
  "中华人民共和国",
  "china",
  "people's republic of china",
]);

function shortenOrKeep(base, original) {
  return base.length >= 2 ? base : original;
}

function stripEthnicSuffix(name) {
  let result = name;
  let changed = true;

  while (changed) {
    changed = false;
    for (const group of ETHNIC_GROUPS) {
      const suffixes = [`${group}族`, group];
      const suffix = suffixes.find((candidate) => result.endsWith(candidate));
      if (suffix && result.length - suffix.length >= 2) {
        result = result.slice(0, -suffix.length);
        changed = true;
        break;
      }
    }
  }

  return result;
}

/**
 * Shorten common Chinese administrative names without changing foreign names.
 * Examples: 广西壮族自治区 → 广西, 南宁市 → 南宁, 西乡塘区 → 西乡塘,
 * 陆川县 → 陆川, 延边朝鲜族自治州 → 延边.
 *
 * @param {unknown} value
 */
export function shortPlaceName(value) {
  const original = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!original) return "";

  if (original === "中华人民共和国") return "中国";
  if (!/[\u3400-\u9fff]/.test(original)) {
    const region = original.match(
      /^(Guangxi|Xinjiang|Ningxia|Xizang|Tibet|Nei Mongol|Inner Mongolia)\b.*(?:Zizhiqu|Autonomous Region)$/i
    );
    if (region) {
      const names = {
        guangxi: "Guangxi",
        xinjiang: "Xinjiang",
        ningxia: "Ningxia",
        xizang: "Tibet",
        tibet: "Tibet",
        "nei mongol": "Inner Mongolia",
        "inner mongolia": "Inner Mongolia",
      };
      return names[region[1].toLowerCase()];
    }

    const unit = original.match(
      /^(.+?)\s+(?:Special Administrative Region|Autonomous Prefecture|Autonomous Region|Prefecture|Province|County|District|City)$/i
    );
    return unit ? shortenOrKeep(unit[1], original) : original;
  }

  const autonomousRegion = original.match(
    /^(内蒙古|广西|西藏|宁夏|新疆).*自治区$/
  );
  if (autonomousRegion) return autonomousRegion[1];

  if (original.endsWith("特别行政区")) {
    return shortenOrKeep(original.slice(0, -5), original);
  }

  const autonomousDivision = original.match(/^(.+?)(?:各族)?自治(?:州|县|旗)$/);
  if (autonomousDivision) {
    const base = stripEthnicSuffix(autonomousDivision[1]);
    return shortenOrKeep(base, original);
  }

  if (original.endsWith("自治区")) {
    return shortenOrKeep(original.slice(0, -3), original);
  }

  const suffixes = ["地区", "街道", "省", "市", "盟", "区", "县", "旗"];
  const suffix = suffixes.find((candidate) => original.endsWith(candidate));
  if (suffix) {
    return shortenOrKeep(original.slice(0, -suffix.length), original);
  }

  return original;
}

function isChina(country) {
  return CHINA_NAMES.has(country.toLowerCase());
}

/**
 * Build a compact heading and supporting administrative line for a saved city
 * or a reverse-geocoded location.
 *
 * @param {{
 *   name?: string,
 *   district?: string,
 *   city?: string,
 *   admin1?: string,
 *   country?: string
 * }} place
 */
export function placeLabel(place) {
  const source = place && typeof place === "object" ? place : {};
  const title =
    shortPlaceName(source.name) ||
    shortPlaceName(source.district) ||
    shortPlaceName(source.city) ||
    shortPlaceName(source.admin1);

  const candidates = [
    shortPlaceName(source.district),
    shortPlaceName(source.city),
    shortPlaceName(source.admin1),
  ].filter(Boolean);

  const parts = [];
  for (const candidate of candidates) {
    if (candidate !== title && !parts.includes(candidate)) {
      parts.push(candidate);
    }
  }

  const country = shortPlaceName(source.country);
  if (
    country &&
    country !== title &&
    !parts.includes(country) &&
    (parts.length === 0 || !isChina(country))
  ) {
    parts.push(country);
  }

  return {
    title: title || String(source.name || ""),
    subtitle: parts.join(" · "),
  };
}
