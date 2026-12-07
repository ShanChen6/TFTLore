import "server-only";
import { getChampionBuilds } from "./champion-builds";
import { abilityHtml } from "./format";
import type { SetData } from "./types";
import { thumb } from "./ui";
import { championLine } from "./board-lines.mjs";

/** Thông tin tướng cho thẻ hover và đề xuất trang bị trong Đội hình đề xuất (truyền xuống client). */
export interface ChampInfo {
  id: string;
  name: string;
  icon: string;
  splash: string | null;
  cost: number;
  role: string | null;
  /** Hàng đứng: front = hàng 1–2, back = hàng 3–4. */
  line: "front" | "back";
  traits: { name: string; icon: string }[];
  ability: { name: string; html: string; mana: string | null };
  /** Bộ trang bị mạnh nhất (3 món). */
  items: { id: string; name: string; icon: string }[];
  /** Bộ trang bị có Ấn mạnh nhất (gồm Ấn đề xuất). */
  emblemBuild: { id: string; name: string; icon: string }[];
  unlock: string | null;
}

export function getChampInfo(set: SetData): Record<string, ChampInfo> {
  const trait = new Map(set.traits.map((t) => [t.id, t]));
  const out: Record<string, ChampInfo> = {};
  for (const c of set.champions) {
    const b = getChampionBuilds(String(set.setId), set, c.id);
    const mana = (c.stats as { mana?: { initial: number | null; max: number | null } } | undefined)?.mana;
    out[c.id] = {
      id: c.id,
      name: c.name,
      icon: thumb(c.icon),
      splash: c.splash ?? null,
      cost: c.cost,
      role: c.role ?? null,
      line: championLine(c),
      traits: c.traits
        .map((t) => trait.get(t))
        .filter((t) => !!t)
        .map((t) => ({ name: t.name, icon: t.icon })),
      ability: {
        name: c.ability?.name ?? "",
        html: c.ability?.description ? abilityHtml(c) : "",
        mana: mana?.max ? `${mana.initial ?? 0}/${mana.max}` : null,
      },
      items: b?.best[0]?.items ?? [],
      emblemBuild: b?.emblem[0]?.items ?? [],
      unlock: c.unlock?.condition ?? null,
    };
  }
  return out;
}
