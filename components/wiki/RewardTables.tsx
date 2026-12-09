"use client";

import { useState } from "react";
import { Segmented } from "../ui";
import type { RewardCell, RewardEntry, RewardSection } from "@/lib/rewards";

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
        {!r.icon && r.qty && (
          <span className="ml-1 font-semibold text-amber-200">{r.qty}</span>
        )}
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
  if (typeof c === "string")
    return <span className="font-semibold text-white/85">{c}</span>;
  if (!c.items?.length) return <Reward r={c} />;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
      {c.items.map((it, i) => {
        const prev = c.items![i - 1];
        // giữa hai phần thưởng liền nhau là "+", chữ nối (vd "hoặc") giữ nguyên
        const plus =
          i > 0 && typeof it !== "string" && typeof prev !== "string";
        return (
          <span key={i} className="inline-flex items-center gap-2">
            {plus && (
              <span aria-hidden className="text-white/35">
                +
              </span>
            )}
            {typeof it === "string" ? (
              <span className="text-xs text-white/55 italic">{it}</span>
            ) : (
              <Reward r={it} />
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Bảng phần thưởng của các cơ chế trong mùa (Bling, kỷ lục 8-Bit, Cấp Phấn Khích...). */
export default function RewardTables({
  sections,
}: {
  sections: RewardSection[];
}) {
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
                <img
                  src={x.tab.icon}
                  alt=""
                  width={20}
                  height={20}
                  className="h-5 w-5 rounded-sm object-cover"
                />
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
            {s.subtitle && (
              <p className="text-sm text-white/55">{s.subtitle}</p>
            )}
          </div>
        </div>
        {s.intro && (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75">
            {s.intro}
          </p>
        )}

        <div
          className={`mt-5 grid gap-3 ${s.tables.length > 1 ? "grid-cols-[repeat(auto-fit,minmax(min(100%,26rem),1fr))]" : "max-w-4xl"}`}
        >
          {s.tables.map((t, ti) => (
            <div key={ti} className="surface flex flex-col overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                <h4 className="font-semibold">{t.caption}</h4>
                {t.badge && (
                  <span className="chip border-amber-300/30 text-amber-100">
                    {t.badge}
                  </span>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] tracking-wide text-white/45 uppercase">
                    {t.columns.map((c, ci) => (
                      <th
                        key={c}
                        scope="col"
                        className={
                          ci === 0
                            ? "w-px px-4 pt-2 font-medium whitespace-nowrap"
                            : "pt-2 pr-4 font-medium"
                        }
                      >
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((row, ri) => (
                    <tr
                      key={ri}
                      className="border-t border-white/[0.05] first:border-t-0"
                    >
                      {row.map((c, ci) => (
                        <td
                          key={ci}
                          className={
                            ci === 0 && row.length > 1
                              ? "w-px px-4 py-2.5 align-middle whitespace-nowrap tabular-nums"
                              : "py-2.5 pr-4 align-middle"
                          }
                        >
                          <Cell c={c} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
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
