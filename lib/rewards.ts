import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Một phần thưởng: chữ, icon, số lượng (vd "×2") và nhãn phụ (vd "2 sao"). */
export interface RewardEntry {
  text: string;
  icon?: string;
  name?: string;
  qty?: string;
  tag?: string;
  /** Dòng phụ dưới chữ, vd "5 điểm" của Cấp Phấn Khích. */
  sub?: string;
  /** Nhiều phần thưởng trong một ô; chuỗi thường là chữ nối như "hoặc". */
  items?: (RewardEntry | string)[];
}
export type RewardCell = string | RewardEntry;

export interface RewardTable {
  caption: string;
  badge?: string;
  columns: string[];
  rows: RewardCell[][];
}

export interface RewardSection {
  id: string;
  tab: { label: string; sub?: string; icon?: string };
  title: string;
  subtitle?: string;
  icon?: string;
  intro?: string;
  tables: RewardTable[];
  notes?: string[];
}

/** Bảng phần thưởng các cơ chế của mùa (data/preview/coachingtft-rewards-<set>.json), null nếu chưa có. */
export function getRewards(setId: string): RewardSection[] | null {
  const file = path.join(
    process.cwd(),
    "data",
    "preview",
    `coachingtft-rewards-${setId}.json`,
  );
  if (!existsSync(file)) return null;
  const sections: RewardSection[] =
    JSON.parse(readFileSync(file, "utf8")).sections ?? [];
  return sections.length ? sections : null;
}
