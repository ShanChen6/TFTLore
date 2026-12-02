import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import type { ChampionUnlock, SetData, SetIndexEntry } from "./types";

const DATA_DIR = path.join(process.cwd(), "data/sets");
const UNLOCKS_FILE = path.join(process.cwd(), "data/unlocks.json");

/** Mục lục các mùa theo thứ tự thời gian (gồm cả mùa giữa kỳ). */
export const getSetIndex = cache((): SetIndexEntry[] =>
  JSON.parse(readFileSync(path.join(DATA_DIR, "index.json"), "utf8")),
);

/** Điều kiện mở khóa tướng nhập tay: { "<mùa>": { "<apiName tướng>": ChampionUnlock } }. */
const getUnlocks = cache((): Record<string, Record<string, ChampionUnlock>> => {
  const raw = JSON.parse(readFileSync(UNLOCKS_FILE, "utf8"));
  delete raw._note;
  return raw;
});

export const getSet = cache((id: string): SetData | null => {
  if (!getSetIndex().some((s) => s.id === id)) return null;
  const set: SetData = JSON.parse(readFileSync(path.join(DATA_DIR, `set-${id}.json`), "utf8"));
  const unlocks = getUnlocks()[id];
  if (unlocks) {
    for (const c of set.champions) if (unlocks[c.id]) c.unlock = unlocks[c.id];
  }
  return set;
});

/** Mùa đã ra mắt với dữ liệu chính thức (bỏ mùa sơ bộ) – dùng cho thống kê xuyên mùa. */
export function getReleasedSetIndex(): SetIndexEntry[] {
  return getSetIndex().filter((e) => !e.preview);
}

/** Tướng đắt nhất (ưu tiên giá 5) làm ảnh đại diện cho mùa. */
export function coverChampionIcon(set: SetData): string | null {
  const sorted = [...set.champions].sort((a, b) => {
    const score = (c: number) => (c === 5 ? 100 : c);
    return score(b.cost) - score(a.cost);
  });
  return sorted[0]?.icon ?? null;
}
