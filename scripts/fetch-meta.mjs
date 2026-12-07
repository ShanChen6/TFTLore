#!/usr/bin/env node
/**
 * Lấy toàn bộ đội hình trong tier list của mùa hiện hành và lưu ở data/meta/set-<id>.json.
 * Chỉ lấy dữ liệu đội hình: tướng, vị trí, sao, trang bị, Ấn, Lõi Nâng Cấp, hạng, tướng đầu trận, tướng lên cấp,
 * trang bị ưu tiên, build thay thế. Không lấy phần mẹo viết tay.
 * Chạy hằng tuần bằng GitHub Actions (.github/workflows/meta.yml), hoặc tay: `npm run data:meta [setId]`.
 *
 * - Mùa mới chưa có đội hình nào: giữ nguyên file cũ, không ghi gì.
 * - Tướng, trang bị, Lõi chưa có trong data/sets/set-<id>.json: bỏ qua phần đó.
 * - Chỉ ghi file khi nội dung đổi, để không sinh commit thừa.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine } from "../lib/comp-engine.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const siteTs = readFileSync(join(ROOT, "lib/site.ts"), "utf8");
const setId = process.argv[2] ?? /CURRENT_SET_ID\s*=\s*"([^"]+)"/.exec(siteTs)?.[1];
if (!setId) throw new Error("Không đọc được CURRENT_SET_ID trong lib/site.ts");

const setFile = join(ROOT, `data/sets/set-${setId}.json`);
if (!existsSync(setFile)) {
  console.log(`Chưa có dữ liệu mùa ${setId}, bỏ qua.`);
  process.exit(0);
}
const set = JSON.parse(readFileSync(setFile, "utf8"));
const unlocksFile = join(ROOT, "data/unlocks.json");
const unlocks = existsSync(unlocksFile) ? (JSON.parse(readFileSync(unlocksFile, "utf8"))[setId] ?? {}) : {};

// X: đội hình tình huống (cần Lõi hoặc điều kiện riêng)
const TIER_RANK = { S: 0, A: 1, B: 2, C: 3, X: 4 };
const API = `https://tftacademy.com/api/tierlist/comps?set=${encodeURIComponent(setId)}`;

const res = await fetch(API, { headers: { "User-Agent": "Mozilla/5.0 (TFTLore meta)", Accept: "application/json" } });
if (!res.ok) throw new Error(`Tải tier list thất bại: HTTP ${res.status}`);
const guides = (await res.json()).guides ?? [];

const champById = new Map(set.champions.map((c) => [c.id, c]));
const itemIds = new Set(set.items.map((i) => i.id));
const augIds = new Set((set.augments ?? []).map((a) => a.id));
const { describe, extras, emblemItem } = createEngine(set, unlocks);
const traitOfEmblem = new Map([...emblemItem].map(([t, i]) => [i, t]));

const top = guides
  .filter((g) => g.isPublic !== false && g.tier in TIER_RANK && g.finalComp?.length)
  .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || (a.displayIndex ?? 999) - (b.displayIndex ?? 999));
if (!top.length) {
  console.log(`Chưa có đội hình nào cho mùa ${setId}, giữ nguyên dữ liệu cũ.`);
  process.exit(0);
}

const unitIds = (list) => (list ?? []).map((u) => u.apiName).filter((id) => champById.has(id));
const unitsWithItems = (list) =>
  (list ?? [])
    .filter((u) => champById.has(u.apiName))
    .map((u) => ({ id: u.apiName, stars: u.stars ?? 2, items: (u.items ?? []).filter((i) => itemIds.has(i)) }));
// tướng thay vào khi lên cấp / bàn tối đa: kèm tướng bị thay (TFT_Flex_Lv9 = ô trống khi lên cấp 9)
const swaps = (list) =>
  (list ?? [])
    .filter((u) => champById.has(u.apiName))
    .map((u) => ({
      id: u.apiName,
      replaces: (u.predecessors ?? []).filter((p) => champById.has(p)),
      level: (u.predecessors ?? []).map((p) => /^TFT_Flex_Lv(\d+)$/.exec(p)?.[1]).find(Boolean) ?? null,
    }));

const comps = top.map((g) => {
  const board = g.finalComp
    .filter((u) => champById.has(u.apiName))
    .map((u) => ({
      id: u.apiName,
      pos: u.boardIndex,
      stars: u.stars ?? 2,
      items: (u.items ?? []).filter((i) => itemIds.has(i)),
    }));
  // Ấn trên tướng → tính vào Tộc/Hệ như trong game
  const emblems = board.flatMap((u) =>
    u.items.filter((i) => traitOfEmblem.has(i)).map((i) => ({ trait: traitOfEmblem.get(i), holder: u.id })),
  );
  const unique = [...new Map(board.map((u) => [u.id, champById.get(u.id)])).values()];
  const d = describe(unique, emblems);
  const ex = extras(unique, null);
  const main = champById.has(g.mainChampion?.apiName) ? g.mainChampion.apiName : ex.carry;
  return {
    id: `meta-${g.compSlug ?? g.id}`,
    title: g.title,
    tier: g.tier,
    style: g.style ?? null,
    difficulty: g.difficulty ?? null,
    level: board.length,
    augments: (g.augments ?? []).map((a) => a.apiName).filter((a) => augIds.has(a)),
    ...d,
    units: board.map((u) => u.id).filter((id, i, a) => a.indexOf(id) === i),
    carry: main,
    tank: ex.tank,
    early: unitIds(g.earlyComp),
    earlyBoard: unitsWithItems(g.earlyComp),
    levelUp: swaps(g.levelUpUnits),
    maxCap: swaps(g.maxCap),
    itemPriority: (g.carousel ?? []).map((i) => i.apiName).filter((i) => itemIds.has(i)),
    altBuilds: unitsWithItems(g.altBuilds),
    augmentTypes: g.augmentTypes ?? [],
    displayIndex: g.displayIndex ?? null,
    flex: [],
    positions: Object.fromEntries(board.map((u) => [u.id, u.pos])),
    board,
    updated: g.updated ?? null,
  };
});

const out = { setId, count: comps.length, comps };
const file = join(ROOT, `data/meta/set-${setId}.json`);
const text = JSON.stringify(out, null, 1) + "\n";
if (existsSync(file) && readFileSync(file, "utf8") === text) {
  console.log("Không có thay đổi.");
} else {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(`✔ ${comps.length} đội hình meta → ${file}`);
}
for (const c of comps)
  console.log(`  [${c.tier}] ${c.title}: ${c.board.map((u) => champById.get(u.id).name).join(", ")}`);
