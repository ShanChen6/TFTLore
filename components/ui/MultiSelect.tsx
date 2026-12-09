"use client";

import { CONTROL_H } from "@/lib/ui";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { IconCheck, IconChevronDown, IconClose, IconSearch } from "./icons";

export interface MultiOption<T extends string> {
  value: T;
  label: string;
  /** Ảnh nhỏ (Ấn, Tộc/Hệ…) */
  icon?: string;
  /** Hình tùy biến thay cho `icon` (vd. chân dung lục giác của tướng) */
  visual?: React.ReactNode;
  /** Tiêu đề nhóm (vd. "1 vàng"): các ô cùng nhóm nằm chung một hàng có nhãn */
  group?: string;
  /** Mờ đi, không chọn được (vd. tướng không có trong nhóm Collab còn khớp) */
  disabled?: boolean;
}

/**
 * Hộp chọn nhiều giá trị dạng lưới ô icon trong danh sách xổ xuống (chọn Ấn, tướng…), thay cho việc trải hết lựa chọn
 * ra trang. Nút hiện icon các mục đã chọn. Có ô tìm kiếm, giới hạn số mục (`max`) và một ô đặc biệt tùy chọn
 * (`special`, vd. "Không có Ấn"). Bấm ra ngoài hoặc Esc để đóng.
 */
