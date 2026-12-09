"use client";
// Tính đội hình theo Ấn trên trình duyệt, theo hai bước để người dùng không phải chờ:
// 1. Tìm nhanh (worker riêng, khoảng 1 giây): hiện kết quả ngay.
// 2. Tìm kỹ (worker thứ hai, vài giây): chạy ngầm rồi thay vào, lưu vào localStorage để lần sau hiện tức thì.
import { useEffect, useSyncExternalStore } from "react";
import type { SetData } from "@/lib/types";
import type { PlanRequest } from "./plan.worker";

type Raw = Record<string, unknown>;
type Entry = { comps: Raw[]; full: boolean };
export type PlanInput = Omit<PlanRequest, "key" | "set" | "budget">;

/** Đổi khi thuật toán trong lib/comp-engine.mjs đổi, để bỏ kết quả cũ đã lưu. */
const ENGINE_VERSION = 2;
const LS_PREFIX = "tftlore-plan:";
const LS_MAX = 40;

const mem = new Map<string, Entry>();
const listeners = new Set<() => void>();
let version = 0;
const notify = () => {
  version++;
  for (const l of listeners) l();
};

// dấu vân tay dữ liệu mùa: dữ liệu đổi thì kết quả cũ trong localStorage không dùng nữa
const setPrint = new WeakMap<SetData, string>();
function fingerprint(set: SetData) {
  let fp = setPrint.get(set);
  if (!fp) {
    const src = JSON.stringify([
      set.traits.map((t) => [t.id, t.breakpoints]),
      set.champions.map((c) => [c.id, c.cost, c.traits, c.role]),
    ]);
    let h = 5381;
    for (let i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
    fp = `${ENGINE_VERSION}.${(h >>> 0).toString(36)}`;
    setPrint.set(set, fp);
  }
  return fp;
}
const lsKey = (set: SetData, key: string) => `${LS_PREFIX}${fingerprint(set)}:${key}`;
function loadSaved(set: SetData, key: string): Raw[] | null {
  try {
    const v = localStorage.getItem(lsKey(set, key));
    return v ? (JSON.parse(v) as Raw[]) : null;
  } catch {
    return null;
  }
}
function save(set: SetData, key: string, comps: Raw[]) {
  try {
    const k = lsKey(set, key);
    const idx = JSON.parse(localStorage.getItem(`${LS_PREFIX}index`) ?? "[]") as string[];
    const next = [k, ...idx.filter((x) => x !== k)];
    // giữ tối đa LS_MAX tổ hợp gần nhất
    for (const old of next.splice(LS_MAX)) localStorage.removeItem(old);
    localStorage.setItem(k, JSON.stringify(comps));
    localStorage.setItem(`${LS_PREFIX}index`, JSON.stringify(next));
  } catch {
    // hết chỗ hoặc bị chặn: chỉ giữ trong bộ nhớ
  }
}

/** Hàng đợi cho một worker: mỗi lúc một việc, việc yêu cầu sau cùng được làm trước (người dùng đang xem nó). */
function makeQueue(budget: number, onDone: (key: string, comps: Raw[]) => void) {
  let worker: Worker | null = null;
  let busy: string | null = null;
  const waiting: { key: string; msg: PlanRequest }[] = [];
  const pump = () => {
    if (busy || !waiting.length) return;
    const job = waiting.pop()!;
    busy = job.key;
    if (!worker) {
      worker = new Worker(new URL("./plan.worker.ts", import.meta.url));
      worker.onmessage = (e: MessageEvent<{ key: string; comps: Raw[] }>) => {
        busy = null;
        onDone(e.data.key, e.data.comps);
        pump();
      };
    }
    worker.postMessage(job.msg);
  };
  return {
    has: (key: string) => busy === key || waiting.some((j) => j.key === key),
    push(key: string, msg: Omit<PlanRequest, "budget">) {
      const i = waiting.findIndex((j) => j.key === key);
      if (i >= 0) waiting.splice(i, 1);
      waiting.push({ key, msg: { ...msg, budget } });
      pump();
    },
  };
}
const fullSets = new Map<string, SetData>();
const fast = makeQueue(0.3, (key, comps) => {
  if (key.startsWith("warm|")) return;
  // kết quả kỹ có thể đã về trước
  if (!mem.get(key)?.full) {
    mem.set(key, { comps, full: false });
    notify();
  }
});
const full = makeQueue(1, (key, comps) => {
  if (key.startsWith("warm|")) return;
  mem.set(key, { comps, full: true });
  const set = fullSets.get(key);
  if (set) save(set, key, comps);
  notify();
});

function ensure(key: string, input: PlanInput, set: SetData) {
  if (mem.get(key)?.full) return;
  const saved = loadSaved(set, key);
  if (saved) {
    mem.set(key, { comps: saved, full: true });
    notify();
    return;
  }
  const msg = { ...input, key, set };
  if (!mem.has(key) && !fast.has(key)) fast.push(key, msg);
  if (!full.has(key)) {
    fullSets.set(key, set);
    full.push(key, msg);
  }
}

const warmed = new Set<string>();
/** Làm nóng khi mở tab: tải sẵn hai worker và dựng engine (Collab: cho nhóm đang chọn), để lần chọn Ấn đầu tiên không phải chờ. */
export function usePrewarm(set: SetData | null, active: boolean, group?: string[]) {
  const gk = group?.join("+") ?? "";
  useEffect(() => {
    if (!set || !active) return;
    const key = `warm|${gk}`;
    if (warmed.has(key)) return;
    warmed.add(key);
    const msg = { key, set, kind: "warm" as const, traits: [], level: 0, group: gk ? gk.split("+") : [] };
    fast.push(key, msg);
    full.push(key, msg);
  }, [set, active, gk]);
}

/**
 * Kết quả tính theo Ấn cho `key`: comps = null khi đang tìm nhanh, refining = true khi đang tìm kỹ để thay vào.
 */
export function usePlan(key: string | null, input: PlanInput | null, set: SetData | null) {
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => 0,
  );
  useEffect(() => {
    if (key && input && set) ensure(key, input, set);
  }, [key, input, set]);
  const e = key ? mem.get(key) : undefined;
  return { comps: e?.comps ?? null, refining: !!e && !e.full };
}
