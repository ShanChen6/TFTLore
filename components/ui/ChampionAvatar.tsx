import Image from "next/image";
import { costColor, thumb } from "@/lib/ui";

/** Ảnh tướng có viền màu theo giá. */
export default function ChampionAvatar({
  name,
  icon,
  cost,
  size = 48,
  className = "",
  children,
}: {
  name: string;
  icon: string;
  cost: number;
  size?: number;
  className?: string;
  /** Lớp phủ (huy hiệu Ấn, khóa…) đặt ở góc. */
  children?: React.ReactNode;
}) {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-lg border-2 bg-slate-900 ${costColor(cost).border} ${className}`}
      style={{ width: size, height: size }}
    >
      <Image src={thumb(icon)} alt={name} width={size} height={size} className="h-full w-full object-cover" />
      {children}
    </span>
  );
}
