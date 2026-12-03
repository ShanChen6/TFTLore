"use client";

import { IconChevronDown } from "./icons";

/** Hộp chọn dùng chung: giữ thẻ select gốc (dễ dùng trên điện thoại), danh sách xổ xuống theo nền tối. */
export default function Select<T extends string>({
  value,
  onChange,
  label,
  options,
  className = "",
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  label: string;
  options: { value: T; label: string }[];
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        className={`w-full appearance-none rounded-full border border-white/10 bg-white/[0.04] pr-9 pl-3.5 text-sm [color-scheme:dark] hover:border-white/25 focus:border-amber-300/50 focus:outline-none ${
          size === "sm" ? "min-h-11 sm:min-h-9" : "min-h-11"
        }`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-slate-900 text-white">
            {o.label}
          </option>
        ))}
      </select>
      <IconChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-white/50" />
    </span>
  );
}
