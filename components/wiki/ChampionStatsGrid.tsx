import type { ChampionStats } from "@/lib/types";

const byStar = (arr: number[] | undefined, one: number | null | undefined) =>
  arr && arr.length > 1 ? arr.join("/") : (one ?? null);

/** Danh sách chỉ số tướng dùng chung cho thẻ tướng và trang chi tiết. */
export function statRows(s: ChampionStats): [string, string | number | null][] {
  return [
    ["Máu", byStar(s.hpByStar, s.hp)],
    ["Sát thương", byStar(s.adByStar, s.ad)],
    ["Sức mạnh phép", s.ap ?? null],
    ["Giáp", s.armor],
    ["Kháng phép", s.mr],
    ["Tốc độ đánh", s.as],
    ["Tỷ lệ chí mạng", s.crit != null ? `${s.crit}%` : null],
    ["Sát thương chí mạng", s.critDmg != null ? `${s.critDmg}%` : null],
    ["Tầm đánh", s.range != null ? `${s.range} ô` : null],
    ["Năng lượng", s.mana.max == null ? null : `${s.mana.initial ?? 0}/${s.mana.max}`],
  ];
}

export const hasStats = (s?: ChampionStats) => !!s && statRows(s).some(([, v]) => v != null);

export default function ChampionStatsGrid({ stats, compact = false }: { stats: ChampionStats; compact?: boolean }) {
  const rows = statRows(stats).filter(([, v]) => v != null);
  return (
    <dl className={compact ? "grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs" : "grid grid-cols-2 gap-2 sm:grid-cols-3"}>
      {rows.map(([label, value]) =>
        compact ? (
          <div key={label} className="flex items-baseline justify-between gap-2 border-b border-white/[0.06] pb-1">
            <dt className="text-white/55">{label}</dt>
            <dd className="font-mono text-white/90">{value}</dd>
          </div>
        ) : (
          <div key={label} className="rounded-xl bg-white/[0.04] px-3 py-2">
            <dt className="text-xs text-white/55">{label}</dt>
            <dd className="mt-0.5 font-mono text-sm text-white">{value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}
