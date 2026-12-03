"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import Pagination from "../ui/Pagination";
import Chip from "../ui/Chip";
import RarityBadge from "../ui/RarityBadge";
import SearchInput from "../ui/SearchInput";
import Segmented from "../ui/Segmented";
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
}

type RarityFilter = "all" | "1" | "2" | "3" | "none";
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

export default function AugmentBrowser({ augments }: { augments: AugmentView[] }) {
  const [group, setGroup] = useState<Filter>("all");
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [q, setQ] = useState("");
  const [page, setPageRaw] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const setPage = (p: number) => {
    setPageRaw(p);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: augments.length };
    for (const a of augments) c[a.group] = (c[a.group] ?? 0) + 1;
    return c;
  }, [augments]);
  const rarityCounts = useMemo(() => {
    const c: Record<string, number> = { all: 0 };
    for (const a of augments) {
      if (group !== "all" && a.group !== group) continue;
      c.all++;
      const k = a.rarity ? String(a.rarity) : "none";
      c[k] = (c[k] ?? 0) + 1;
    }
    return c;
  }, [augments, group]);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return augments.filter(
      (a) =>
        (group === "all" || a.group === group) &&
        (rarity === "all" || (rarity === "none" ? !a.rarity : String(a.rarity) === rarity)) &&
        (!nq || norm(`${a.name} ${a.description} ${a.traitName ?? ""}`).includes(nq)),
    );
  }, [augments, group, rarity, q]);

  return (
    <div ref={top} className="scroll-mt-32">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
        <Segmented
          label="Bậc Lõi Nâng Cấp"
          value={rarity}
          onChange={(v) => {
            setRarity(v);
            setPageRaw(1);
          }}
          options={[
            { value: "all" as RarityFilter, label: "Mọi bậc", count: rarityCounts.all },
            ...([1, 2, 3] as const).map((r) => ({
              value: String(r) as RarityFilter,
              label: <span className={RARITY[r].text}>{RARITY[r].label}</span>,
              count: rarityCounts[String(r)] ?? 0,
            })),
            { value: "none" as RarityFilter, label: "Chưa rõ bậc", count: rarityCounts.none ?? 0 },
          ]}
        />
      </div>

      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
          Không có Lõi Nâng Cấp nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.slice((page - 1) * PAGE, page * PAGE).map((a) => (
            <li key={a.id} className="surface flex gap-3 p-3.5">
              <Image
                src={a.icon}
                alt=""
                width={48}
                height={48}
                className={`h-12 w-12 shrink-0 rounded-lg bg-slate-900 ${a.rarity ? RARITY[a.rarity].frame : "ring-1 ring-white/15"}`}
              />
              <div className="min-w-0">
                <h3 className="font-semibold leading-snug">{a.name}</h3>
                <div className="mt-1 flex flex-wrap gap-1">
                  {a.rarity && <RarityBadge rarity={a.rarity} />}
                  {a.traitName && <Chip className="py-0.5">{a.traitName}</Chip>}
                  {a.tier && <Chip className="py-0.5">{TIER_LABEL[a.tier]}</Chip>}
                  {a.emblems ? <Chip className="py-0.5">+{a.emblems} Ấn</Chip> : null}
                </div>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-white/70">{a.description}</p>
              </div>
            </li>
          ))}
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
