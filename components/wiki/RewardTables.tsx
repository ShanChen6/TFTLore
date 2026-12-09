"use client";

import { useState } from "react";
import { Segmented } from "../ui";
import type { RewardCell, RewardEntry, RewardSection, RewardTable } from "@/lib/rewards";

/** Một phần thưởng: icon (kèm số lượng ở góc), tên và nhãn sao. */
function Reward({ r }: { r: RewardEntry }) {
  const label = r.name ?? r.text;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {r.icon && (
        <span className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={r.icon}
            alt=""
            width={32}
            height={32}
            loading="lazy"
            className="h-8 w-8 rounded-md bg-slate-800 object-cover"
          />
          {r.qty && (
            <span className="absolute -right-1.5 -bottom-1.5 rounded bg-slate-950/90 px-1 text-[11px] leading-4 font-bold text-amber-200 ring-1 ring-white/10">
              {r.qty}
            </span>
          )}
        </span>
      )}
      <span className="min-w-0 leading-tight">
        <span className="text-white/90">{label}</span>
        {!r.icon && r.qty && <span className="ml-1 font-semibold text-amber-200">{r.qty}</span>}
        {r.tag && (
          <span className="ml-1.5 rounded bg-amber-300/15 px-1.5 py-px text-[11px] font-semibold whitespace-nowrap text-amber-200">
            {r.tag}
          </span>
        )}
        {r.sub && <span className="block text-xs text-white/50">{r.sub}</span>}
      </span>
    </span>
  );
}

function Cell({ c }: { c: RewardCell }) {
  if (typeof c === "string") return <span className="font-semibold text-white/85">{c}</span>;
  if (!c.items?.length) return <Reward r={c} />;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
      {c.items.map((it, i) => {
        const prev = c.items![i - 1];
        // giữa hai phần thưởng liền nhau là "+", chữ nối (vd "hoặc") giữ nguyên
        const plus = i > 0 && typeof it !== "string" && typeof prev !== "string";
        return (
          <span key={i} className="inline-flex items-center gap-2">
            {plus && (
              <span aria-hidden className="text-white/35">
                +
              </span>
            )}
            {typeof it === "string" ? <span className="text-xs text-white/55 italic">{it}</span> : <Reward r={it} />}
          </span>
        );
      })}
    </span>
  );
}

/** Bảng phần thưởng của các cơ chế trong mùa (Bling, kỷ lục 8-Bit, Cấp Phấn Khích...). */
export default function RewardTables({ sections }: { sections: RewardSection[] }) {
  const [active, setActive] = useState(sections[0].id);
  const s = sections.find((x) => x.id === active) ?? sections[0];

  return (
    <div>
      <Segmented
        label="Cơ chế"
        value={s.id}
        onChange={setActive}
        options={sections.map((x) => ({
          value: x.id,
          label: (
            <>
              {x.tab.icon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={x.tab.icon} alt="" width={20} height={20} className="h-5 w-5 rounded-sm object-cover" />
              )}
              {x.tab.label}
            </>
          ),
        }))}
      />

      <section aria-labelledby={`reward-${s.id}`} className="mt-5">
        <div className="flex items-start gap-3">
          {s.icon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={s.icon}
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-lg bg-slate-800 object-cover"
            />
          )}
          <div className="min-w-0">
            <h3 id={`reward-${s.id}`} className="text-xl font-semibold">
              {s.title}
            </h3>
            {s.subtitle && <p className="text-sm text-white/55">{s.subtitle}</p>}
          </div>
        </div>
        {s.intro && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75">{s.intro}</p>}

        {s.tables.length > 1 ? <RewardMatrix tables={s.tables} /> : <RewardTiles t={s.tables[0]} />}
        {!!s.notes?.length && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/60">
            {s.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Một kết quả: nhãn (tỷ lệ, cấp…) ở trên, phần thưởng ở dưới. */
function Outcome({ row, className = "" }: { row?: RewardCell[]; className?: string }) {
  if (!row) return <div aria-hidden className={`hidden lg:block ${className}`} />;
  const label = row.length > 1 ? row[0] : undefined;
  const rest = row.length > 1 ? row.slice(1) : row;
  return (
    <div className={`flex min-w-0 items-start gap-3 text-sm sm:block sm:space-y-2 ${className}`}>
      {label !== undefined && (
        <span className="inline-flex shrink-0 rounded-sm bg-amber-300/15 px-1.5 py-0.5 text-xs font-bold text-amber-200 tabular-nums">
          {typeof label === "string" ? label : (label.name ?? label.text)}
        </span>
      )}
      {rest.map((c, i) => (
        <div key={i} className="min-w-0">
          <Cell c={c} />
        </div>
      ))}
    </div>
  );
}

/**
 * Nhiều bảng (mỗi bậc/kỷ lục một bảng): mỗi bảng một hàng, các kết quả là các cột rộng bằng nhau, thẳng cột giữa các
 * hàng. Ô thiếu để trống cho đều. Điện thoại: tên bậc ở trên, kết quả xếp 1–2 cột.
 */
function RewardMatrix({ tables }: { tables: RewardTable[] }) {
  const n = Math.min(8, Math.max(...tables.map((t) => t.rows.length)));
  return (
    <div className="surface mt-5 overflow-hidden">
      {tables.map((t, ti) => (
        <div key={ti} className="grid border-t border-white/[0.07] first:border-t-0 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="flex items-center justify-between gap-2 bg-white/[0.025] px-4 py-3 lg:flex-col lg:items-start lg:justify-center lg:border-r lg:border-white/[0.07]">
            <h4 className="text-sm leading-snug font-semibold">{t.caption}</h4>
            {t.badge && <span className="chip shrink-0 border-amber-300/30 text-amber-100">{t.badge}</span>}
          </div>
          <div
            className={`grid grid-cols-1 ${n > 1 ? "sm:grid-cols-2" : ""} lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]`}
            style={{ "--n": n } as React.CSSProperties}
          >
            {Array.from({ length: Math.max(n, t.rows.length) }, (_, i) => (
              <Outcome
                key={i}
                row={t.rows[i]}
                className="border-white/[0.05] px-4 py-2.5 not-first:border-t sm:py-3 sm:not-first:border-t-0 sm:border-l sm:first:border-l-0 lg:border-l"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Một bảng nhiều dòng (vd. Cấp Phấn Khích): mỗi dòng một ô, lưới nhiều cột, ô cùng hàng cao bằng nhau. */
function RewardTiles({ t }: { t: RewardTable }) {
  return (
    <div className="mt-5">
      {t.caption && <h4 className="mb-2 text-sm font-semibold text-white/80">{t.caption}</h4>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-2">
        {t.rows.map((row, i) => (
          <Outcome key={i} row={row} className="surface p-3" />
        ))}
      </div>
    </div>
  );
}
