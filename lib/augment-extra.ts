import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { championSlugs } from "./champion-builds";
import type { Augment, SetData } from "./types";

/** Đội hình gợi ý cho một Lõi: tên, hạng và 6 tướng chính. */
export interface AugmentComp {
  name: string;
  tier: string;
  units: { id: string; name: string; icon: string; cost: number; href: string }[];
}

export interface AugmentExtra {
  /** Vòng có thể xuất hiện, vd "2-1", "3-2", "4-2". */
  stages: string[];
  comps: AugmentComp[];
}

type Raw = {
  name: string;
  stages?: string[];
  extra?: { apiName?: string; relatedComps?: { name: string; tier: string; units: string[] }[] };
};

const cache = new Map<string, Map<string, Raw> | null>();
function rawFor(setId: string) {
  if (!cache.has(setId)) {
    const file = path.join(process.cwd(), "data", "preview", `doihinhtft-augments-${setId}.json`);
    if (!existsSync(file)) cache.set(setId, null);
    else {
      const list: Raw[] = JSON.parse(readFileSync(file, "utf8")).augments;
      cache.set(setId, new Map(list.filter((a) => a.extra?.apiName).map((a) => [a.extra!.apiName!, a])));
    }
  }
  return cache.get(setId);
}

/** Đường dẫn thân thiện của Lõi: tên không dấu (thêm hậu tố khi trùng tên). */
export function augmentSlugs(augments: Augment[]): Map<string, string> {
  const out = new Map<string, string>();
  const used = new Map<string, number>();
  for (const a of augments) {
    const b =
      a.name
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/\+/g, "-plus")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || a.id.toLowerCase();
    const n = (used.get(b) ?? 0) + 1;
    used.set(b, n);
    out.set(a.id, n === 1 ? b : `${b}-${n}`);
  }
  return out;
}

export function augmentExtras(setId: string, set: SetData): Map<string, AugmentExtra> {
  const raw = rawFor(setId);
  const out = new Map<string, AugmentExtra>();
  if (!raw) return out;
  const slugs = championSlugs(set);
  // Tên tướng trên doihinhtft, vd "Akali (True Damage)" → tướng có Tộc/Hệ tương ứng
  const champByName = (name: string) => {
    const m = /^(.*?)\s*\((.+)\)$/.exec(name.trim());
    const base = (m ? m[1] : name).trim().toLowerCase();
    const same = set.champions.filter((c) => c.name.trim().toLowerCase() === base);
    if (same.length <= 1 || !m) return same[0];
    const hint = m[2].toLowerCase().replace(/\s+/g, "");
    return (
      same.find((c) => c.traits.some((t) => t.toLowerCase().includes(hint))) ??
      same.find((c) => c.id.toLowerCase().includes(hint)) ??
      same[0]
    );
  };
  for (const a of set.augments ?? []) {
    const r = raw.get(a.id);
    if (!r) continue;
    out.set(a.id, {
      stages: r.stages ?? [],
      comps: (r.extra?.relatedComps ?? []).map((c) => ({
        name: c.name,
        tier: c.tier,
        units: c.units
          .map(champByName)
          .filter((x): x is NonNullable<typeof x> => !!x)
          .map((ch) => ({
            id: ch.id,
            name: ch.name,
            icon: ch.icon,
            cost: ch.cost,
            href: `/sets/${setId}/tuong/${slugs.get(ch.id)}`,
          })),
      })),
    });
  }
  return out;
}
