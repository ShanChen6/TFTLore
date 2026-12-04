/**
 * Mô tả Tộc/Hệ tiếng Việt thu thập từ doihinhtft.vn (data/preview/doihinhtft-traits-<set>.json).
 * Ký hiệu chỉ số {hp}, {ap}… đổi sang %i:scaleXX% để lib/format.ts hiển thị nhãn chỉ số;
 * hiệu ứng từng mốc ghép vào mô tả dạng <row>…</row> (formatTrait tách ra theo mốc).
 */
import { existsSync, readFileSync } from "node:fs";

const STAT = {
  ad: "scaleAD",
  ap: "scaleAP",
  armor: "scaleArmor",
  mr: "scaleMR",
  hp: "scaleHealth",
  as: "scaleAS",
  damageamp: "scaleDA",
  crit: "scaleCrit",
  critdmg: "scaleCritMult",
  dura: "scaleDurability",
  manaregen: "scaleManaRegen",
  omnivamp: "scaleSV",
};
const decode = (s) => s.replace(/&amp;/g, "&");
const stat = (s) =>
  decode(s)
    // "{hp}100" -> "100 {hp}": số đứng trước nhãn chỉ số như trong mô tả kỹ năng
    .replace(/((?:\{[a-z]+\})+)\s*(\d+(?:[.,]\d+)?%?)/g, "$2 $1")
    .replace(/\{([a-z]+)\}/g, (m, k) => (STAT[k] ? `%i:${STAT[k]}%` : m));

export function loadTraitText(file) {
  if (!existsSync(file)) return new Map();
  const raw = JSON.parse(readFileSync(file, "utf8"));
  return new Map(Object.entries(raw).map(([name, v]) => [decode(name).toLowerCase(), v]));
}

/** Gắn mô tả vào một Tộc/Hệ đã có id, tên và breakpoints (khớp theo tên tiếng Việt và số mốc). */
export function applyTraitText(trait, texts) {
  const src = texts.get(trait.name.toLowerCase());
  if (!src) return trait;
  const byCount = new Map((src.breakpoints ?? []).map((b) => [b.count, b.effect]));
  const rows = trait.breakpoints.map((b) => byCount.get(b.count) ?? "");
  const hasRows = rows.some(Boolean);
  const description = [stat(src.description ?? ""), ...(hasRows ? rows.map((r) => `<row>${stat(r)}</row>`) : [])]
    .filter((x, i) => i > 0 || x)
    .join("");
  return { ...trait, description };
}
