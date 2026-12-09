"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import Pagination from "../ui/Pagination";
import Chip from "../ui/Chip";
import SearchInput from "../ui/SearchInput";
import { FilterPanel } from "../ui/FilterPanel";
import Select from "../ui/Select";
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

const TIER_LABEL = {
  circlet: "Vòng Tròn",
  crown: "Vương Miện",
  prismatic: "Nhạc Hội",
} as const;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

const PAGE = 24;

/** Màu thẻ theo bậc Lõi: viền, nền, dải bậc, ô lục giác và tên. 0 = chưa rõ bậc. */
const CARD_TONE: Record<number, { card: string; ribbon: string; hex: string; title: string }> = {
  0: {
    card: "border-white/10 from-white/[0.04]",
    ribbon: "",
    hex: "bg-white/25",
    title: "text-white",
  },
  1: {
    card: "border-slate-300/30 from-slate-300/[0.08]",
    ribbon: "bg-slate-300 text-slate-900",
    hex: "bg-gradient-to-b from-slate-200 to-slate-500",
    title: "text-slate-100",
  },
  2: {
    card: "border-amber-300/40 from-amber-300/[0.09]",
    ribbon: "bg-amber-300 text-amber-950",
    hex: "bg-gradient-to-b from-amber-200 to-amber-600",
    title: "text-amber-200",
  },
  3: {
    card: "border-fuchsia-300/40 from-fuchsia-400/[0.1]",
    ribbon: "bg-gradient-to-r from-sky-300 via-fuchsia-300 to-amber-200 text-slate-950",
    hex: "bg-gradient-to-b from-fuchsia-300 via-sky-300 to-amber-200",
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
      <FilterPanel
        search={
          <SearchInput
            label="Tìm Lõi Nâng Cấp"
            value={q}
            onChange={(v) => {
              setQ(v);
              setPageRaw(1);
            }}
            placeholder="Tìm theo tên, mô tả, Tộc/Hệ…"
          />
        }
        selects={
          <>
            <Select
              align="left"
              prefix="Bậc"
              label="Bậc Lõi Nâng Cấp"
              className="sm:w-48"
              value={rarity}
              onChange={(v) => {
                setRarity(v);
                setPageRaw(1);
              }}
              options={(["all", "1", "2", "3"] as const).map((r) => ({
                value: r,
                count: rarityCounts[r] ?? 0,
                label: r === "all" ? "Tất cả" : RARITY[Number(r) as 1 | 2 | 3].label,
                dot: r === "all" ? undefined : CARD_TONE[Number(r)].ribbon,
              }))}
            />
            <Select
              align="left"
              prefix="Nhóm"
              label="Nhóm Lõi Nâng Cấp"
              className="sm:w-44"
              value={group}
              onChange={(v) => {
                setGroup(v);
                setPageRaw(1);
              }}
              options={GROUPS.map((g) => ({ ...g, count: counts[g.value] ?? 0 }))}
            />
            {hasStages && (
              <Select
                align="left"
                prefix="Vòng"
                label="Vòng xuất hiện"
                className="col-span-2 sm:col-span-1 sm:w-40"
                value={stage}
                onChange={(v) => {
                  setStage(v);
                  setPageRaw(1);
                }}
                options={["all", "2-1", "3-2", "4-2"].map((v) => ({ value: v, label: v === "all" ? "Mọi vòng" : v }))}
              />
            )}
          </>
        }
        count={
          <>
            <b className="font-semibold text-white">{list.length}</b> Lõi Nâng Cấp
          </>
        }
        onReset={
          group !== "all" || rarity !== "all" || stage !== "all" || q
            ? () => {
                setGroup("all");
                setRarity("all");
                setStage("all");
                setQ("");
                setPageRaw(1);
              }
            : undefined
        }
      ></FilterPanel>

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
                className={`relative rounded-2xl flex flex-col overflow-hidden border bg-gradient-to-br to-slate-950/90 p-4 pt-5 ${tone.card}`}
              >
                {a.rarity && (
                  <span
                    className={`absolute top-0 right-4 rounded-b-lg px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${tone.ribbon}`}
                  >
                    {RARITY[a.rarity].label}
                  </span>
                )}
                <div className="flex items-center gap-3 pr-14">
                  <span className={`hex flex h-14 w-14 shrink-0 p-[2px] ${tone.hex}`}>
                    <span className="hex flex h-full w-full items-center justify-center bg-black">
                      <Image src={a.icon} alt="" width={40} height={40} className="h-10 w-10" />
                    </span>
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
