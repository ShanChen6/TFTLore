"use client";

import { IconSearch } from "./icons";
import { CONTROL_H } from "@/lib/ui";

/** Ô tìm kiếm dùng chung (bỏ dấu khi so khớp là việc của nơi dùng). */
export default function SearchInput({
  value,
  onChange,
  label,
  placeholder,
  className = "",
  size = "md",
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  /** Cùng cỡ với Select/Segmented đặt cạnh. */
  size?: "sm" | "md";
}) {
  return (
    <label className={`relative block ${/(^|\s)w-/.test(className) ? "" : "w-full"} ${className}`}>
      <span className="sr-only">{label}</span>
      <IconSearch
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${CONTROL_H[size]} w-full rounded-sm border border-white/10 bg-white/[0.04] pr-4 pl-10 text-sm placeholder:text-white/40 focus:border-amber-300/50 focus:outline-none`}
      />
    </label>
  );
}
