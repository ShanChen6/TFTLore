"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import Segmented from "../ui/Segmented";

export interface AugmentView {
  id: string;
  name: string;
  description: string;
  icon: string;
  group: "trait" | "emblem" | "hero" | "other";
  traitName?: string;
  tier?: "circlet" | "crown" | "prismatic";
  emblems?: number;
}

type Filter = "all" | AugmentView["group"];

const GROUPS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "trait", label: "Tộc/Hệ" },
  { value: "emblem", label: "Ấn" },
  { value: "hero", label: "Tướng" },
  { value: "other", label: "Khác" },
];

const TIER_LABEL = { circlet: "Vòng Tròn", crown: "Vương Miện", prismatic: "Nhạc Hội" } as const;

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

const PAGE = 48;

export default function AugmentBrowser({ augments }: { augments: AugmentView[] }) {
  const [group, setGroup] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: augments.length };
    for (const a of augments) c[a.group] = (c[a.group] ?? 0) + 1;
    return c;
  }, [augments]);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return augments.filter(
      (a) =>
        (group === "all" || a.group === group) &&
        (!nq || norm(`${a.name} ${a.description} ${a.traitName ?? ""}`).includes(nq)),
    );
  }, [augments, group, q]);

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Nhóm Lõi Nâng Cấp"
          value={group}
          onChange={(v) => {
            setGroup(v);
            setLimit(PAGE);
          }}
          options={GROUPS.map((g) => ({ ...g, count: counts[g.value] ?? 0 }))}
        />
        <label className="relative block w-full lg:w-72">
          <span className="sr-only">Tìm Lõi Nâng Cấp</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Tìm theo tên, mô tả, Tộc/Hệ…"
            className="min-h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pr-4 pl-10 text-sm placeholder:text-white/40 focus:border-amber-300/50 focus:outline-none"
          />
        </label>
      </div>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
          Không có Lõi Nâng Cấp nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.slice(0, limit).map((a) => (
            <li key={a.id} className="surface flex gap-3 p-3.5">
              <Image src={a.icon} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <h3 className="font-semibold leading-snug">{a.name}</h3>
                <div className="mt-1 flex flex-wrap gap-1">
                  {a.traitName && <span className="chip py-0.5">{a.traitName}</span>}
                  {a.tier && <span className="chip py-0.5">{TIER_LABEL[a.tier]}</span>}
                  {a.emblems ? (
                    <span className="chip border-amber-300/30 py-0.5 text-amber-100">
                      <Sparkles aria-hidden className="h-3 w-3" /> {a.emblems} Ấn
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-white/70">{a.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && (
        <div className="mt-5 text-center">
          <button type="button" onClick={() => setLimit((l) => l + PAGE * 2)} className="btn-ghost min-h-11">
            Xem thêm {Math.min(PAGE * 2, list.length - limit)} / còn {list.length - limit} Lõi
          </button>
        </div>
      )}
    </div>
  );
}
