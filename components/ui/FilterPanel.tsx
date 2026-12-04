import { IconClose } from "./icons";

/**
 * Khung bộ lọc dùng chung: ô tìm kiếm ở đầu, các hàng lọc có nhãn bên trái (trên điện thoại nhãn nằm trên),
 * chân khung hiện số kết quả và nút xóa bộ lọc.
 */
export function FilterPanel({
  search,
  children,
  count,
  onReset,
  className = "",
}: {
  search?: React.ReactNode;
  children: React.ReactNode;
  /** "50 đội hình", "345 Lõi Nâng Cấp"… */
  count?: React.ReactNode;
  /** có giá trị khi đang lọc: hiện nút Xóa bộ lọc */
  onReset?: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Bộ lọc"
      className={`rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.015] ${className}`}
    >
      {search && <div className="border-b border-white/[0.06] p-3">{search}</div>}
      <div className="divide-y divide-white/[0.06]">{children}</div>
      {(count !== undefined || onReset) && (
        <div className="flex min-h-11 items-center justify-between gap-3 rounded-b-2xl border-t border-white/[0.06] bg-black/20 px-3 py-1.5 text-sm">
          <span className="text-white/60">{count}</span>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex min-h-9 items-center gap-1 rounded-sm px-2 text-[13px] text-amber-200/90 transition hover:bg-amber-300/10 hover:text-amber-100"
            >
              <IconClose aria-hidden className="h-3.5 w-3.5" />
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Một hàng lọc: nhãn + nút chọn; `hint` là dòng giải thích nhỏ bên dưới. */
export function FilterRow({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-start sm:gap-4">
      <span className="shrink-0 pt-0.5 text-[11px] font-semibold tracking-wider text-white/45 uppercase sm:w-24 sm:pt-2.5">
        {label}
      </span>
      <div className="min-w-0 flex-1">
        {children}
        {hint && <p className="mt-1.5 text-xs leading-relaxed text-white/55">{hint}</p>}
      </div>
    </div>
  );
}
