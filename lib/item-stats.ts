import type { ItemStats } from "./types";

/** Nhãn chỉ số cơ bản của trang bị. ad/as/crit/ov/dr tính theo %. */
export const STAT_DEFS: { key: keyof ItemStats; label: string; pct?: boolean }[] = [
  { key: "ad", label: "Sức Mạnh Công Kích", pct: true },
  { key: "ap", label: "Sức Mạnh Phép Thuật" },
  { key: "as", label: "Tốc Độ Đánh", pct: true },
  { key: "crit", label: "Tỉ Lệ Chí Mạng", pct: true },
  { key: "hp", label: "Máu" },
  { key: "ar", label: "Giáp" },
  { key: "mr", label: "Kháng Phép" },
  { key: "mana", label: "Năng Lượng" },
  { key: "manaRegen", label: "Hồi Năng Lượng" },
  { key: "ov", label: "Hút Máu Toàn Phần", pct: true },
  { key: "dr", label: "Chống Chịu", pct: true },
];

const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

/** "+10% Sức Mạnh Công Kích" cho mỗi chỉ số có giá trị. */
export function statLines(stats?: ItemStats): { key: string; value: string; label: string }[] {
  return STAT_DEFS.filter((d) => typeof stats?.[d.key] === "number").map((d) => {
    const v = stats![d.key]!;
    return { key: d.key, value: `${v > 0 ? "+" : ""}${fmt(v)}${d.pct ? "%" : ""}`, label: d.label };
  });
}
