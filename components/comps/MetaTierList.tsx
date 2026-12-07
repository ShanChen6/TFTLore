"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChampInfo } from "@/lib/champ-info";
import type { MetaCard } from "@/lib/comp-views";
import { RARITY } from "@/lib/ui";
import HexPortrait from "../ui/HexPortrait";
import MiniBoard from "../ui/MiniBoard";
import { IconArrowRight, IconBuilder, IconClose } from "../ui/icons";
import { ChampHover, ChampHoverProvider } from "./ChampHover";
import { Panel, TraitBadge } from "./CompExplorer";

const TIERS: Record<string, { label: string; tile: string; ring: string }> = {
  S: { label: "Hạng S", tile: "from-rose-500 to-red-700 text-white", ring: "border-rose-400/50" },
  A: { label: "Hạng A", tile: "from-orange-400 to-orange-600 text-slate-950", ring: "border-orange-400/50" },
  B: { label: "Hạng B", tile: "from-amber-200 to-yellow-400 text-slate-950", ring: "border-yellow-300/50" },
  C: { label: "Hạng C", tile: "from-lime-300 to-green-500 text-slate-950", ring: "border-lime-300/50" },
  X: { label: "Tình huống", tile: "from-cyan-300 to-teal-500 text-slate-950", ring: "border-cyan-300/50" },
};
const AUG_TYPE: Record<string, string> = {
  ECON: "Kinh tế",
  ITEMS: "Trang bị",
  EMBLEM: "Ấn",
  COMBAT: "Chiến đấu",
  HERO: "Tướng",
};

/** Tier list đội hình meta: mỗi hạng một hàng chân dung chủ lực, bấm để mở chi tiết ngay dưới hàng đó. */
export default function MetaTierList({
  cards,
  champInfo,
}: {
  cards: MetaCard[];
  champInfo: Record<string, ChampInfo>;
}) {
  const [sel, setSel] = useState<string | null>(cards[0]?.id ?? null);
  const clicked = useRef(false);
  // luôn hiện đủ khung S/A/B/C; X (Tình huống) chỉ khi có đội hình
  const tiers = Object.keys(TIERS).filter((t) => t !== "X" || cards.some((c) => c.tier === t));
  return (
    <ChampHoverProvider info={champInfo}>
      <div className="space-y-3">
        {tiers.map((t) => {
          const row = cards.filter((c) => c.tier === t);
          const open = row.find((c) => c.id === sel);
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
                  {row.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-pressed={sel === c.id}
                        aria-label={c.title}
                        title={c.title}
                        onClick={() => {
                          clicked.current = true;
                          setSel(sel === c.id ? null : c.id);
                        }}
                        className={`relative block rounded-lg p-0.5 transition ${
                          sel === c.id ? "bg-amber-300/25 ring-2 ring-amber-300" : "hover:bg-white/[0.06]"
                        }`}
                      >
                        {c.lead ? (
                          <HexPortrait name={c.lead.name} icon={c.lead.icon} cost={c.lead.cost} size={52} />
                        ) : (
                          <span className="block h-[60px] w-[52px]" />
                        )}
                        {c.badge && (
                          <Image
                            src={c.badge.icon}
                            alt=""
                            width={18}
                            height={18}
                            className="absolute bottom-0 left-1/2 h-[18px] w-[18px] -translate-x-1/2 rounded-full bg-slate-950 p-0.5 ring-1 ring-white/30"
                          />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              {open && <MetaDetail key={open.id} c={open} scroll={clicked.current} onClose={() => setSel(null)} />}
            </section>
          );
        })}
      </div>
    </ChampHoverProvider>
  );
}

function MetaDetail({ c, scroll, onClose }: { c: MetaCard; scroll: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // không cuộn khi mở sẵn lúc tải trang
    if (scroll) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [scroll]);
  const v = c.view;
  const extra = c.levelUp.filter((s) => s.level);
  return (
    <div
      ref={ref}
      className="mt-3 grid scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-3 sm:p-4 lg:grid-cols-[17rem_minmax(0,1fr)]"
    >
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
          <Panel title="Lõi Nâng Cấp" className="order-last lg:order-none">
            <ul className="grid grid-cols-4 justify-items-center gap-2">
              {c.view.augments.map((a) => (
                <li key={a.id}>
                  <Image
                    src={a.icon}
                    alt={a.name}
                    title={`${a.name}: ${a.description}`}
                    width={44}
                    height={44}
                    className={`h-11 w-11 rounded-lg ${a.rarity ? RARITY[a.rarity].frame : ""}`}
                  />
                </li>
              ))}
            </ul>
            {c.augmentTypes.length > 0 && (
              <p className="mt-3 flex flex-wrap items-center justify-center gap-1 text-[11px] text-white/70">
                <span className="text-white/45">Ưu tiên:</span>
                {c.augmentTypes.map((t, i) => (
                  <span key={t} className="inline-flex items-center gap-1">
                    {i > 0 && <IconArrowRight aria-hidden className="h-3 w-3 text-white/35" />}
                    <span className="rounded-sm bg-white/[0.06] px-1.5 py-0.5">{AUG_TYPE[t] ?? t}</span>
                  </span>
                ))}
              </p>
            )}
          </Panel>
        )}
      </div>

      {/* cột phải */}
      <div className="grid min-w-0 content-start gap-3">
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
          >
            <IconClose aria-hidden className="h-4 w-4" />
          </button>
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
          <Panel title="Tướng đầu trận">
            <UnitRow list={c.early} />
          </Panel>
          <Panel title="Trang bị ưu tiên">
            {c.itemPriority.length ? (
              <div className="flex flex-wrap items-center justify-center gap-1">
                {c.itemPriority.map((it, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <IconArrowRight aria-hidden className="h-3.5 w-3.5 text-white/35" />}
                    <Image
                      src={it.icon}
                      alt={it.name}
                      title={it.name}
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded"
                    />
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
        </div>

        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-3 ${c.altBuilds.length ? "xl:grid-cols-[minmax(0,1fr)_14rem]" : ""}`}
        >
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
              maxCell={84}
              wrap={(id, node) => (
                <ChampHover key={id} id={id}>
                  {node}
                </ChampHover>
              )}
            />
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
                        <Image
                          key={j}
                          src={it.icon}
                          alt={it.name}
                          title={it.name}
                          width={28}
                          height={28}
                          className="h-7 w-7 rounded"
                        />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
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
