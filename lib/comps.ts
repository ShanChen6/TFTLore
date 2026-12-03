import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { encodeBoard, type Unit } from "./builder";
import type { SetData } from "./types";

/** Dữ liệu sinh bởi scripts/build-comps.mjs (data/comps/set-<id>.json). */
export interface CompEmblem {
  trait: string;
  holder: string;
  item: string | null;
}
export interface CompBase {
  id: string;
  level: number;
  augments: string[];
  units: string[];
  emblems: CompEmblem[];
  traits: { trait: string; count: number; tier: number }[];
  activeNonUnique: number;
  totalCost: number;
}
export interface TraitComp extends CompBase {
  trait: string;
  target: number | null;
  breakpoints: number[];
  poolMembers: number;
}
export interface SmeechComp extends CompBase {
  emblemCount: number;
  trait?: string;
  unlocks: boolean;
}
export interface CompsData {
  setId: string;
  assumptions: { stars: number; excludesUnlockables: boolean; smeech: string | null; smeechNeed: number };
  traitComps: TraitComp[];
  smeechComps: SmeechComp[];
  smeechByTrait: SmeechComp[];
}

export function getComps(setId: string): CompsData | null {
  const file = join(process.cwd(), "data", "comps", `set-${setId}.json`);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8")) as CompsData;
}

/**
 * Liên kết mở đội hình trong Xếp đội hình: tướng rẻ ở hàng trước, tướng đắt ở hàng sau,
 * Ấn gắn sẵn lên tướng giữ.
 */
export function builderHref(set: SetData, comp: CompBase): string {
  const { rows, cols } = set.boardSize;
  const cost = new Map(set.champions.map((c) => [c.id, c.cost]));
  const order = comp.units.slice().sort((a, b) => (cost.get(a) ?? 0) - (cost.get(b) ?? 0));
  const units: Unit[] = order.map((id, i) => {
    const row = Math.min(rows - 1, Math.floor(i / cols));
    const col = i % cols;
    return {
      champion: id,
      pos: row * cols + col,
      stars: 2,
      items: comp.emblems.filter((e) => e.holder === id && e.item).map((e) => e.item!),
    };
  });
  return `/builder?set=${set.setId}&code=${encodeBoard(units)}`;
}
