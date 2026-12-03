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
  source: string;
}

type RawRow = { items: string[]; tier: string; avp?: number; top1?: string; games?: string };
type RawChampion = { url?: string; builds?: Record<string, RawRow[]> };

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
    source: raw.url ?? "https://doihinhtft.vn/",
  };
}
