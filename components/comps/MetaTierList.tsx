"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChampInfo } from "@/lib/champ-info";
import type { MetaCard } from "@/lib/comp-views";
import { RARITY } from "@/lib/ui";
import HexPortrait from "../ui/HexPortrait";
import MiniBoard from "../ui/MiniBoard";
import {
  IconArrowRight,
  IconAugCombat,
  IconAugEcon,
  IconAugEmblem,
  IconAugHero,
  IconAugItems,
  IconBuilder,
  IconClose,
  type Icon,
} from "../ui/icons";
import { ChampHover, ChampHoverProvider } from "./ChampHover";
import { Panel, TraitBadge } from "./CompExplorer";

const TIERS: Record<string, { label: string; tile: string; ring: string }> = {
  S: { label: "Hạng S", tile: "from-rose-500 to-red-700 text-white", ring: "border-rose-400/50" },
  A: { label: "Hạng A", tile: "from-orange-400 to-orange-600 text-slate-950", ring: "border-orange-400/50" },
  B: { label: "Hạng B", tile: "from-amber-200 to-yellow-400 text-slate-950", ring: "border-yellow-300/50" },
  C: { label: "Hạng C", tile: "from-lime-300 to-green-500 text-slate-950", ring: "border-lime-300/50" },
  X: { label: "Tình huống", tile: "from-cyan-300 to-teal-500 text-slate-950", ring: "border-cyan-300/50" },
};
/** Loại Lõi nên chọn theo thứ tự (giống tftacademy: Econ → Items → Combat), mỗi loại một màu và icon. */
const AUG_TYPE: Record<string, { label: string; icon: Icon; cls: string }> = {
  ECON: { label: "Kinh tế", icon: IconAugEcon, cls: "border-amber-300/40 bg-amber-300/10 text-amber-200" },
  ITEMS: { label: "Trang bị", icon: IconAugItems, cls: "border-sky-300/40 bg-sky-300/10 text-sky-200" },
  COMBAT: { label: "Chiến đấu", icon: IconAugCombat, cls: "border-lime-300/40 bg-lime-300/10 text-lime-200" },
  EMBLEM: { label: "Ấn", icon: IconAugEmblem, cls: "border-fuchsia-300/40 bg-fuchsia-300/10 text-fuchsia-200" },
  HERO: { label: "Lõi tướng", icon: IconAugHero, cls: "border-rose-300/40 bg-rose-300/10 text-rose-200" },
};

