"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import Pagination from "../ui/Pagination";
import Chip from "../ui/Chip";
import SearchInput from "../ui/SearchInput";
import Segmented from "../ui/Segmented";
import { centerInScroller } from "../ui/centerInScroller";
import { RARITY } from "@/lib/ui";

export interface AugmentView {
  id: string;
  name: string;
  description: string;
  icon: string;
  group: "trait" | "emblem" | "hero" | "other";
  traitName?: string;
  tier?: "circlet" | "crown" | "prismatic";
  emblems?: number;
  rarity?: 1 | 2 | 3;
  /** Trang chi tiết Lõi. */
  href: string;
  /** Vòng có thể xuất hiện (2-1, 3-2, 4-2). */
  stages?: string[];
  /** Số đội hình gợi ý. */
  comps?: number;
}

type RarityFilter = "all" | "1" | "2" | "3";
type Filter = "all" | AugmentView["group"];

const GROUPS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "trait", label: "Tộc/Hệ" },
  { value: "emblem", label: "Ấn" },
  { value: "hero", label: "Tướng" },
  { value: "other", label: "Khác" },
];

const TIER_LABEL = { circlet: "Vòng Tròn", crown: "Vương Miện", prismatic: "Nhạc Hội" } as const;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

const PAGE = 24;

/** Màu thẻ theo bậc Lõi: viền, nền, dải bậc, ô lục giác và tên. 0 = chưa rõ bậc. */
const CARD_TONE: Record<number, { card: string; ribbon: string; hex: string; title: string }> = {
  0: {
    card: "[--cut-line:rgb(255_255_255/0.1)] border-white/10 from-white/[0.04]",
    ribbon: "",
    hex: "bg-white/10",
    title: "text-white",
  },
  1: {
    card: "[--cut-line:rgb(203_213_225/0.3)] border-slate-300/30 from-slate-300/[0.08]",
    ribbon: "bg-slate-300 text-slate-900",
    hex: "bg-gradient-to-b from-slate-300/50 to-slate-600/40",
    title: "text-slate-100",
  },
  2: {
    card: "[--cut-line:rgb(243_201_105/0.4)] border-amber-300/40 from-amber-300/[0.09]",
    ribbon: "bg-amber-300 text-amber-950",
    hex: "bg-gradient-to-b from-amber-300/60 to-amber-700/40",
    title: "text-amber-200",
  },
  3: {
    card: "[--cut-line:rgb(240_171_252/0.4)] border-fuchsia-300/40 from-fuchsia-400/[0.1]",
    ribbon: "bg-gradient-to-r from-sky-300 via-fuchsia-300 to-amber-200 text-slate-950",
    hex: "bg-gradient-to-b from-fuchsia-300/60 to-sky-600/40",
    title: "text-fuchsia-200",
  },
};

