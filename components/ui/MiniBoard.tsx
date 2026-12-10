"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
  /**
   * Số px: ô co lại để cả bàn cờ vừa chiều cao màn hình trừ đi số px này (phần đầu trang, tiêu đề khung…).
   * { top, bottom }: đo vị trí bàn cờ trong khối `<article>` chứa nó, để khi đầu khối nằm ở `top` px
   * (ngay dưới thanh dính) thì cả đầu khối, thanh cấp lẫn bàn cờ cùng hiện, chừa `bottom` px bên dưới.
   */
  fitHeight?: number | { top: number; bottom: number };
  /** Bọc chân dung (vd. thẻ hover), nhận id tướng. */
  wrap?: (id: string, node: React.ReactNode) => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [vh, setVh] = useState(0);
  const [reserve, setReserve] = useState(typeof fitHeight === "number" ? fitHeight : 0);
  const fitTop = typeof fitHeight === "object" ? fitHeight.top : null;
  const fitBottom = typeof fitHeight === "object" ? fitHeight.bottom : null;
  // đo bề rộng trước lần vẽ đầu: không có bước "ô nhỏ rồi phình ra" làm nhảy bố cục khi mở hoặc đổi đội hình
  useLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.clientWidth);
    setVh(window.innerHeight);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // khoảng cách từ đầu <article> tới đầu bàn cờ, đo theo bố cục tĩnh (khung bàn cờ có thể đang dính)
    const measure = () => {
      if (fitTop == null) return;
      const article = el.closest("article");
      const panel = el.closest("section");
      const grid = panel?.parentElement;
      if (!article || !panel || !grid) return;
      const above = grid.getBoundingClientRect().top - article.getBoundingClientRect().top;
      const inPanel = el.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      setReserve(Math.round(fitTop + above + inPanel + (fitBottom ?? 0)));
    };
    const ro = new ResizeObserver(([e]) => {
      setWidth(e.contentRect.width);
      measure();
    });
    ro.observe(el);
    const onResize = () => {
      setVh(window.innerHeight);
      measure();
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [fitTop, fitBottom]);
  // bề rộng một hàng = cols ô + (cols - 1) khe + nửa ô thụt của hàng lẻ
  const fit = Math.floor((width - (cols - 1) * GAP - GAP / 2) / (cols + 0.5));
  // chiều cao bàn cờ ≈ ô × 1,15 × (1 + 0,78 × (số hàng − 1)) + phần trang bị lòi xuống dưới hàng cuối
  const fitH =
    fitHeight != null && vh && reserve ? Math.floor((vh - reserve) / (1.15 * (1 + 0.78 * (rows - 1)) + 0.3)) : Infinity;
  const cell = width ? Math.max(minCell, Math.min(maxCell, fit, fitH)) : 44;
  const at = new Map(units.map((u) => [u.pos, u]));
  const h = Math.round(cell * 1.15);
  return (
    <div ref={ref} className="w-full">
      {/* chỉ cho cuộn ngang khi ô đã nhỏ tới mức tối thiểu mà vẫn tràn; còn lại để hiện trọn (trang bị lòi xuống
          dưới hàng cuối không bị cắt và không sinh thanh cuộn dọc bên trong) */}
      <div
        className={`mx-auto w-max max-w-full pb-1 ${width && cell > fit ? "overflow-x-auto" : "overflow-visible"}`}
        role="img"
        aria-label="Bàn cờ mẫu"
      >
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
