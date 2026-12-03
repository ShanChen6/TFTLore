"use client";

import Image from "next/image";
import Select from "../ui/Select";
import SearchInput from "../ui/SearchInput";
import { useMemo, useState } from "react";
import { useDialogFocus } from "../useDialogFocus";
import HtmlText from "./HtmlText";
import { useSetDetails } from "./useSetDetails";
import type { ChampionDetail, ChampionView, TraitView } from "./view";
import { centerInScroller } from "../ui/centerInScroller";
import { IconLock as LockIcon, IconClose as X } from "../ui/icons";
import { costColor, costLabel, costShort } from "@/lib/ui";

/** Màu theo kiểu sát thương của vai trò: Phép = xanh lam, Vật Lý = cam, Hỗn Hợp = tím. */
const roleColor = (role: string) =>
  /Phép/.test(role) ? "text-sky-300" : /Vật Lý/.test(role) ? "text-orange-300" : "text-fuchsia-300";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export default function ChampionBrowser({
  setId,
  champions,
  traits,
}: {
  setId: string;
  champions: ChampionView[];
  traits: TraitView[];
}) {
  const [cost, setCost] = useState<number | null>(null);
  const [trait, setTrait] = useState<string>("");
  const [query, setQuery] = useState("");
  const [lockedOnly, setLockedOnly] = useState(false);
  const [selected, setSelected] = useState<ChampionView | null>(null);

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
      .filter((c) => !q || normalize(c.name).includes(q))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));
  }, [champions, cost, trait, query, lockedOnly]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Lọc theo giá">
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
              <LockIcon aria-hidden className="h-3.5 w-3.5" /> Mở khóa <span className="text-white/55">{unlockCount}</span>
            </FilterButton>
          )}
        </div>
        <Select
          value={trait}
          onChange={setTrait}
          label="Lọc theo Tộc/Hệ"
          options={[{ value: "", label: "Mọi Tộc/Hệ" }, ...sortedTraits.map((t) => ({ value: t.id, label: t.name }))]}
        />
        <SearchInput value={query} onChange={setQuery} label="Tìm tướng theo tên" placeholder="Tìm tướng…" className="sm:order-first sm:w-56" />
      </div>

      <p className="mt-3 text-xs text-white/50">{visible.length} tướng</p>

      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
        {visible.map((c, i) => (
          <li key={c.id}>
            <button
              onClick={() => setSelected(c)}
              aria-haspopup="dialog"
              className={`group w-full overflow-hidden rounded-xl border-2 bg-slate-900 text-left shadow-lg shadow-black/30 transition motion-safe:hover:-translate-y-0.5 hover:shadow-fuchsia-500/10 ${costColor(c.cost).border}`}
            >
              <div className="relative aspect-square">
                {/* 4 ảnh đầu nằm trong màn hình đầu tiên: tải ngay để cải thiện LCP */}
                <Image
                  src={c.icon}
                  alt={c.name}
                  fill
                  sizes="128px"
                  className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
                  priority={i < 4}
                />
                <span
                  className={`absolute top-1 right-1 rounded px-1 text-[10px] font-bold ${costColor(c.cost).bg}`}
                >
                  {costShort(c.cost)}
                </span>
                {c.unlock && (
                  <span
                    className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded bg-fuchsia-700/90 px-1 text-[10px] font-semibold"
                    title={`Cần mở khóa: ${c.unlock.condition}`}
                  >
                    <LockIcon className="h-3 w-3" /> Mở khóa
                  </span>
                )}
              </div>
              <div className="px-1.5 py-1">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                {c.role && <p className={`truncate text-[11px] font-medium ${roleColor(c.role)}`}>{c.role}</p>}
                <p className="truncate text-xs text-white/50">
                  {c.traits.map((t) => traitById.get(t)?.name ?? t).join(", ")}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {selected && (
        <ChampionModal setId={setId} champ={selected} traitById={traitById} onClose={() => setSelected(null)} />
      )}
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
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition sm:min-h-9 ${
        active ? "border-amber-300 bg-amber-300/15 text-amber-100" : "border-white/15 hover:border-white/40"
      }`}
    >
      {children}
    </button>
  );
}

function ChampionModal({
  setId,
  champ,
  traitById,
  onClose,
}: {
  setId: string;
  champ: ChampionView;
  traitById: Map<string, TraitView>;
  onClose: () => void;
}) {
  const dialogRef = useDialogFocus<HTMLDivElement>(onClose);

  const { details, error } = useSetDetails(setId);
  const detail = details?.champions[champ.id];
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={champ.name}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl outline-none overflow-y-auto rounded-t-3xl border border-white/10 bg-slate-900 shadow-2xl shadow-black/60 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-48 sm:h-56">
          <Image src={champ.icon} alt="" fill sizes="672px" className="object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-base hover:bg-black/90"
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-4">
            <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${costColor(champ.cost).bg}`}>
              {costLabel(champ.cost)}
            </span>
            <h3 className="mt-1 text-2xl font-bold">{champ.name}</h3>
            {champ.role && <p className={`text-sm font-medium ${roleColor(champ.role)}`}>{champ.role}</p>}
            <div className="mt-1 flex flex-wrap gap-1.5">
              {champ.traits.map((id) => {
                const t = traitById.get(id);
                return (
                  <span key={id} className="flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-xs">
                    {t?.icon && <Image src={t.icon} alt="" width={14} height={14} />}
                    {t?.name ?? id}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-5 p-4">
          {champ.unlock && <UnlockBox unlock={champ.unlock} />}
          {detail ? (
            <ChampionDetailBody detail={detail} />
          ) : (
            <p className="py-8 text-center text-sm text-white/50">
              {error ? "Không tải được chi tiết tướng." : "Đang tải chi tiết…"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function UnlockBox({ unlock }: { unlock: NonNullable<ChampionView["unlock"]> }) {
  return (
    <div className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/10 p-3">
      <p className="text-sm font-semibold text-fuchsia-200">
        <LockIcon aria-hidden className="-mt-0.5 mr-1 inline h-4 w-4 align-middle" /> Tướng mở khóa
        {!unlock.verified && (
          <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-xs font-normal text-white/70">
            Chưa xác minh
          </span>
        )}
      </p>
      <p className="mt-1 text-sm text-white/85">
        Không bán sẵn trong cửa hàng. Điều kiện mở khóa: {unlock.condition}
      </p>
      {unlock.source && <p className="mt-1 text-xs text-white/55">Nguồn: {unlock.source}</p>}
    </div>
  );
}

function ChampionDetailBody({ detail }: { detail: ChampionDetail }) {
  const s = detail.stats;
  const hasStats = Object.values(s).some((v) => v != null && (typeof v !== "object" || v.max != null));
  if (!hasStats && !detail.ability.name && !detail.ability.html) {
    return (
      <p className="py-6 text-center text-sm text-white/55">
        Chưa có chỉ số và kỹ năng chính thức. Dữ liệu sẽ được cập nhật khi Riot công bố.
      </p>
    );
  }
  const stats: [string, string | number | null][] = [
    ...(s.hp != null ? [["Máu", s.hp] as [string, number]] : []),
    ["Năng lượng", s.mana.max == null ? null : `${s.mana.initial ?? 0}/${s.mana.max}`],
    ["Giáp", s.armor],
    ["Kháng phép", s.mr],
    ["Sát thương", s.adByStar ? s.adByStar.join("/") : s.ad],
    ["Tốc độ đánh", s.as],
    ["Tầm đánh", s.range],
  ];
  return (
    <>
      <dl className="grid grid-cols-3 gap-2 text-center sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white/5 px-1 py-2">
            <dt className="text-xs text-white/50">{label}</dt>
            <dd className="font-mono text-sm">{value ?? "Chưa có"}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h4 className="font-semibold text-amber-200">{detail.ability.name || "Kỹ năng"}</h4>
        {detail.ability.html ? (
          <>
            <p className="mt-1 text-sm leading-relaxed text-white/80">
              <HtmlText html={detail.ability.html} />
            </p>
            <p className="mt-1 text-xs text-white/55">
              Giá trị dạng a / b / c tương ứng 1★ / 2★ / 3★. Dấu “?” là giá trị được tính trong trận.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-white/55">Mô tả kỹ năng đang được cập nhật.</p>
        )}
      </div>

      {detail.ability.variables.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-white/50">
                <th className="py-1 font-normal">Chỉ số kỹ năng</th>
                <th className="py-1 text-right font-normal">1★</th>
                <th className="py-1 text-right font-normal">2★</th>
                <th className="py-1 text-right font-normal">3★</th>
              </tr>
            </thead>
            <tbody>
              {detail.ability.variables.map((v) => (
                <tr key={v.name} className="border-t border-white/5">
                  <td className="py-1 font-mono text-xs text-white/70">{v.name}</td>
                  {v.values.map((x, i) => (
                    <td key={i} className="py-1 text-right font-mono">
                      {x}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
