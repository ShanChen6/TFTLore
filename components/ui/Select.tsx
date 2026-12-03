"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "./icons";

/**
 * Hộp chọn dùng chung (listbox tự dựng): danh sách xổ xuống nằm dưới nút, cách 6px,
 * không đè lên nút như select gốc của trình duyệt. Hỗ trợ bàn phím ↑ ↓ Home End Enter Esc.
 */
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
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (open)
      list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const openList = () => {
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  };
  const pick = (i: number) => {
    onChange(options[i].value);
    setOpen(false);
    button.current?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className={`relative inline-flex ${className}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${current?.label ?? ""}`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={`flex w-full items-center justify-between gap-2 rounded-full border bg-white/[0.04] pr-3 pl-3.5 text-left text-sm transition hover:border-white/25 focus-visible:border-amber-300/50 focus-visible:outline-none ${
          open ? "border-amber-300/50" : "border-white/10"
        } ${size === "sm" ? "min-h-11 sm:min-h-9" : "min-h-11"}`}
      >
        <span className="truncate">{current?.label}</span>
        <IconChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-white/50 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="scroll-thin absolute top-full right-0 z-30 mt-1.5 max-h-72 min-w-full overflow-y-auto rounded-2xl border border-white/10 bg-slate-900/95 p-1 shadow-xl shadow-black/40 backdrop-blur-xl"
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${id}-${i}`}
                data-index={i}
                role="option"
                aria-selected={selected}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(i)}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-sm whitespace-nowrap ${
                  i === active ? "bg-white/[0.08]" : ""
                } ${selected ? "text-amber-100" : "text-white/80"}`}
              >
                {o.label}
                {selected && <IconCheck aria-hidden className="h-4 w-4 shrink-0 text-amber-300" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
