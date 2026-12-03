import { RARITY } from "@/lib/ui";

/** Nhãn bậc Lõi Nâng Cấp: Bạc / Vàng / Kim Cương. */
export default function RarityBadge({ rarity, className = "" }: { rarity: 1 | 2 | 3; className?: string }) {
  return <span className={`chip py-0.5 ${RARITY[rarity].chip} ${className}`}>{RARITY[rarity].label}</span>;
}
