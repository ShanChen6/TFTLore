"use client";

import Image from "next/image";
import Select from "../ui/Select";
import SearchInput from "../ui/SearchInput";
import { useMemo, useState } from "react";
import Link from "next/link";
import HtmlText from "./HtmlText";
import Pagination from "../ui/Pagination";
import ChampionStatsGrid, { hasStats } from "./ChampionStatsGrid";
import type { ChampionView, TraitView } from "./view";
import { centerInScroller } from "../ui/centerInScroller";
import { IconArrowRight as ArrowRight, IconGold, IconLock as LockIcon, IconMana } from "../ui/icons";
import { costColor, costLabel, costShort } from "@/lib/ui";
import { LINE_LABEL } from "@/lib/board-lines.mjs";

/** Màu theo kiểu sát thương của vai trò: Phép = xanh lam, Vật Lý = cam, Hỗn Hợp = tím. */
const roleColor = (role: string) =>
  /Phép/.test(role) ? "text-sky-300" : /Vật Lý/.test(role) ? "text-orange-300" : "text-fuchsia-300";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export default function ChampionBrowser({ champions, traits }: { champions: ChampionView[]; traits: TraitView[] }) {
  const [cost, setCost] = useState<number | null>(null);
  const [trait, setTrait] = useState<string>("");
  const [line, setLine] = useState<"" | "front" | "back">("");
  const [query, setQuery] = useState("");
  const [lockedOnly, setLockedOnly] = useState(false);
  const [paging, setPaging] = useState({ key: "", page: 1 });

  const traitById = useMemo(() => new Map(traits.map((t) => [t.id, t])), [traits]);
  const unlockCount = useMemo(() => champions.filter((c) => c.unlock).length, [champions]);
  const costs = useMemo(() => [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b), [champions]);
  const sortedTraits = useMemo(() => [...traits].sort((a, b) => a.name.localeCompare(b.name, "vi")), [traits]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return champions
      .filter((c) => cost === null || c.cost === cost)
      .filter((c) => !lockedOnly || c.unlock)
      .filter((c) => !trait || c.traits.includes(trait))
      .filter((c) => !line || c.line === line)
      .filter((c) => !q || normalize(c.name).includes(q))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));
  }, [champions, cost, trait, line, query, lockedOnly]);

  // về trang 1 mỗi khi bộ lọc đổi
  const filterKey = `${cost}|${trait}|${line}|${query}|${lockedOnly}`;
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });
  const pages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const safePage = Math.min(page, pages);
  const shown = visible.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label="Lọc theo giá"
        >
          <FilterButton active={cost === null} onClick={() => setCost(null)}>
            Tất cả
          </FilterButton>
          {costs.map((c) => (
            <FilterButton key={c} active={cost === c} onClick={() => setCost(cost === c ? null : c)}>
              {c > 0 ? (
                <>
                  <span className={costColor(c).text}>{c}</span> vàng
                </>
              ) : (
                "Chưa rõ giá"
              )}
            </FilterButton>
          ))}
          {unlockCount > 0 && (
            <FilterButton active={lockedOnly} onClick={() => setLockedOnly(!lockedOnly)}>
              <LockIcon aria-hidden className="h-3.5 w-3.5" /> Mở khóa{" "}
              <span className="text-white/55">{unlockCount}</span>
            </FilterButton>
          )}
        </div>
        <Select
          value={trait}
          onChange={setTrait}
          label="Lọc theo Tộc/Hệ"
          options={[{ value: "", label: "Mọi Tộc/Hệ" }, ...sortedTraits.map((t) => ({ value: t.id, label: t.name }))]}
        />
        <Select
          value={line}
          onChange={(v) => setLine(v as typeof line)}
          label="Lọc theo hàng đứng"
          options={[
            { value: "", label: "Mọi hàng" },
            { value: "front", label: `${LINE_LABEL.front} · Đỡ đòn, đấu sĩ` },
            { value: "back", label: `${LINE_LABEL.back} · Tầm xa, sát thủ` },
          ]}
        />
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Tìm tướng theo tên"
          placeholder="Tìm tướng…"
          className="sm:order-first sm:w-56"
        />
      </div>

      <p className="mt-3 text-xs text-white/50">{visible.length} tướng</p>

      <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((c, i) => (
          <li key={c.id}>
            <ChampionCard champ={c} traitById={traitById} priority={i < 4} />
          </li>
        ))}
      </ul>
      <Pagination page={safePage} total={pages} onChange={setPage} className="mt-6" />
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={(e) => {
        onClick();
        centerInScroller(e.currentTarget);
      }}
      aria-pressed={active}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm border px-3.5 py-1.5 text-sm transition sm:min-h-9 ${
        active ? "border-amber-300 bg-amber-300/15 text-amber-100" : "border-white/15 hover:border-white/40"
      }`}
    >
      {children}
    </button>
  );
}

const PER_PAGE = 24;

function ChampionCard({
  champ,
  traitById,
  priority,
}: {
  champ: ChampionView;
  traitById: Map<string, TraitView>;
  priority: boolean;
}) {
  const [tab, setTab] = useState<"skill" | "stats">("skill");
  const statsReady = hasStats(champ.stats);
  const mana = champ.stats?.mana.max != null ? `${champ.stats.mana.initial ?? 0}/${champ.stats.mana.max}` : null;
  return (
    <article className="relative rounded-2xl flex h-full flex-col overflow-hidden border border-white/10 bg-slate-900/80 shadow-lg shadow-black/30">
      <Link
        href={champ.href}
        className="group relative block h-40 overflow-hidden"
        aria-label={`${champ.name}, xem chi tiết`}
      >
        <Image
          src={champ.splash ?? champ.icon}
          alt=""
          fill
          sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
          className={`object-cover transition duration-500 motion-safe:group-hover:scale-105 ${champ.splash ? "object-[70%_25%]" : "object-top"}`}
          priority={priority}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/80 to-transparent" />
        <div className="absolute top-3 left-3">
          <h3 className="text-lg leading-tight font-bold text-white drop-shadow">{champ.name}</h3>
          <p className="text-xs font-semibold">
            {champ.role && <span className={roleColor(champ.role)}>{champ.role} · </span>}
            <span className="text-white/80">{LINE_LABEL[champ.line]}</span>
          </p>
        </div>
        {champ.unlock && (
          <span
            className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-sm bg-fuchsia-700/90 px-2 py-0.5 text-[11px] font-semibold"
            title={`Cần mở khóa: ${champ.unlock.condition}`}
          >
            <LockIcon aria-hidden className="h-3 w-3" /> Mở khóa
          </span>
        )}
        <ul className="absolute bottom-3 left-3 flex max-w-[70%] flex-col items-start gap-1">
          {champ.traits.map((id) => {
            const t = traitById.get(id);
            return (
              <li
                key={id}
                className="inline-flex items-center gap-1 rounded-sm bg-slate-950/80 px-2 py-0.5 text-[11px] text-white/90 ring-1 ring-white/10"
              >
                {t?.icon && <Image src={t.icon} alt="" width={12} height={12} className="h-3 w-3" />}
                {t?.name ?? id}
              </li>
            );
          })}
        </ul>
        <span
          className={`absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-sm bg-slate-950/85 px-2 py-0.5 text-xs font-bold ring-1 ring-white/10 ${costColor(champ.cost).text}`}
          title={costLabel(champ.cost)}
        >
          <IconGold aria-hidden className="h-3.5 w-3.5" /> {costShort(champ.cost)}
        </span>
      </Link>

      <div
        role="tablist"
        aria-label={`Thông tin ${champ.name}`}
        className="mx-3 mt-3 grid grid-cols-2 gap-1 rounded-sm bg-white/[0.05] p-1"
      >
        {(
          [
            ["skill", "Kỹ Năng"],
            ["stats", "Số Liệu"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`min-h-9 rounded-sm text-sm font-medium transition ${
              tab === k ? "bg-amber-300/15 text-amber-100 ring-1 ring-amber-300/50" : "text-white/60 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 px-3 pt-3 pb-2 text-sm" role="tabpanel">
        {tab === "skill" ? (
          champ.ability ? (
            <>
              <p className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-amber-200">{champ.ability.name || "Kỹ năng"}</span>
                {mana && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-xs text-sky-300">
                    <IconMana aria-hidden className="h-3.5 w-3.5" /> {mana}
                  </span>
                )}
              </p>
              {champ.ability.html ? (
                <p className="mt-1.5 line-clamp-5 leading-relaxed text-white/75">
                  <HtmlText html={champ.ability.html} />
                </p>
              ) : (
                <p className="mt-1.5 text-white/50">Mô tả kỹ năng đang được cập nhật.</p>
              )}
            </>
          ) : (
            <p className="text-white/50">Chưa có thông tin kỹ năng.</p>
          )
        ) : statsReady ? (
          <ChampionStatsGrid stats={champ.stats!} compact />
        ) : (
          <p className="text-white/50">Chưa có số liệu.</p>
        )}
      </div>

      <div className="flex justify-end px-3 pb-3">
        <Link
          href={champ.href}
          className="inline-flex min-h-9 items-center gap-1 rounded-sm border border-white/15 px-3.5 text-xs font-semibold text-amber-200 transition hover:border-amber-300"
        >
          Chi tiết <ArrowRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
