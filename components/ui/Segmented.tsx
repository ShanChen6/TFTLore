"use client";

import { centerInScroller } from "./centerInScroller";

/** Nhóm nút chọn một (bộ lọc dạng tab). */
export default function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode; count?: number }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex gap-1 overflow-x-auto pb-1 ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={(e) => {
              onChange(o.value);
              centerInScroller(e.currentTarget);
            }}
            className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition ${
              active
                ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:text-white"
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={active ? "text-amber-200/80" : "text-white/50"}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
