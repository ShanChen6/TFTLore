"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import SearchInput from "../ui/SearchInput";
import { IconClose, IconPlus } from "../ui/icons";
import type { BuilderAugment } from "@/lib/builder";

export const AUGMENT_SLOTS = 3;

const RARITY: Record<number, { label: string; ring: string; text: string }> = {
  1: { label: "Bạc", ring: "border-slate-300/60", text: "text-slate-200" },
  2: { label: "Vàng", ring: "border-amber-300/70", text: "text-amber-200" },
  3: { label: "Kim Cương", ring: "border-fuchsia-300/70", text: "text-fuchsia-200" },
};

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

/** Ba ô Lõi Nâng Cấp của đội hình (Giai đoạn 2-1, 3-2, 4-2). */
export default function AugmentPanel({
  augments,
  value,
  onChange,
}: {
  augments: BuilderAugment[];
  /** Mảng dài AUGMENT_SLOTS, ô trống là "". */
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const byId = useMemo(() => new Map(augments.map((a) => [a.id, a])), [augments]);
  const [slot, setSlot] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState(0);

  const q = normalize(query.trim());
  const list = augments
    .filter((a) => !rarity || a.rarity === rarity)
    .filter((a) => !q || normalize(a.name).includes(q))
    .filter((a) => !value.includes(a.id));

  const pick = (id: string) => {
    if (slot === null) return;
    const next = [...value];
    next[slot] = id;
    onChange(next);
    // chuyển sang ô trống kế tiếp nếu còn
    const empty = next.findIndex((v) => !v);
    setSlot(empty === -1 ? null : empty);
  };

  return (
    <div>
      <ol className="grid grid-cols-3 gap-2">
        {Array.from({ length: AUGMENT_SLOTS }, (_, i) => {
          const a = value[i] ? byId.get(value[i]) : undefined;
          const r = a?.rarity ? RARITY[a.rarity] : undefined;
          return (
            <li key={i} className="relative">
              <button
                type="button"
                onClick={() => setSlot(slot === i ? null : i)}
                aria-pressed={slot === i}
                aria-label={a ? `Lõi ${i + 1}: ${a.name}, bấm để đổi` : `Chọn Lõi ${i + 1}`}
                title={a ? `${a.name}\n${a.description}` : undefined}
                className={`flex w-full flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
                  slot === i
                    ? "border-amber-300 bg-amber-300/10"
                    : "border-white/10 bg-white/[0.03] hover:border-white/30"
                }`}
              >
                {a ? (
                  <Image
                    src={a.icon}
                    alt=""
                    width={40}
                    height={40}
                    className={`h-10 w-10 rounded-lg border bg-black ${r?.ring ?? "border-white/20"}`}
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-white/25 text-white/50">
                    <IconPlus className="h-4 w-4" />
                  </span>
                )}
                <span className="line-clamp-2 min-h-8 text-[11px] leading-4 text-white/75">
                  {a ? a.name : `Lõi ${i + 1}`}
                </span>
              </button>
              {a && (
                <button
                  type="button"
                  onClick={() => {
                    const next = [...value];
                    next[i] = "";
                    onChange(next);
                  }}
                  aria-label={`Bỏ ${a.name}`}
                  className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-slate-800 text-white/70 hover:text-white"
                >
                  <IconClose className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {slot !== null && (
        <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/60 p-2">
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Tìm Lõi Nâng Cấp"
            placeholder="Tìm Lõi…"
            className="w-full"
          />
          <div role="radiogroup" aria-label="Bậc Lõi" className="mt-2 flex flex-wrap gap-1">
            {[0, 1, 2, 3].map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={rarity === r}
                onClick={() => setRarity(r)}
                className={`min-h-11 rounded-sm border px-3 text-xs transition sm:min-h-8 ${
                  rarity === r
                    ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                    : `border-white/10 hover:border-white/30 ${r ? RARITY[r].text : ""}`
                }`}
              >
                {r ? RARITY[r].label : "Tất cả"}
              </button>
            ))}
          </div>
          <ul className="scroll-thin mt-2 max-h-72 space-y-1 overflow-y-auto pr-1">
            {list.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => pick(a.id)}
                  title={a.description}
                  className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left text-sm hover:bg-white/[0.06]"
                >
                  <Image
                    src={a.icon}
                    alt=""
                    width={32}
                    height={32}
                    className={`h-8 w-8 shrink-0 rounded-lg border bg-black ${a.rarity ? RARITY[a.rarity].ring : "border-white/20"}`}
                  />
                  <span className="min-w-0">
                    <span className="block truncate">{a.name}</span>
                    {a.rarity && (
                      <span className={`block text-[11px] ${RARITY[a.rarity].text}`}>Lõi {RARITY[a.rarity].label}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="p-2 text-xs text-white/55">Không có Lõi phù hợp.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
