/// <reference lib="webworker" />
// Tính đội hình cho tổ hợp nhiều Ấn ngay trên trình duyệt (không chặn giao diện).
import { createEngine, withCollab } from "@/lib/comp-engine.mjs";
import type { SetData } from "@/lib/types";

export type PlanRequest = {
  key: string;
  set: SetData;
  kind: "smeech" | "ladder" | "collab" | "warm";
  traits: string[];
  level: number;
  /** Collab: nhóm tướng của trận, hướng đồ, tướng chủ lực Collab. */
  group?: string[];
  dmg?: string | null;
  carry?: string | null;
  /** Smeech: tướng người chơi đang có, bắt buộc nằm trong lõi. */
  units?: string[];
  /** 1 = tìm kỹ, nhỏ hơn = tìm nhanh (xem createEngine). */
  budget?: number;
};

const engines = new Map<number, ReturnType<typeof createEngine>>();
// Collab: mỗi nhóm một engine (tướng trong nhóm mang thêm Tộc/Hệ Collab)
const collabEngines = new Map<string, ReturnType<typeof createEngine>>();
const unlocksOf = (set: SetData) => Object.fromEntries(set.champions.filter((c) => c.unlock).map((c) => [c.id, true]));

self.onmessage = (e: MessageEvent<PlanRequest>) => {
  const { key, set, kind, traits, level, group = [], dmg = null, carry = null, units = [], budget = 1 } = e.data;
  // làm nóng: tải sẵn worker và dựng engine trước khi người dùng chọn Ấn
  if (kind === "warm") {
    if (!engines.has(budget)) engines.set(budget, createEngine(set, unlocksOf(set), { budget }));
    if (group.length) {
      const ek = `${group.join("+")}@${budget}`;
      if (!collabEngines.has(ek))
        collabEngines.set(ek, createEngine(withCollab(set, group), unlocksOf(set), { budget }));
    }
    (self as unknown as Worker).postMessage({ key, comps: [] });
    return;
  }
  if (kind === "collab") {
    const gk = group.join("+");
    const ek = `${gk}@${budget}`;
    if (!collabEngines.has(ek)) collabEngines.set(ek, createEngine(withCollab(set, group), unlocksOf(set), { budget }));
    const comp = collabEngines.get(ek)!.collabPlan(group, gk, carry ? null : dmg, carry, traits);
    (self as unknown as Worker).postMessage({ key, comps: [comp] });
    return;
  }
  if (!engines.has(budget)) engines.set(budget, createEngine(set, unlocksOf(set), { budget }));
  const engine = engines.get(budget)!;
  // Thứ Hạng Tộc Hệ: hai hướng (mốc cao, tối ưu Jazz)
  const comps =
    kind === "smeech"
      ? [engine.smeechPlan(traits, units)]
      : [engine.ladderPlan(traits, level, "high"), engine.ladderPlan(traits, level, "jazz")];
  (self as unknown as Worker).postMessage({ key, comps });
};
