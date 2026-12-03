"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import type { ChampMini, CompView } from "@/lib/comps";
import { RARITY, TRAIT_STYLE } from "@/lib/ui";
import { ButtonLink } from "../ui/Button";
import Chip from "../ui/Chip";
import HexPortrait from "../ui/HexPortrait";
import RarityBadge from "../ui/RarityBadge";
import SearchInput from "../ui/SearchInput";
import MiniBoard from "../ui/MiniBoard";
import Pagination from "../ui/Pagination";
import { centerInScroller } from "../ui/centerInScroller";
import Segmented from "../ui/Segmented";
import { IconBuilder, IconChevronDown, IconComps, IconLock } from "../ui/icons";

type Tab = "trait" | "ladder" | "smeech";
type RarityFilter = "all" | "1" | "2" | "3";
const PER_PAGE = 10;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function CompExplorer({
  traitViews,
  smeechViews,
  smeechTraitViews,
  ladderViews,
  traitFilters,
  smeechIcon,
}: {
  traitViews: CompView[];
  smeechViews: CompView[];
  smeechTraitViews: CompView[];
  ladderViews: CompView[];
  traitFilters: { id: string; name: string; icon: string }[];
  smeechIcon: string | null;
}) {
  const [tab, setTab] = useState<Tab>("trait");
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [trait, setTrait] = useState<string>("all");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<"10" | "9">("10");
  // trang hiện tại gắn với bộ lọc: đổi bộ lọc thì tự về trang 1
  const filterKey = [tab, rarity, trait, q, level].join("|");
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const top = useRef<HTMLParagraphElement>(null);
  const setPage = (p: number) => {
    setPageState({ key: filterKey, page: p });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const [open, setOpen] = useState<string | null>(traitViews[0]?.id ?? null);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    const match = (v: CompView) =>
      (trait === "all" || v.traitId === trait) &&
      (!nq ||
        norm([v.title, v.subtitle, ...v.units.map((u) => u.name), ...v.traits.map((t) => t.name)].join(" ")).includes(
          nq,
        ));
    if (tab === "trait") return traitViews.filter((v) => (rarity === "all" || String(v.rarity) === rarity) && match(v));
    if (tab === "ladder") return ladderViews.filter((v) => v.level === Number(level) && match(v));
    return [...smeechViews, ...smeechTraitViews].filter(match);
  }, [tab, rarity, trait, q, traitViews, smeechViews, smeechTraitViews, ladderViews]);

  const rarityCount = (r: string) => traitViews.filter((v) => (r === "all" ? true : String(v.rarity) === r)).length;

  return (
    <div>
      <div className="flex flex-col gap-3">
        <Segmented
          label="Loại đội hình"
          value={tab}
          onChange={(v) => {
            setTab(v);
            setTrait("all");
          }}
          options={[
            {
              value: "trait" as Tab,
              label: "Theo Lõi Tộc/Hệ",
              count: traitViews.length,
            },
            ...(ladderViews.length
              ? [
                  {
                    value: "ladder" as Tab,
                    label: "Thứ Hạng Tộc Hệ",
                    count: ladderViews.length,
                  },
                ]
              : []),
            {
              value: "smeech" as Tab,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  {smeechIcon && (
                    <Image src={smeechIcon} alt="" width={20} height={20} className="h-5 w-5 rounded-full" />
                  )}
                  Mở khóa Smeech
                </span>
              ),
              count: smeechViews.length + smeechTraitViews.length,
            },
          ]}
        />
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {tab === "trait" ? (
            <Segmented
              label="Bậc Lõi"
              value={rarity}
              onChange={setRarity}
              options={[
                {
                  value: "all" as RarityFilter,
                  label: "Mọi bậc",
                  count: rarityCount("all"),
                },
                ...([1, 2, 3] as const).map((r) => ({
                  value: String(r) as RarityFilter,
                  label: <span className={RARITY[r].text}>{RARITY[r].label}</span>,
                  count: rarityCount(String(r)),
                })),
              ]}
            />
          ) : tab === "ladder" ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <Segmented
                label="Cấp độ"
                value={level}
                onChange={setLevel}
                options={[
                  { value: "10" as const, label: "Cấp 10" },
                  { value: "9" as const, label: "Cấp 9" },
                ]}
              />
              <p className="text-sm text-white/60">
                Lõi tặng 1 Ấn ngẫu nhiên: mỗi đội hình xoay quanh một Ấn có thể nhận. Mốc thưởng 2 đến 10, rồi 13
                Tộc/Hệ.
              </p>
            </div>
          ) : (
            <p className="text-sm text-white/60">Cấp 9, trong giao tranh kích hoạt đủ 9 Tộc/Hệ không phải độc nhất.</p>
          )}
          <SearchInput
            label="Tìm đội hình"
            value={q}
            onChange={setQ}
            placeholder="Tìm theo Lõi, tướng, Tộc/Hệ…"
            className="lg:w-72"
          />
        </div>
        {
          <div
            role="radiogroup"
            aria-label={tab === "trait" ? "Lọc theo Tộc/Hệ" : "Lọc theo Ấn"}
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            <TraitPill
              active={trait === "all"}
              onClick={() => setTrait("all")}
              label={tab === "trait" ? "Mọi Tộc/Hệ" : "Mọi Ấn"}
            />
            {traitFilters
              .filter((t) =>
                (tab === "trait" ? traitViews : tab === "ladder" ? ladderViews : smeechTraitViews).some(
                  (v) => v.traitId === t.id,
                ),
              )
              .map((t) => (
                <TraitPill
                  key={t.id}
                  active={trait === t.id}
                  onClick={() => setTrait(t.id)}
                  label={t.name}
                  icon={t.icon}
                />
              ))}
          </div>
        }
      </div>

      <p ref={top} className="mt-4 mb-2 scroll-mt-24 text-sm text-white/55">
        {list.length} đội hình
      </p>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
          Không có đội hình nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="space-y-3">
          {list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((v) => (
            <li key={v.id}>
              <CompRow view={v} open={open === v.id} onToggle={() => setOpen(open === v.id ? null : v.id)} />
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        total={Math.ceil(list.length / PER_PAGE)}
        onChange={setPage}
        label="Phân trang đội hình"
        className="mt-6"
      />
    </div>
  );
}

function TraitPill({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={(e) => {
        onClick();
        centerInScroller(e.currentTarget);
      }}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm border px-3 text-sm transition ${
        active
          ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
          : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25"
      }`}
    >
      {icon && <Image src={icon} alt="" width={20} height={20} className="h-5 w-5" />}
      {label}
    </button>
  );
}

function CompRow({ view: v, open, onToggle }: { view: CompView; open: boolean; onToggle: () => void }) {
  const main = v.augments[0];
  const r = v.rarity;
  return (
    <article className={`surface overflow-hidden ${open ? "border-amber-300/30" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 p-3 text-left hover:bg-white/[0.03] sm:gap-4 sm:p-4 xl:grid-cols-[auto_minmax(14rem,1fr)_auto_auto]"
      >
        {/* Ô bậc + icon Lõi */}
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl sm:h-16 sm:w-16 ${
            r === 3
              ? "bg-gradient-to-br from-cyan-300/30 via-fuchsia-400/30 to-amber-300/30"
              : r === 2
                ? "bg-amber-400/20"
                : r === 1
                  ? "bg-slate-300/15"
                  : "bg-white/[0.06]"
          }`}
        >
          {main ? (
            <Image
              src={main.icon}
              alt=""
              width={44}
              height={44}
              className={`h-10 w-10 rounded-lg sm:h-11 sm:w-11 ${r ? RARITY[r].frame : ""}`}
            />
          ) : v.kind === "smeech" ? (
            <IconComps aria-hidden className="h-7 w-7 text-rose-300" />
          ) : null}
        </span>

        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display text-base font-bold sm:text-lg">{v.title}</span>
            {r && <RarityBadge rarity={r} className="py-0 text-[11px]" />}
            {v.status && (
              <Chip
                className={`py-0 text-[11px] ${v.status.ok ? "border-emerald-300/40 text-emerald-200" : "border-rose-300/40 text-rose-200"}`}
              >
                {v.status.text}
              </Chip>
            )}
          </span>
          <span className="mt-0.5 block truncate text-sm text-white/60">{v.subtitle}</span>
          <span className="mt-2 flex flex-wrap gap-1">
            {v.traits.slice(0, v.kind === "ladder" ? 14 : 7).map((t) => (
              <TraitBadge key={t.id} t={t} />
            ))}
          </span>
          {v.milestones && <MilestoneTrack milestones={v.milestones} compact className="mt-2" />}
        </span>

        {/* Chân dung lục giác (màn hình rộng) */}
        <span className="hidden flex-wrap justify-end gap-1 xl:flex xl:max-w-[38rem]">
          {v.units.map((u) => (
            <HexPortrait
              key={u.id}
              name={u.name}
              icon={u.icon}
              cost={u.cost}
              size={46}
              locked={u.locked}
              highlight={u.carry}
              items={u.items}
            />
          ))}
        </span>

        <IconChevronDown
          aria-hidden
          className={`h-5 w-5 shrink-0 text-white/50 transition ${open ? "rotate-180" : ""}`}
        />

        {/* Chân dung (điện thoại / máy tính bảng) */}
        <span className="col-span-3 flex flex-wrap gap-1 xl:hidden">
          {v.units.map((u) => (
            <HexPortrait
              key={u.id}
              name={u.name}
              icon={u.icon}
              cost={u.cost}
              size={40}
              locked={u.locked}
              highlight={u.carry}
              items={u.items}
            />
          ))}
        </span>
      </button>

      {open && <CompDetail v={v} />}
    </article>
  );
}

/** Tiến trình nhận thưởng theo mốc: ô sáng = đã nhận, ô viền = mốc kế tiếp. */
function MilestoneTrack({
  milestones,
  compact = false,
  className = "",
}: {
  milestones: NonNullable<CompView["milestones"]>;
  compact?: boolean;
  className?: string;
}) {
  const reached = milestones.filter((m) => m.reached).length;
  return (
    <span className={`block ${className}`}>
      {!compact && (
        <span className="mb-1.5 flex items-baseline justify-between text-xs text-white/60">
          <span className="font-semibold text-white/80">Tiến trình nhận thưởng</span>
          <span>
            {reached}/{milestones.length} phần thưởng
          </span>
        </span>
      )}
      <span role="list" className="flex gap-1" aria-label={`Đã nhận ${reached} trên ${milestones.length} phần thưởng`}>
        {milestones.map((m) => (
          <span
            role="listitem"
            key={m.value}
            className={`flex flex-1 items-center justify-center rounded-sm font-semibold tabular-nums ${
              compact ? "h-5 min-w-6 text-[10px]" : "h-7 min-w-7 text-xs"
            } ${
              m.reached
                ? "bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950"
                : m.next
                  ? "border border-dashed border-amber-300/70 text-amber-200"
                  : "bg-white/[0.06] text-white/45"
            }`}
            title={m.reached ? `Đã đạt mốc ${m.value}` : m.next ? `Mốc kế tiếp: ${m.value}` : `Mốc ${m.value}`}
          >
            {m.value}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Lộ trình theo cấp: tướng có trong shop ở từng cấp, tính cả Ấn nhận từ Lõi ở vòng 2-1. */
function LadderPath({ path, emblem }: { path: NonNullable<CompView["path"]>; emblem?: CompView["emblems"][number] }) {
  return (
    <div>
      <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-300/10 px-3 py-2 text-xs leading-relaxed text-amber-100">
        {emblem && <Image src={emblem.icon} alt="" width={20} height={20} className="h-5 w-5 shrink-0 rounded-sm" />}
        <span>
          Chọn Lõi ở vòng 2-1 (cấp 3){emblem && <>, nhận ngay {emblem.name}</>}. Mỗi cấp chỉ dùng tướng có tỉ lệ ra
          trong shop ở cấp đó. Lộ trình ưu tiên giữ tướng đi thẳng lên đội hình cuối, nên có lúc chấp nhận chưa kích mốc
          ở đầu trận. Hết tướng thì dùng phương án thay thế, số Tộc/Hệ giữ nguyên.
        </span>
      </p>
      <ol className="space-y-2">
        {path.map((st) => (
          <li key={st.level} className="flex gap-3 rounded-lg bg-white/[0.03] p-2.5">
            <span className="flex w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-md bg-white/[0.05] py-1.5 ring-1 ring-white/10">
              <span className="text-[10px] font-semibold text-white/55 uppercase">Cấp</span>
              <span className="text-lg leading-none font-extrabold tabular-nums">{st.level}</span>
              <span
                className={`rounded-sm px-1.5 text-[10px] font-bold tabular-nums ${
                  st.milestones.length
                    ? "bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950"
                    : "bg-white/[0.06] text-white/50"
                }`}
                title={st.milestones.length ? `Đạt mốc ${st.milestones.join(", ")}` : "Chưa lên mốc mới"}
              >
                {st.milestones.length
                  ? `Mốc ${st.milestones.join(", ")}`
                  : st.reached
                    ? `Giữ ${st.reached}`
                    : "Chưa kích"}
              </span>
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-emerald-300">Thêm</span>
                {st.add.map((c) => (
                  <HexPortrait key={c.id} name={c.name} icon={c.icon} cost={c.cost} size={32} locked={c.locked} />
                ))}
                <span className="text-xs text-white/75">{st.add.map((c) => c.name).join(", ")}</span>
                <span className="ml-auto text-[11px] text-white/45">{st.size} tướng trên bàn</span>
              </div>
              {st.remove.length > 0 && (
                <p className="text-xs text-rose-200/80">
                  <span className="font-semibold">Bán</span> {st.remove.map((c) => c.name).join(", ")}
                </p>
              )}
              {st.emblemHolder && emblem && (
                <p className="text-xs text-amber-200/90">
                  Đeo {emblem.name} cho <b>{st.emblemHolder}</b>
                </p>
              )}
              {st.add.some((c) => c.alternatives.length) && (
                <ul className="space-y-0.5 text-[11px] text-white/55">
                  {st.add
                    .filter((c) => c.alternatives.length)
                    .map((c) => (
                      <li key={c.id}>
                        Thay {c.name} bằng:{" "}
                        <span className="text-white/75">
                          {c.alternatives.map((a) => `${a.name} (${a.cost})`).join(", ")}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
              <ul className="flex flex-wrap gap-1">
                {st.traits.map((t) => (
                  <li
                    key={t.id}
                    className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] ${
                      t.isNew
                        ? "bg-amber-300/15 font-semibold text-amber-100 ring-1 ring-amber-300/40"
                        : "bg-white/[0.05] text-white/55"
                    }`}
                  >
                    {t.icon && <Image src={t.icon} alt="" width={12} height={12} className="h-3 w-3" />}
                    {t.name}
                    {t.viaEmblem && <span className="text-amber-300">(Ấn)</span>}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TraitBadge({ t }: { t: CompView["traits"][number] }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md py-0.5 pr-1.5 pl-0.5 text-xs font-semibold ${TRAIT_STYLE[t.style].className} ${
        t.highlight ? "ring-2 ring-amber-200 ring-offset-1 ring-offset-slate-950" : ""
      }`}
      title={t.name}
    >
      <Image src={t.icon} alt="" width={16} height={16} className="h-4 w-4 rounded-sm bg-slate-950/60 p-px" />
      {t.count} <span className="hidden sm:inline">{t.name}</span>
    </span>
  );
}

function CompDetail({ v }: { v: CompView }) {
  return (
    <div className="grid gap-3 border-t border-white/[0.07] p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        {v.augments.length > 0 && (
          <Panel title="Lõi Nâng Cấp" className="sm:col-span-2 lg:col-span-1 2xl:col-span-2">
            <ul className="space-y-2.5">
              {v.augments.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <Image
                    src={a.icon}
                    alt=""
                    width={40}
                    height={40}
                    className={`h-10 w-10 shrink-0 rounded-lg ${a.rarity ? RARITY[a.rarity].frame : ""}`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {a.name}
                      {a.rarity && (
                        <span className={`ml-2 text-xs ${RARITY[a.rarity].text}`}>{RARITY[a.rarity].label}</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed whitespace-pre-line text-white/65">{a.description}</p>
                  </div>
                </li>
              ))}
            </ul>
            {v.milestones && !v.path?.length && <MilestoneTrack milestones={v.milestones} className="mt-3" />}
            {v.quest && (
              <p
                className={`mt-3 rounded-lg px-3 py-2 text-xs ${v.quest.done ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-300/10 text-amber-100"}`}
              >
                {v.quest.text}
                {v.kind === "ladder"
                  ? ""
                  : v.quest.done
                    ? " (đội hình này đạt được)"
                    : " (cần nâng sao hoặc thêm Ấn để đạt)"}
              </p>
            )}
          </Panel>
        )}
        {v.path && v.path.length > 0 && (
          <Panel title="Lộ trình kích mốc Tộc/Hệ" className="sm:col-span-2 lg:col-span-1 2xl:col-span-2">
            <LadderPath path={v.path} emblem={v.emblems[0]} />
          </Panel>
        )}
        <Panel title="Tướng đầu trận">
          <ChampRow list={v.early} />
        </Panel>
        <Panel title="Tướng thay thế">
          {v.flex.length ? <ChampRow list={v.flex} /> : <p className="text-xs text-white/50">Không có</p>}
        </Panel>
        {v.emblems.length > 0 && (
          <Panel title="Ấn & cách ghép" className="sm:col-span-2 lg:col-span-1 2xl:col-span-2">
            <ul className="space-y-2">
              {v.emblems.map((e, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm">
                  <Image src={e.icon} alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
                  <span className="min-w-0">
                    <span className="font-semibold">{e.name}</span>{" "}
                    <span className="text-white/60">cho {e.holder}</span>
                    <span className="block text-xs text-white/50">{e.recipe}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      <Panel title="Bàn cờ mẫu">
        <MiniBoard rows={v.board.rows} cols={v.board.cols} units={v.board.units} cell={44} />
        <p className="mt-2 text-center text-xs text-white/45">Hàng trên là hàng đầu. Ô sáng là tướng chủ lực.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <ButtonLink href={v.href} icon={IconBuilder}>
            Mở trong Xếp đội hình
          </ButtonLink>
        </div>
        {v.units.some((u) => u.locked) && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-amber-100/80">
            <IconLock aria-hidden className="h-3.5 w-3.5" /> Có tướng cần mở khóa trong trận
          </p>
        )}
      </Panel>
    </div>
  );
}

function Panel({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-xl border border-white/[0.07] bg-slate-950/40 p-3 ${className}`}>
      <h4 className="mb-2.5 text-center text-xs font-semibold tracking-wide text-white/70 uppercase">{title}</h4>
      {children}
    </section>
  );
}

function ChampRow({ list }: { list: ChampMini[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {list.map((c) => (
        <HexPortrait key={c.id} name={c.name} icon={c.icon} cost={c.cost} size={44} locked={c.locked} showName />
      ))}
    </div>
  );
}
