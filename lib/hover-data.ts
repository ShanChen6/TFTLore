import "server-only";
import { getChampInfo, type ChampInfo } from "./champ-info";
import { formatTrait, itemHtml } from "./format";
import type { ItemStats, SetData } from "./types";

/** Dữ liệu cho thẻ hover (tướng, trang bị, Lõi, Tộc/Hệ) của một mùa: JSON tĩnh, tải ở lần rê chuột đầu tiên. */
export interface HoverData {
  champs: Record<string, ChampInfo>;
  items: Record<
    string,
    {
      name: string;
      icon: string;
      html: string;
      stats?: ItemStats;
      parts: { name: string; icon: string }[];
      unique: boolean;
    }
  >;
  augments: Record<string, { name: string; icon: string; text: string; rarity: 1 | 2 | 3 | null }>;
  traits: Record<
    string,
    {
      name: string;
      icon: string;
      intro: string;
      rows: { count: number; html: string }[];
      champs: { id: string; name: string; icon: string; cost: number }[];
    }
  >;
}

export function buildHoverData(set: SetData): HoverData {
  const itemById = new Map(set.items.map((i) => [i.id, i]));
  const champs = getChampInfo(set);
  return {
    champs,
    items: Object.fromEntries(
      set.items.map((i) => [
        i.id,
        {
          name: i.name,
          icon: i.icon,
          html: itemHtml(i),
          stats: i.stats,
          unique: i.isUnique,
          parts: i.components
            .map((c) => itemById.get(c))
            .filter((c) => !!c)
            .map((c) => ({ name: c.name, icon: c.icon })),
        },
      ]),
    ),
    augments: Object.fromEntries(
      (set.augments ?? []).map((a) => [
        a.id,
        { name: a.name, icon: a.icon, text: a.description, rarity: a.rarity ?? null },
      ]),
    ),
    traits: Object.fromEntries(
      set.traits.map((t) => {
        const f = formatTrait(t);
        return [
          t.id,
          {
            name: t.name,
            icon: t.icon,
            intro: f.introHtml,
            rows: t.breakpoints.map((b, i) => ({ count: b.count, html: f.effectsHtml[i] ?? "" })),
            champs: set.champions
              .filter((c) => c.traits.includes(t.id))
              .sort((a, b) => a.cost - b.cost)
              .map((c) => ({ id: c.id, name: c.name, icon: champs[c.id]?.icon ?? c.icon, cost: c.cost })),
          },
        ];
      }),
    ),
  };
}
