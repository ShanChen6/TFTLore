import type { TraitStyle } from "./types";

/** Màu viền/nhãn theo giá tướng. `bg` đã gồm màu chữ đạt chuẩn tương phản. */
export function costColor(cost: number): { border: string; text: string; bg: string } {
  switch (cost) {
    case 1:
      return { border: "border-slate-400", text: "text-slate-300", bg: "bg-slate-600 text-white" };
    case 2:
      return { border: "border-emerald-500", text: "text-emerald-300", bg: "bg-emerald-700 text-white" };
    case 3:
      return { border: "border-sky-500", text: "text-sky-300", bg: "bg-sky-700 text-white" };
    case 4:
      return { border: "border-fuchsia-500", text: "text-fuchsia-300", bg: "bg-fuchsia-700 text-white" };
    case 5:
      return { border: "border-amber-400", text: "text-amber-300", bg: "bg-amber-400 text-slate-950" };
    case 7: // tướng 7 vàng (Mùa 19)
      return {
        border: "border-rose-400",
        text: "text-rose-300",
        bg: "bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white",
      };
    case 0: // chưa rõ giá (dữ liệu sơ bộ)
      return { border: "border-white/25", text: "text-white/60", bg: "bg-slate-700 text-white" };
    default:
      return { border: "border-rose-400", text: "text-rose-300", bg: "bg-rose-700 text-white" };
  }
}

/** Nhãn giá: "3 vàng", hoặc "Chưa rõ giá" với dữ liệu sơ bộ (giá 0). */
export function costLabel(cost: number): string {
  return cost > 0 ? `${cost} vàng` : "Chưa rõ giá";
}

/** Ký hiệu giá ngắn trên thẻ tướng. */
export function costShort(cost: number): string {
  return cost > 0 ? String(cost) : "?";
}

export const TRAIT_STYLE: Record<TraitStyle, { label: string; className: string }> = {
  bronze: { label: "Đồng", className: "bg-[#a0715e] text-white" },
  silver: { label: "Bạc", className: "bg-[#9fb2bf] text-slate-900" },
  gold: { label: "Vàng", className: "bg-[#e2b33e] text-slate-900" },
  prismatic: {
    label: "Kim Cương",
    className: "bg-gradient-to-br from-cyan-200 via-fuchsia-200 to-amber-200 text-slate-900",
  },
  unique: { label: "Độc nhất", className: "bg-[#e07b39] text-white" },
};

export function formatDate(iso: string | null): string {
  if (!iso) return "Chưa rõ";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Ảnh tướng thu nhỏ 128px (sinh bởi scripts/fetch-assets.mjs) cho chỗ hiển thị icon nhỏ. */
export function thumb(icon: string): string {
  return /\/champions\/[^/]+\.webp$/.test(icon) && !icon.endsWith("-sm.webp")
    ? icon.replace(/\.webp$/, "-sm.webp")
    : icon;
}

/** Bậc Lõi Nâng Cấp: 1 Bạc, 2 Vàng, 3 Kim Cương. `frame` = viền icon, `chip` = nhãn. */
export const RARITY: Record<1 | 2 | 3, { label: string; frame: string; chip: string; text: string }> = {
  1: {
    label: "Bạc",
    frame: "ring-2 ring-slate-300/80",
    chip: "border-slate-300/40 bg-slate-300/10 text-slate-100",
    text: "text-slate-200",
  },
  2: {
    label: "Vàng",
    frame: "ring-2 ring-amber-300",
    chip: "border-amber-300/50 bg-amber-300/10 text-amber-100",
    text: "text-amber-200",
  },
  3: {
    label: "Kim Cương",
    frame: "ring-2 ring-fuchsia-300 shadow-[0_0_12px_rgb(240_171_252/0.45)]",
    chip: "border-fuchsia-300/50 bg-gradient-to-r from-cyan-300/15 via-fuchsia-300/15 to-amber-200/15 text-fuchsia-100",
    text: "text-prismatic",
  },
};

/** Màu nền viền lục giác theo giá tướng (chân dung kiểu bàn cờ). */
export function costHexBg(cost: number): string {
  switch (cost) {
    case 1:
      return "bg-slate-400";
    case 2:
      return "bg-emerald-500";
    case 3:
      return "bg-sky-500";
    case 4:
      return "bg-fuchsia-500";
    case 5:
      return "bg-amber-400";
    case 7:
      return "bg-gradient-to-br from-rose-400 to-fuchsia-500";
    default:
      return "bg-white/30";
  }
}

/**
 * Chiều cao chung cho mọi ô điều khiển (tìm kiếm, dropdown, nút lọc, nút thanh công cụ) để đặt cạnh nhau luôn bằng nhau.
 * md: 44px trên điện thoại (vùng chạm), 40px từ sm. sm: 40px / 36px.
 */
export const CONTROL_H = { md: "h-11 sm:h-10", sm: "h-10 sm:h-9" } as const;
