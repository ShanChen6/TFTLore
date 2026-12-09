import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Champion, Item, SetData } from "./types";

/** Một bộ 3 trang bị kèm thống kê (hạng trung bình, tỷ lệ Top 1, số trận). */
export interface BuildRow {
  items: { id: string; name: string; icon: string }[];
  tier: string;
  avgPlace: number | null;
  top1: string | null;
  games: string | null;
}

export interface ChampionBuilds {
  best: BuildRow[];
  radiant: BuildRow[];
  artifact: BuildRow[];
  emblem: BuildRow[];
  /** Trang bị Ánh Sáng nên ưu tiên, suy ra từ các bộ trang bị mạnh nhất. */
  radiantPicks: { id: string; name: string; icon: string; from: string }[];
}

type RawRow = { items: string[]; tier: string; avp?: number; top1?: string; games?: string };
type RawChampion = { builds?: Record<string, RawRow[]> };

const cache = new Map<string, Record<string, RawChampion> | null>();
function rawFor(setId: string) {
  if (!cache.has(setId)) {
    const file = path.join(process.cwd(), "data", "preview", `doihinhtft-${setId}.json`);
    cache.set(setId, existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).champions : null);
  }
  return cache.get(setId);
}

/** Đường dẫn thân thiện của tướng: tên không dấu, viết thường (thêm hậu tố khi trùng tên). */
export function championSlugs(set: SetData): Map<string, string> {
  const base = (c: Champion) =>
    c.name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const out = new Map<string, string>();
  const used = new Map<string, number>();
  for (const c of set.champions) {
    const b = base(c) || c.id.toLowerCase();
    const n = (used.get(b) ?? 0) + 1;
    used.set(b, n);
    out.set(c.id, n === 1 ? b : `${b}-${n}`);
  }
  return out;
}

export function getChampionBuilds(setId: string, set: SetData, champId: string): ChampionBuilds | null {
  const raw = rawFor(setId)?.[champId];
  if (!raw?.builds) return null;
  const byName = new Map<string, Item>(set.items.map((i) => [i.name.trim(), i]));
  const toRow = (r: RawRow): BuildRow | null => {
    const items = r.items.map((n) => byName.get(n.trim()));
    if (items.some((i) => !i)) return null;
    return {
      items: items.map((i) => ({ id: i!.id, name: i!.name.trim(), icon: i!.icon })),
      tier: r.tier,
      avgPlace: r.avp ?? null,
      top1: r.top1 ?? null,
      games: r.games ?? null,
    };
  };
  const rows = (k: string) => (raw.builds?.[k] ?? []).map(toRow).filter((r): r is BuildRow => !!r);

  const best = rows("best");
  const isRadiant = (r: BuildRow) => r.items.some((i) => /radiant/i.test(i.id));
  const radiant = [...rows("radiant"), ...best.filter(isRadiant)];

  // Trang bị Ánh Sáng: lấy phiên bản Ánh Sáng của các món xuất hiện nhiều nhất trong bộ mạnh nhất
  const count = new Map<string, number>();
  for (const r of best)
    for (const i of r.items) if (!/radiant/i.test(i.id)) count.set(i.name, (count.get(i.name) ?? 0) + 1);
  const radiantPicks = [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => ({ base: name, item: byName.get(`${name} Ánh Sáng`) }))
    .filter((x): x is { base: string; item: Item } => !!x.item)
    .map(({ base, item }) => ({ id: item.id, name: item.name.trim(), icon: item.icon, from: base }));

  return {
    best: best.filter((r) => !isRadiant(r)),
    radiant,
    artifact: rows("artifact"),
    emblem: rows("emblem"),
    radiantPicks,
  };
}

/** Tướng hợp với một trang bị: thống kê theo các bộ trang bị đã chơi. */
export interface ItemPick {
  champId: string;
  /** Hạng trung bình (gia quyền theo số trận) của các bộ có trang bị này. */
  avgPlace: number | null;
  games: number;
}

const gamesOf = (g?: string) => Number(String(g ?? "").replace(/[.,\s]/g, "")) || 0;

/**
 * Tướng nên cầm từng trang bị, suy ra ngược từ bộ trang bị của từng tướng (doihinhtft):
 * trang bị Tạo Tác lấy từ nhóm "artifact", trang bị khác từ nhóm "best". Mỗi trang bị giữ tối đa `limit` tướng,
 * xếp theo hạng trung bình (bỏ tướng quá ít trận khi đã có đủ tướng đông trận).
 */
export function getItemPicks(setId: string, set: SetData, limit = 5): Map<string, ItemPick[]> {
  const raw = rawFor(setId);
  const out = new Map<string, ItemPick[]>();
  if (!raw) return out;
  const byName = new Map<string, Item>(set.items.map((i) => [i.name.trim(), i]));
  const acc = new Map<string, Map<string, { w: number; g: number }>>();
  for (const [champId, c] of Object.entries(raw)) {
    for (const [kind, rows] of Object.entries(c.builds ?? {})) {
      for (const r of rows) {
        const g = Math.max(1, gamesOf(r.games));
        for (const name of new Set(r.items.map((n) => n.trim()))) {
          const item = byName.get(name);
          if (!item) continue;
          const artifact = /Artifact/i.test(item.id);
          if (artifact ? kind !== "artifact" && kind !== "best" : kind !== "best") continue;
          const perItem = acc.get(item.id) ?? new Map();
          const cur = perItem.get(champId) ?? { w: 0, g: 0 };
          if (typeof r.avp === "number") cur.w += r.avp * g;
          cur.g += g;
          perItem.set(champId, cur);
          acc.set(item.id, perItem);
        }
      }
    }
  }
  for (const [itemId, perItem] of acc) {
    const list = [...perItem.entries()].map(([champId, { w, g }]) => ({
      champId,
      avgPlace: w ? Math.round((w / g) * 100) / 100 : null,
      games: g,
    }));
    const maxGames = Math.max(...list.map((p) => p.games));
    // Bỏ các bộ quá ít trận (dưới 10% bộ đông nhất) nếu vẫn còn đủ tướng.
    const solid = list.filter((p) => p.games >= Math.max(20, maxGames * 0.1));
    const pool = solid.length >= Math.min(3, list.length) ? solid : list;
    pool.sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9) || b.games - a.games);
    out.set(itemId, pool.slice(0, limit));
  }
  return out;
}
