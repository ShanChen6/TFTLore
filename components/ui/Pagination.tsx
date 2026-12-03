"use client";

import { IconChevronLeft, IconChevronRight } from "./icons";

/** Danh sách số trang rút gọn: 1 … 4 5 6 … 12 */
function pageList(page: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (page >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => set.add(p));
  const pages = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/** Phân trang dùng chung. page bắt đầu từ 1. */
export default function Pagination({
  page,
  total,
  onChange,
  label = "Phân trang",
  className = "",
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
  label?: string;
  className?: string;
}) {
  if (total <= 1) return null;
  const btn =
    "inline-flex h-11 min-w-11 items-center justify-center rounded-full border text-sm tabular-nums transition sm:h-9 sm:min-w-9";
  const idle = "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:text-white";
  return (
    <nav aria-label={label} className={`flex flex-wrap items-center justify-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Trang trước"
        className={`${btn} ${idle} disabled:pointer-events-none disabled:opacity-35`}
      >
        <IconChevronLeft aria-hidden className="h-4 w-4" />
      </button>
      {pageList(page, total).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-white/40">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            aria-label={`Trang ${p}`}
            className={`${btn} px-2 ${p === page ? "border-amber-300/60 bg-amber-300/15 text-amber-100" : idle}`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= total}
        aria-label="Trang sau"
        className={`${btn} ${idle} disabled:pointer-events-none disabled:opacity-35`}
      >
        <IconChevronRight aria-hidden className="h-4 w-4" />
      </button>
    </nav>
  );
}
