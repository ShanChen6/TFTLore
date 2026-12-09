"use client";

import Image from "next/image";
import { useState } from "react";
import type { TierLists } from "@/lib/comp-views";
import Segmented from "../ui/Segmented";

export type IconInfo = { name: string; icon: string; description?: string };

const TIER_STYLE: Record<string, { tile: string; ring: string }> = {
  S: { tile: "from-rose-500 to-red-700 text-white", ring: "border-rose-400/50" },
  A: { tile: "from-orange-400 to-orange-600 text-slate-950", ring: "border-orange-400/50" },
  B: { tile: "from-amber-200 to-yellow-400 text-slate-950", ring: "border-yellow-300/50" },
  C: { tile: "from-lime-300 to-green-500 text-slate-950", ring: "border-lime-300/50" },
};

/** Hàng icon theo hạng S/A/B/C (trang bị meta, Lõi meta). Rê chuột hoặc chạm vào icon để xem tên và mô tả. */
function TierRows({ tiers, info }: { tiers: Record<string, string[]>; info: Record<string, IconInfo> }) {
  const [sel, setSel] = useState<string | null>(null);
  const picked = sel ? info[sel] : null;
  return (
    <div className="space-y-3">
      {Object.keys(TIER_STYLE).map((t) => {
        const ids = (tiers[t] ?? []).filter((id) => info[id]);
        return (
          <section key={t} aria-label={`Hạng ${t}`} className="flex gap-2 sm:gap-3">
            <div
              className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b font-black sm:w-20 ${TIER_STYLE[t].tile}`}
            >
              <span className="text-3xl leading-none sm:text-5xl">{t}</span>
              <span className="mt-1 text-[9px] font-bold tracking-wider uppercase opacity-80 sm:text-[10px]">
                Hạng {t}
              </span>
            </div>
            <ul
              className={`flex min-h-16 min-w-0 flex-1 flex-wrap content-start gap-1.5 rounded-xl border bg-white/[0.02] p-2 sm:gap-2 sm:p-3 ${TIER_STYLE[t].ring}`}
            >
              {ids.length === 0 && <li className="self-center px-2 text-sm text-white/45">Chưa có.</li>}
              {ids.map((id) => (
                <li key={id} className="group relative">
                  <button
                    type="button"
                    aria-label={info[id].name}
                    aria-pressed={sel === id}
                    onClick={() => setSel(sel === id ? null : id)}
                    className={`block rounded-lg p-0.5 transition ${sel === id ? "bg-amber-300/25 ring-2 ring-amber-300" : "hover:bg-white/[0.06]"}`}
                  >
                    <Image
                      src={info[id].icon}
                      alt=""
                      width={48}
                      height={48}
                      className="h-11 w-11 rounded-md sm:h-12 sm:w-12"
                    />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-full left-1/2 z-20 mt-1 hidden -translate-x-1/2 rounded-md border border-white/15 bg-slate-950 px-2 py-1 text-xs font-semibold whitespace-nowrap text-white shadow-lg group-hover:block"
                  >
                    {info[id].name}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {picked && (
        <div
          role="status"
          className="sticky bottom-3 z-10 rounded-xl border border-amber-300/30 bg-slate-950/95 p-3 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <Image src={picked.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{picked.name}</p>
              {picked.description && (
                <p className="mt-0.5 text-xs leading-relaxed whitespace-pre-line text-white/65">{picked.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSel(null)}
              className="rounded-sm border border-white/15 px-2.5 py-1.5 text-xs text-white/70 hover:text-white"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const ITEM_TYPES: { value: string; label: string }[] = [
  { value: "craftables", label: "Trang bị thường" },
  { value: "radiants", label: "Ánh Sáng" },
  { value: "ornns", label: "Tạo Tác" },
  { value: "emblems", label: "Ấn" },
];
const AUG_TIERS = [
  { value: "1", label: "Bạc" },
  { value: "2", label: "Vàng" },
  { value: "3", label: "Kim Cương" },
];
const STAGES = [
  { value: "All", label: "Mọi vòng" },
  { value: "2-1", label: "Vòng 2-1" },
  { value: "3-2", label: "Vòng 3-2" },
  { value: "4-2", label: "Vòng 4-2" },
];

/** Trang bị meta: chọn loại trang bị rồi xem hàng S/A/B/C. */
export function MetaItems({ lists, info }: { lists: TierLists; info: Record<string, IconInfo> }) {
  const types = ITEM_TYPES.filter((t) => lists[t.value]);
  const [type, setType] = useState(types[0]?.value ?? "craftables");
  return (
    <div className="space-y-4">
      <Segmented label="Loại trang bị" value={type} onChange={setType} options={types} />
      <TierRows key={type} tiers={lists[type] ?? {}} info={info} />
    </div>
  );
}

/** Lõi meta: chọn bậc Lõi và vòng xuất hiện rồi xem hàng S/A/B/C. */
export function MetaAugments({ lists, info }: { lists: TierLists; info: Record<string, IconInfo> }) {
  const [tier, setTier] = useState("2");
  const [stage, setStage] = useState("All");
  const key = `${tier}|${stage}`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <Segmented label="Bậc Lõi" value={tier} onChange={setTier} options={AUG_TIERS} />
        <Segmented
          label="Vòng"
          value={stage}
          onChange={setStage}
          options={STAGES.filter((s) => lists[`${tier}|${s.value}`])}
        />
      </div>
      <TierRows key={key} tiers={lists[key] ?? {}} info={info} />
    </div>
  );
}
