import Image from "next/image";
import { costHexBg, thumb } from "@/lib/ui";
import { IconLock } from "./icons";

/**
 * Chân dung tướng hình lục giác, viền màu theo giá (giống ô bàn cờ trong game).
 * `items`: icon trang bị/Ấn đè lên phần dưới chân dung.
 */
export default function HexPortrait({
  name,
  icon,
  cost,
  size = 56,
  locked = false,
  highlight = false,
  items = [],
  showName = false,
}: {
  name: string;
  icon: string;
  cost: number;
  size?: number;
  locked?: boolean;
  highlight?: boolean;
  items?: { icon: string; name: string }[];
  showName?: boolean;
}) {
  const h = Math.round(size * 1.15);
  const itemSize = Math.max(14, Math.round(size * 0.3));
  return (
    <span className="relative inline-flex shrink-0 flex-col items-center" style={{ width: size }} title={name}>
      <span
        className={`hex-v relative block p-[3px] ${costHexBg(cost)} ${highlight ? "drop-shadow-[0_0_8px_rgb(252_211_77/0.7)]" : ""}`}
        style={{ width: size, height: h }}
      >
        <span className="hex-v block h-full w-full overflow-hidden bg-slate-900">
          <Image src={thumb(icon)} alt={name} width={size} height={h} className="h-full w-full object-cover" />
        </span>
      </span>
      {locked && (
        <span className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/90 text-amber-200 ring-1 ring-amber-300/50">
          <IconLock aria-label="Tướng mở khóa" className="h-3 w-3" />
        </span>
      )}
      {items.length > 0 && (
        // Trang bị/Ấn căn giữa ở mép dưới chân dung, như ô tướng trong game
        <span
          className="absolute left-1/2 z-10 flex w-max -translate-x-1/2 gap-px"
          style={{ top: h - Math.round(itemSize * 0.6) }}
        >
          {items.map((it, i) => (
            <Image
              key={i}
              src={it.icon}
              alt={it.name}
              title={it.name}
              width={itemSize}
              height={itemSize}
              className="rounded-sm shadow-md ring-1 shadow-black/60 ring-slate-950"
              style={{ width: itemSize, height: itemSize }}
            />
          ))}
        </span>
      )}
      {showName && (
        <span className="mt-1 w-full truncate text-center text-[11px] leading-tight text-white/70">{name}</span>
      )}
    </span>
  );
}