/** Tier list đội hình meta: mỗi hạng một hàng chân dung chủ lực, bấm để mở chi tiết ngay dưới hàng đó. */
export default function MetaTierList({
  cards,
  champInfo,
}: {
  cards: MetaCard[];
  champInfo: Record<string, ChampInfo>;
}) {
  // mỗi ô là một nhóm đội hình cùng chủ lực (vd. Vayne Graves, AD Juggs, Jazz Vayne); mặc định đóng để xem tổng quan
  const [sel, setSel] = useState<string | null>(null);
  const clicked = useRef(false);
  // luôn hiện đủ khung S/A/B/C; X (Tình huống) chỉ khi có đội hình
  const tiers = Object.keys(TIERS).filter((t) => t !== "X" || cards.some((c) => c.tier === t));
  return (
    <ChampHoverProvider info={champInfo}>
      <div className="space-y-3">
        {tiers.map((t) => {
          const row = groupByLead(cards.filter((c) => c.tier === t));
          const open = row.find((g) => g.key === sel);
          return (
            <section key={t} aria-label={TIERS[t].label}>
              <div className="flex gap-2 sm:gap-3">
                <div
                  className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b font-black sm:w-20 ${TIERS[t].tile}`}
                >
                  <span className="text-3xl leading-none sm:text-5xl">{t}</span>
                  <span className="mt-1 text-[9px] font-bold tracking-wider uppercase opacity-80 sm:text-[10px]">
                    {t === "X" ? "Tình huống" : `Hạng ${t}`}
                  </span>
                </div>
                <ul
                  className={`flex min-w-0 flex-1 flex-wrap content-start gap-1.5 rounded-xl border bg-white/[0.02] p-2 sm:gap-2 sm:p-3 ${TIERS[t].ring}`}
                >
                  {row.length === 0 && (
                    <li className="self-center px-2 text-sm text-white/45">Tuần này chưa có đội hình hạng {t}.</li>
                  )}
                  {row.map((g) => {
                    const c = g.cards[0];
                    return (
                      <li key={g.key}>
                        <button
                          type="button"
                          aria-pressed={sel === g.key}
                          aria-label={g.cards.map((x) => x.title).join(", ")}
                          title={g.cards.map((x) => x.title).join(" · ")}
                          onClick={() => {
                            clicked.current = true;
                            setSel(sel === g.key ? null : g.key);
                          }}
                          className={`relative block rounded-lg p-0.5 transition ${
                            sel === g.key ? "bg-amber-300/25 ring-2 ring-amber-300" : "hover:bg-white/[0.06]"
                          }`}
                        >
                          {/* nhiều đội hình cùng chủ lực: các lớp lục giác xếp chồng phía sau */}
                          {g.cards.length > 1 && (
                            <span
                              aria-hidden
                              className="hex-v absolute top-0.5 left-2 h-[60px] w-[52px] bg-white/15"
                              style={{ transform: "translateX(6px)" }}
                            />
                          )}
                          <span className="relative block">
                            {c.lead ? (
                              <HexPortrait name={c.lead.name} icon={c.lead.icon} cost={c.lead.cost} size={52} />
                            ) : (
                              <span className="block h-[60px] w-[52px]" />
                            )}
                          </span>
                          {c.badge && (
                            <Image
                              src={c.badge.icon}
                              alt=""
                              width={18}
                              height={18}
                              className="absolute bottom-0 left-1/2 h-[18px] w-[18px] -translate-x-1/2 rounded-full bg-slate-950 p-0.5 ring-1 ring-white/30"
                            />
                          )}
                          {g.cards.some((x) => x.hero) && (
                            <span
                              aria-hidden
                              className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-400 text-slate-950 ring-2 ring-slate-950"
                            >
                              <IconAugHero className="h-3 w-3" />
                            </span>
                          )}
                          {g.cards.length > 1 && (
                            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-slate-950">
                              {g.cards.length}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
              {open && <MetaGroup key={open.key} g={open} scroll={clicked.current} onClose={() => setSel(null)} />}
            </section>
          );
        })}
      </div>
    </ChampHoverProvider>
  );
}

type Group = { key: string; cards: MetaCard[] };

/** Gộp đội hình cùng chủ lực (giữ thứ tự xuất hiện). */
function groupByLead(cards: MetaCard[]): Group[] {
  const m = new Map<string, MetaCard[]>();
  for (const c of cards) {
    const k = `${c.tier}:${c.lead?.id ?? c.id}`;
    m.set(k, [...(m.get(k) ?? []), c]);
  }
  return [...m].map(([key, list]) => ({ key, cards: list }));
}

/** Nhóm đội hình cùng chủ lực: thanh tab chọn từng đội hình + nút đóng để quay về tổng quan. */
function MetaGroup({ g, scroll, onClose }: { g: Group; scroll: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (scroll) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [scroll]);
  const c = g.cards[Math.min(i, g.cards.length - 1)];
  return (
    <div ref={ref} className="mt-3 scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.02] p-3 sm:p-4">
      <div className="mb-3 flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Đội hình cùng chủ lực"
          className="scroll-thin flex min-w-0 flex-1 gap-1 overflow-x-auto"
        >
          {g.cards.map((x, k) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={k === i}
              onClick={() => setI(k)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-sm border px-3 text-sm font-semibold transition ${
                k === i
                  ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                  : "border-white/10 text-white/70 hover:border-white/30 hover:text-white"
              }`}
            >
              <span className={`rounded-sm px-1 text-[10px] font-black ${TIER_CHIP[x.tier] ?? "bg-white/20"}`}>
                {x.tier}
              </span>
              {x.title}
              {x.hero && <IconAugHero aria-label="Cần Lõi tướng" className="h-3.5 w-3.5 text-rose-300" />}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng đề xuất đội hình, quay về tổng quan"
          title="Đóng (xem tổng quan)"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-amber-300 px-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-200"
        >
          <IconClose aria-hidden className="h-4 w-4" />
          <span className="hidden sm:inline">Đóng</span>
        </button>
      </div>
      <MetaDetail key={c.id} c={c} />
    </div>
  );
}

const TIER_CHIP: Record<string, string> = {
  S: "bg-rose-500 text-white",
  A: "bg-orange-400 text-slate-950",
  B: "bg-yellow-300 text-slate-950",
  C: "bg-lime-400 text-slate-950",
  X: "bg-cyan-300 text-slate-950",
};

function MetaDetail({ c }: { c: MetaCard }) {
  const v = c.view;
  const extra = c.levelUp.filter((s) => s.level);
  return (
    <>
      {c.hero && <HeroCondition a={c.hero} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_15rem]">
        {/* cột trái: chủ lực + Lõi Nâng Cấp */}
        <div className="contents lg:grid lg:content-start lg:gap-3">
          <section className="flex flex-col items-center rounded-xl border border-white/[0.07] bg-gradient-to-b from-amber-300/10 to-transparent p-4 text-center">
            {c.lead && (
              <ChampHover id={c.lead.id}>
                <HexPortrait name={c.lead.name} icon={c.lead.icon} cost={c.lead.cost} size={96} highlight />
              </ChampHover>
            )}
            <h3 className="mt-3 text-xl font-bold">{c.title}</h3>
            <p className="mt-0.5 text-xs font-semibold tracking-wide text-amber-300 uppercase">
              {[c.style, c.difficulty].filter(Boolean).join(" · ")}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1">
              {v.traits.map((t) => (
                <TraitBadge key={t.id} t={t} />
              ))}
            </div>
          </section>
          {c.view.augments.length > 0 && (
            <Panel title={c.hero ? "Lõi linh hoạt" : "Lõi Nâng Cấp"} className="order-last lg:order-none">
              <ul className="grid grid-cols-4 justify-items-center gap-2">
                {c.view.augments.map((a) => (
                  <li key={a.id}>
                    <Image
                      src={a.icon}
                      alt={a.name}
                      width={44}
                      height={44}
                      className={`h-11 w-11 rounded-lg bg-black ${a.rarity ? RARITY[a.rarity].frame : ""}`}
                    />
                  </li>
                ))}
              </ul>
              {c.augmentTypes.length > 0 && (
                <div className="mt-3">
                  <p className="text-center text-[11px] text-white/50">Thứ tự ưu tiên loại Lõi</p>
                  <p className="mt-1 flex items-center justify-center gap-1">
                    {c.augmentTypes.map((t, i) => {
                      const ty = AUG_TYPE[t];
                      const I = ty?.icon;
                      return (
                        <span key={t} className="inline-flex items-center gap-1">
                          {i > 0 && <IconArrowRight aria-hidden className="h-3 w-3 shrink-0 text-white/35" />}
                          <span
                            className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${ty?.cls ?? "border-white/10 text-white/70"}`}
                          >
                            {I && <I aria-hidden className="h-3.5 w-3.5" />}
                            {ty?.label ?? t}
                          </span>
                        </span>
                      );
                    })}
                  </p>
                </div>
              )}
            </Panel>
          )}
        </div>

        {/* cột giữa: đội hình + bàn cờ */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3">
          <section className="relative flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-slate-950/40 p-3 pr-12">
            <div className="flex flex-wrap gap-1.5">
              {v.units.map((u) => (
                <ChampHover key={u.id} id={u.id}>
                  <HexPortrait name={u.name} icon={u.icon} cost={u.cost} size={48} items={u.items} locked={u.locked} />
                </ChampHover>
              ))}
            </div>
            {extra.length > 0 && (
              <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1">
                <span className="text-[11px] font-semibold text-white/55">Cấp {extra[0].level}:</span>
                {extra.map((s) => (
                  <ChampHover key={s.unit.id} id={s.unit.id}>
                    <HexPortrait name={s.unit.name} icon={s.unit.icon} cost={s.unit.cost} size={40} />
                  </ChampHover>
                ))}
              </div>
            )}
          </section>

          <Panel title="Bàn cờ mẫu" className="relative">
            <Link
              href={v.href}
              title="Mở trong Xếp đội hình"
              className="absolute top-2 right-2 inline-flex min-h-9 items-center gap-1.5 rounded-md border border-amber-300/40 bg-amber-300/10 px-2.5 text-xs font-semibold text-amber-100 transition hover:border-amber-300/70 hover:bg-amber-300/20"
            >
              <IconBuilder aria-hidden className="h-4 w-4" />
              <span className="hidden sm:inline">Xếp đội hình</span>
            </Link>
            <MiniBoard
              rows={v.board.rows}
              cols={v.board.cols}
              units={v.board.units}
              maxCell={112}
              wrap={(id, node) => (
                <ChampHover key={id} id={id}>
                  {node}
                </ChampHover>
              )}
            />
          </Panel>
        </div>

        {/* cột phải: đầu trận, trang bị, bàn tối đa xếp dọc */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 sm:grid-cols-3 lg:col-span-2 xl:col-span-1 xl:grid-cols-1">
          <Panel title="Tướng đầu trận">
            <UnitRow list={c.early} />
          </Panel>
          <Panel title="Trang bị ưu tiên">
            {c.itemPriority.length ? (
              <div className="flex flex-wrap items-center justify-center gap-1">
                {c.itemPriority.map((it, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <IconArrowRight aria-hidden className="h-3.5 w-3.5 text-white/35" />}
                    <Image src={it.icon} alt={it.name} width={36} height={36} className="h-9 w-9 rounded" />
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-center text-xs text-white/50">Không có</p>
            )}
          </Panel>
          <Panel title="Bàn tối đa">
            {c.maxCap.length ? (
              <ul className="flex flex-wrap justify-center gap-2">
                {c.maxCap.map((s) => (
                  <li
                    key={s.unit.id}
                    title={s.replaces.length ? `Thay ${s.replaces.map((r) => r.name).join(", ")}` : undefined}
                    className="flex flex-col items-center"
                  >
                    <ChampHover id={s.unit.id}>
                      <HexPortrait name={s.unit.name} icon={s.unit.icon} cost={s.unit.cost} size={40} />
                    </ChampHover>
                    {s.replaces.length > 0 && (
                      <span className="mt-0.5 max-w-16 truncate text-[10px] text-white/45">
                        thay {s.replaces.map((r) => r.name).join(", ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-center text-xs text-white/50">Không có</p>
            )}
          </Panel>
          {c.altBuilds.length > 0 && (
            <Panel title="Build thay thế">
              <ul className="space-y-2">
                {c.altBuilds.map((u, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <ChampHover id={u.id}>
                      <HexPortrait name={u.name} icon={u.icon} cost={u.cost} size={40} />
                    </ChampHover>
                    <span className="flex gap-1">
                      {u.items.map((it, j) => (
                        <Image key={j} src={it.icon} alt={it.name} width={28} height={28} className="h-7 w-7 rounded" />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function UnitRow({ list }: { list: MetaCard["early"] }) {
  return list.length ? (
    <div className="flex flex-wrap justify-center gap-1.5">
      {list.map((u, i) => (
        <ChampHover key={`${u.id}-${i}`} id={u.id}>
          <HexPortrait name={u.name} icon={u.icon} cost={u.cost} size={40} items={u.items} />
        </ChampHover>
      ))}
    </div>
  ) : (
    <p className="text-center text-xs text-white/50">Không có</p>
  );
}

/** Lõi tướng: điều kiện để chơi đội hình (phải nhận được Lõi này), tô màu riêng, tách khỏi các Lõi linh hoạt. */
function HeroCondition({ a }: { a: NonNullable<MetaCard["hero"]> }) {
  return (
    <div className="mb-3 flex items-center gap-3 rounded-xl border border-rose-300/40 bg-gradient-to-r from-rose-500/20 via-rose-500/5 to-transparent p-3">
      <Image
        src={a.icon}
        alt={a.name}
        width={48}
        height={48}
        className={`h-12 w-12 shrink-0 rounded-lg bg-black ${a.rarity ? RARITY[a.rarity].frame : "ring-2 ring-rose-300"}`}
      />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tracking-wide text-rose-200 uppercase">
          <IconAugHero aria-hidden className="h-3.5 w-3.5" />
          Điều kiện chơi: Lõi tướng
          {a.rarity && (
            <span className={`rounded-sm border px-1.5 py-px normal-case ${RARITY[a.rarity].chip}`}>
              {RARITY[a.rarity].label}
            </span>
          )}
        </p>
        <p className="font-display text-base font-bold text-white">{a.name}</p>
        <p className="line-clamp-2 text-xs text-white/65">{a.description}</p>
      </div>
    </div>
  );
}
