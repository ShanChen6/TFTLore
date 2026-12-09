"use client";

import { useEffect, useRef, useState } from "react";
import HexPortrait from "./HexPortrait";

export interface MiniBoardUnit {
  pos: number;
  id?: string;
  name: string;
  icon: string;
  cost: number;
  items?: { icon: string; name: string }[];
  highlight?: boolean;
}

const GAP = 4;

/**
 * Bàn cờ mẫu chỉ đọc (lục giác đỉnh nhọn, hàng lẻ thụt nửa ô). Hàng 0 là hàng đầu (gần đối thủ).
 * Ô co giãn theo bề rộng khung chứa, trong khoảng minCell đến maxCell.
 */
export default function MiniBoard({
  rows,
  cols,
  units,
  minCell = 36,
  maxCell = 116,
  fitHeight,
  wrap,
}: {
  rows: number;
  cols: number;
  units: MiniBoardUnit[];
  minCell?: number;
  maxCell?: number;
  /** Có: ô co lại để cả bàn cờ vừa chiều cao màn hình trừ đi số px này (phần đầu trang, tiêu đề khung…). */
  fitHeight?: number;
  /** Bọc chân dung (vd. thẻ hover), nhận id tướng. */
  wrap?: (id: string, node: React.ReactNode) => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [vh, setVh] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    const onResize = () => setVh(window.innerHeight);
    onResize();
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);
  // bề rộng một hàng = cols ô + (cols - 1) khe + nửa ô thụt của hàng lẻ
  const fit = Math.floor((width - (cols - 1) * GAP - GAP / 2) / (cols + 0.5));
  // chiều cao bàn cờ ≈ ô × 1,15 × (1 + 0,78 × (số hàng − 1)) + phần trang bị lòi xuống dưới hàng cuối
  const fitH =
    fitHeight != null && vh ? Math.floor((vh - fitHeight) / (1.15 * (1 + 0.78 * (rows - 1)) + 0.3)) : Infinity;
  const cell = width ? Math.max(minCell, Math.min(maxCell, fit, fitH)) : 44;
  const at = new Map(units.map((u) => [u.pos, u]));
  const h = Math.round(cell * 1.15);
  return (
    <div ref={ref} className="w-full">
      <div className="mx-auto w-max max-w-full overflow-x-auto pb-1" role="img" aria-label="Bàn cờ mẫu">
        {Array.from({ length: rows }, (_, r) => (
          <div
            key={r}
            className="flex"
            style={{ gap: GAP, marginLeft: r % 2 ? cell / 2 + GAP / 2 : 0, marginTop: r ? -h * 0.22 : 0 }}
          >
            {Array.from({ length: cols }, (_, c) => {
              const u = at.get(r * cols + c);
              if (u) {
                const node = (
                  <HexPortrait
                    key={c}
                    name={u.name}
                    icon={u.icon}
                    cost={u.cost}
                    size={cell}
                    items={u.items}
                    highlight={u.highlight}
                  />
                );
                return wrap && u.id ? <span key={c}>{wrap(u.id, node)}</span> : node;
              }
              return (
                <span key={c} className="hex-v block shrink-0 bg-white/[0.06]" style={{ width: cell, height: h }} />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