export default function AugmentBrowser({ augments }: { augments: AugmentView[] }) {
  const [group, setGroup] = useState<Filter>("all");
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("all");
  const [page, setPageRaw] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const setPage = (p: number) => {
    setPageRaw(p);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const a of augments) {
      if (rarity !== "all" && String(a.rarity) !== rarity) continue;
      if (stage !== "all" && !(a.stages ?? []).includes(stage)) continue;
      c.all++;
      c[a.group] = (c[a.group] ?? 0) + 1;
    }
    return c;
  }, [augments, rarity, stage]);
  const rarityCounts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const a of augments) {
      if (stage !== "all" && !(a.stages ?? []).includes(stage)) continue;
      c.all++;
      const k = a.rarity ? String(a.rarity) : "none";
      c[k] = (c[k] ?? 0) + 1;
    }
    return c;
  }, [augments, stage]);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return augments.filter(
      (a) =>
        (group === "all" || a.group === group) &&
        (rarity === "all" || String(a.rarity) === rarity) &&
        (!nq || norm(`${a.name} ${a.description} ${a.traitName ?? ""}`).includes(nq)) &&
        (stage === "all" || (a.stages ?? []).includes(stage)),
    );
  }, [augments, group, rarity, q, stage]);

  const hasStages = augments.some((a) => a.stages?.length);

  return (
    <div ref={top} className="scroll-mt-32">
      <div
        role="radiogroup"
        aria-label="Bậc Lõi Nâng Cấp"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0"
      >
        {(["all", "1", "2", "3"] as const).map((r) => {
          const on = rarity === r;
          const tone = r === "all" ? null : RARITY[Number(r) as 1 | 2 | 3];
          return (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={(e) => {
                setRarity(r);
                setPageRaw(1);
                centerInScroller(e.currentTarget);
              }}
              className={`flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-sm border px-5 text-sm font-semibold transition ${
                on
                  ? r === "all"
                    ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                    : `${tone!.chip} ring-1 ring-current`
                  : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25"
              }`}
            >
              <span className={on || r === "all" ? "" : tone!.text}>
                {r === "all" ? "Tất cả các bậc" : `Lõi ${tone!.label}`}
              </span>
              <span className="font-normal opacity-70">{rarityCounts[r] ?? 0}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Nhóm Lõi Nâng Cấp"
          value={group}
          onChange={(v) => {
            setGroup(v);
            setPageRaw(1);
          }}
          options={GROUPS.map((g) => ({ ...g, count: counts[g.value] ?? 0 }))}
        />
        <SearchInput
          label="Tìm Lõi Nâng Cấp"
          value={q}
          onChange={(v) => {
            setQ(v);
            setPageRaw(1);
          }}
          placeholder="Tìm theo tên, mô tả, Tộc/Hệ…"
          className="lg:w-72"
        />
      </div>
      {hasStages && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/55">Vòng xuất hiện</span>
          {["all", "2-1", "3-2", "4-2"].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={stage === v}
              onClick={() => {
                setStage(v);
                setPageRaw(1);
              }}
              className={`min-h-11 rounded-sm border px-3.5 text-xs font-semibold transition sm:min-h-8 ${
                stage === v
                  ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                  : "border-white/10 text-white/70 hover:border-white/30"
              }`}
            >
              {v === "all" ? "Mọi vòng" : `Vòng ${v}`}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
          Không có Lõi Nâng Cấp nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.slice((page - 1) * PAGE, page * PAGE).map((a) => {
            const tone = CARD_TONE[a.rarity ?? 0];
            return (
              <li
                key={a.id}
                className={`cut flex flex-col overflow-hidden border bg-gradient-to-br to-slate-950/90 p-4 pt-5 ${tone.card}`}
              >
                {a.rarity && (
                  <span
                    className={`absolute top-0 right-4 rounded-b-lg px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${tone.ribbon}`}
                  >
                    {RARITY[a.rarity].label}
                  </span>
                )}
                <div className="flex items-center gap-3 pr-14">
                  <span className={`hex flex h-14 w-14 shrink-0 items-center justify-center ${tone.hex}`}>
                    <Image src={a.icon} alt="" width={40} height={40} className="h-10 w-10" />
                  </span>
                  <h3 className={`text-base leading-snug font-bold tracking-wide uppercase ${tone.title}`}>
                    <Link href={a.href} className="after:absolute after:inset-0 hover:underline">
                      {a.name}
                    </Link>
                  </h3>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed whitespace-pre-line text-white/75">{a.description}</p>
                {(a.stages?.length || a.comps) && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                    {a.stages?.map((st) => (
                      <span key={st} className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-white/80">
                        {st}
                      </span>
                    ))}
                    {a.comps ? <span className="ml-auto text-amber-200/80">{a.comps} đội hình gợi ý</span> : null}
                  </div>
                )}
                {(a.traitName || a.tier || a.emblems) && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {a.traitName && <Chip className="py-0.5">{a.traitName}</Chip>}
                    {a.tier && <Chip className="py-0.5">{TIER_LABEL[a.tier]}</Chip>}
                    {a.emblems ? <Chip className="py-0.5">+{a.emblems} Ấn</Chip> : null}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination
        page={page}
        total={Math.ceil(list.length / PAGE)}
        onChange={setPage}
        label="Phân trang Lõi Nâng Cấp"
        className="mt-6"
      />
    </div>
  );
}
