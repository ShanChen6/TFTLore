import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Item, ItemStats, SetData } from "./types";

// Chỉ số và mô tả trang bị bổ sung.
// - Mùa dùng trang bị DA_ (18, 19): data/preview/items-extra-<mùa>.json (`npm run data:items`)
//   + bản dịch data/preview/item-desc-vi.json.
// - Các mùa CommunityDragon cũ: suy ra từ biến của trang bị (AD, AP, AS…).

type Extra = { stats?: ItemStats; desc?: string; recommended?: string[] };

const PREVIEW_DIR = path.join(process.cwd(), "data", "preview");
const readJson = (file: string) => JSON.parse(readFileSync(path.join(PREVIEW_DIR, file), "utf8"));

let viCache: Record<string, string> | null = null;
function translations(): Record<string, string> {
  if (!viCache) viCache = existsSync(path.join(PREVIEW_DIR, "item-desc-vi.json")) ? readJson("item-desc-vi.json") : {};
  return viCache!;
}

function extrasFor(setId: string): Record<string, Extra> | null {
  const file = `items-extra-${setId}.json`;
  return existsSync(path.join(PREVIEW_DIR, file)) ? readJson(file).items : null;
}

/** Dịch mô tả tiếng Anh: tra bảng, riêng câu "The holder gains the X trait." của Ấn thì dịch tự động. */
function translate(desc: string, item: Item): string | null {
  const vi = translations();
  if (vi[desc]) return vi[desc];
  const m = /^The holder gains the .+? trait\.\s*([\s\S]*)$/.exec(desc);
  if (!m) return null;
  const trait = item.name.replace(/^Ấn\s+/, "").trim();
  const rest = m[1] ? vi[m[1]] : "";
  if (rest == null) return null;
  return `Nhận Tộc/Hệ ${trait}.` + (rest ? `\n${rest}` : "");
}

/** Mô tả chỉ là một dòng chỉ số ("+10% Attack Damage") thì bỏ, vì đã hiển thị bằng chip chỉ số. */
const statOnly = (desc: string) => /^\+[\d.]+%?\s[^\n]+$/.test(desc);

/** Mùa CommunityDragon có SMCK tính theo % (từ Mùa 7 trở đi): biến là chỉ số cơ bản. */
function statsFromVariables(set: SetData): Map<string, ItemStats> | null {
  const bf = set.items.find((i) => /_BFSword$/i.test(i.id));
  const ad = bf?.variables?.AD;
  if (typeof ad !== "number" || ad >= 1) return null;
  const out = new Map<string, ItemStats>();
  const num = (v: unknown) => (typeof v === "number" && v !== 0 ? v : undefined);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  for (const i of set.items) {
    const v = i.variables ?? {};
    const s: ItemStats = {};
    const pct = (x: unknown) => (num(x) != null ? round((x as number) * 100) : undefined);
    if (pct(v.AD) != null) s.ad = pct(v.AD);
    if (num(v.AP) != null) s.ap = num(v.AP);
    if (num(v.AS) != null) s.as = num(v.AS);
    if (num(v.CritChance) != null) s.crit = num(v.CritChance);
    if (num(v.Health) != null) s.hp = num(v.Health);
    if (num(v.Armor) != null) s.ar = num(v.Armor);
    if (num(v.MagicResist) != null) s.mr = num(v.MagicResist);
    if (num(v.Mana) != null) s.mana = num(v.Mana);
    if (num(v.ManaRegen) != null) s.manaRegen = num(v.ManaRegen);
    if (pct(v.StatOmnivamp) != null) s.ov = pct(v.StatOmnivamp);
    if (Object.keys(s).length) out.set(i.id, s);
  }
  return out;
}

/** Gắn chỉ số, mô tả tiếng Việt và tướng gợi ý vào trang bị của mùa (sửa tại chỗ). */
export function applyItemExtras(setId: string, set: SetData): void {
  const extras = extrasFor(setId);
  if (extras) {
    for (const item of set.items) {
      const ex = extras[item.id];
      if (!ex) continue;
      if (ex.stats) item.stats = ex.stats;
      if (ex.recommended?.length) item.recommended = ex.recommended;
      if (!item.description && ex.desc && !statOnly(ex.desc)) {
        const vi = translate(ex.desc, item);
        if (vi) item.description = vi;
      }
    }
    return;
  }
  const derived = statsFromVariables(set);
  if (derived) for (const item of set.items) if (derived.has(item.id)) item.stats = derived.get(item.id);
}
