/// <reference lib="webworker" />
// Tính đội hình cho tổ hợp nhiều Ấn ngay trên trình duyệt (không chặn giao diện).
import { createEngine } from "@/lib/comp-engine.mjs";
import type { SetData } from "@/lib/types";

export type PlanRequest = { key: string; set: SetData; kind: "smeech" | "ladder"; traits: string[]; level: number };

let engine: ReturnType<typeof createEngine> | null = null;

self.onmessage = (e: MessageEvent<PlanRequest>) => {
  const { key, set, kind, traits, level } = e.data;
  if (!engine) {
    const unlocks = Object.fromEntries(set.champions.filter((c) => c.unlock).map((c) => [c.id, true]));
    engine = createEngine(set, unlocks);
  }
  // Thứ Hạng Tộc Hệ: hai hướng (mốc cao, tối ưu Jazz)
  const comps =
    kind === "smeech"
      ? [engine.smeechPlan(traits)]
      : [engine.ladderPlan(traits, level, "high"), engine.ladderPlan(traits, level, "jazz")];
  (self as unknown as Worker).postMessage({ key, comps });
};