export default function MultiSelect<T extends string>({
  label,
  prefix,
  placeholder,
  options,
  value,
  onChange,
  max,
  search = false,
  special,
  hint,
  open: openProp,
  onOpenChange,
  className = "",
  panelClassName = "",
  tileClassName = "",
  closeOnPick = false,
}: {
  label: string;
  prefix?: string;
  placeholder: string;
  options: MultiOption<T>[];
  value: T[];
  onChange: (v: T[]) => void;
  max?: number;
  search?: boolean;
  special?: { label: string; active: boolean; onSelect: () => void; visual?: React.ReactNode };
  /** Dòng giải thích nhỏ trên lưới */
  hint?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Bề rộng khung xổ xuống */
  panelClassName?: string;
  /** Kích thước ô */
  tileClassName?: string;
  /** Đóng ngay sau khi chọn (khi chỉ cần một mục) */
  closeOnPick?: boolean;
}) {
  const id = useId();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
  };
  const [q, setQ] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // mở từ nút khác (vd. nút "Chọn Ấn" giữa khung): đưa hộp chọn lên gần đầu màn hình, dưới các thanh dính
    const top = button.current?.getBoundingClientRect().top ?? 0;
    if (top < 120 || top > window.innerHeight * 0.45) window.scrollBy({ top: top - 130, behavior: "smooth" });
    // màn hình cảm ứng: không tự bật bàn phím ảo
    if (search && window.matchMedia("(pointer: fine)").matches) input.current?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const shown = useMemo(() => {
    const nq = norm(q.trim());
    return nq ? options.filter((o) => norm(o.label).includes(nq)) : options;
  }, [options, q]);
  const groups = useMemo(() => {
    const out: { name?: string; items: MultiOption<T>[] }[] = [];
    for (const o of shown) {
      if (!out.length || out.at(-1)!.name !== o.group) out.push({ name: o.group, items: [] });
      out.at(-1)!.items.push(o);
    }
    return out;
  }, [shown]);

  const chosen = value.map((v) => options.find((o) => o.value === v)).filter((o): o is MultiOption<T> => !!o);
  const full = max !== undefined && value.length >= max;
  const toggle = (v: T) => {
    const on = value.includes(v);
    const next = on ? value.filter((x) => x !== v) : max === 1 ? [v] : [...value, v].slice(-(max ?? Infinity));
    onChange(next);
    if (closeOnPick && !on) setOpen(false);
  };

  const tile = (active: boolean, disabled = false) =>
    `relative flex flex-col items-center gap-1 rounded-md border px-1 py-1.5 text-center text-[11px] leading-tight transition disabled:cursor-not-allowed ${
      active
        ? "border-amber-300/70 bg-amber-300/15 text-amber-100"
        : disabled
          ? "border-transparent opacity-30 grayscale"
          : "border-white/10 bg-white/[0.03] text-white/75 hover:border-white/30 hover:text-white"
    } ${tileClassName}`;

  return (
    <div ref={root} className={`relative inline-flex ${className}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={`${label}: ${chosen.length ? chosen.map((o) => o.label).join(", ") : special?.active ? special.label : placeholder}`}
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center justify-between gap-2 rounded-sm border bg-white/[0.04] pr-3 pl-3 text-left text-sm transition hover:border-white/25 focus-visible:border-amber-300/50 focus-visible:outline-none ${
          open ? "border-amber-300/50" : chosen.length || special?.active ? "border-amber-300/35" : "border-white/10"
        } ${CONTROL_H.md}`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {prefix && <span className="shrink-0 text-white/45">{prefix}</span>}
          {chosen.length ? (
            <>
              <span className="flex shrink-0 -space-x-1">
                {chosen.map((o) =>
                  o.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={o.value}
                      src={o.icon}
                      alt=""
                      width={20}
                      height={20}
                      className="h-5 w-5 rounded-sm bg-slate-950 ring-1 ring-slate-950"
                    />
                  ) : null,
                )}
              </span>
              <span className="truncate text-amber-100">
                {chosen.length === 1 ? chosen[0].label : chosen.map((o) => o.label).join(", ")}
              </span>
            </>
          ) : special?.active ? (
            <span className="truncate text-amber-100">{special.label}</span>
          ) : (
            <span className="truncate text-white/60">{placeholder}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {max !== undefined && max > 1 && chosen.length > 0 && (
            <span className="rounded-sm bg-amber-300/15 px-1 text-[11px] font-semibold text-amber-200 tabular-nums">
              {chosen.length}/{max}
            </span>
          )}
          <IconChevronDown aria-hidden className={`h-4 w-4 text-white/50 transition ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open && (
        <div
          id={`${id}-panel`}
          role="dialog"
          aria-label={label}
          className={`absolute inset-x-0 top-full z-30 mt-1.5 sm:right-auto sm:w-[min(calc(100vw-3rem),34rem)] rounded-xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-black/50 backdrop-blur-xl ${panelClassName}`}
        >
          {(search || hint) && (
            <div className="space-y-2 border-b border-white/[0.07] p-2.5">
              {search && (
                <label className="flex h-9 items-center gap-2 rounded-sm border border-white/10 bg-white/[0.04] px-2.5 focus-within:border-amber-300/50">
                  <IconSearch aria-hidden className="h-4 w-4 shrink-0 text-white/45" />
                  <input
                    ref={input}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Tìm theo tên…"
                    aria-label={`Tìm trong ${label}`}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/35 focus-visible:outline-none"
                  />
                  {q && (
                    <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQ("")}>
                      <IconClose aria-hidden className="h-3.5 w-3.5 text-white/50" />
                    </button>
                  )}
                </label>
              )}
              {hint && <p className="text-xs leading-relaxed text-white/55">{hint}</p>}
            </div>
          )}
          <div className="scroll-thin max-h-[min(60vh,26rem)] space-y-2.5 overflow-y-auto p-2.5">
            {special && !q && (
              <button
                type="button"
                aria-pressed={special.active}
                onClick={() => {
                  special.onSelect();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left text-sm transition ${
                  special.active
                    ? "border-amber-300/70 bg-amber-300/15 text-amber-100"
                    : "border-dashed border-white/20 text-white/75 hover:border-white/40 hover:text-white"
                }`}
              >
                {special.visual}
                <span className="flex-1">{special.label}</span>
                {special.active && <IconCheck aria-hidden className="h-4 w-4 text-amber-300" />}
              </button>
            )}
            {groups.map((g, gi) => (
              <div key={g.name ?? gi} role="group" aria-label={g.name ?? label}>
                {g.name && (
                  <p className="mb-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">{g.name}</p>
                )}
                <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1">
                  {g.items.map((o) => {
                    const i = value.indexOf(o.value);
                    const on = i >= 0;
                    const disabled = !on && (!!o.disabled || (full && max !== 1));
                    return (
                      <button
                        key={o.value}
                        type="button"
                        aria-pressed={on}
                        disabled={disabled}
                        onClick={() => toggle(o.value)}
                        className={tile(on, disabled)}
                      >
                        {o.visual ??
                          (o.icon && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={o.icon} alt="" width={28} height={28} className="h-7 w-7 rounded-sm" />
                          ))}
                        <span className="line-clamp-2 w-full">{o.label}</span>
                        {on && (max ?? 2) > 1 && value.length > 1 && (
                          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-amber-300 px-0.5 text-[10px] font-bold text-slate-950">
                            {i + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {!shown.length && <p className="py-4 text-center text-sm text-white/50">Không tìm thấy.</p>}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-2.5 py-2 text-xs">
            <span className="text-white/55">
              {max !== undefined && max > 1 ? `Đã chọn ${value.length}/${max}` : chosen.length ? "Đã chọn" : ""}
            </span>
            <span className="flex gap-1.5">
              {value.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="flex min-h-8 items-center rounded-sm px-2.5 text-amber-200/90 transition hover:bg-amber-300/10"
                >
                  Bỏ chọn
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                }}
                className="flex min-h-8 items-center rounded-sm bg-amber-300 px-3 font-semibold text-slate-950 transition hover:bg-amber-200"
              >
                Xong
              </button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export type MultiSelectProps = Parameters<typeof MultiSelect<string>>[0];
