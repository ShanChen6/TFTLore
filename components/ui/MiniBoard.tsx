import HexPortrait from "./HexPortrait";

export interface MiniBoardUnit {
  pos: number;
  name: string;
  icon: string;
  cost: number;
  items?: { icon: string; name: string }[];
  highlight?: boolean;
}

/** Bàn cờ mẫu chỉ đọc (lục giác đỉnh nhọn, hàng lẻ thụt nửa ô). Hàng 0 là hàng đầu (gần đối thủ). */
export default function MiniBoard({
  rows,
  cols,
  units,
  cell = 44,
}: {
  rows: number;
  cols: number;
  units: MiniBoardUnit[];
  cell?: number;
}) {
  const at = new Map(units.map((u) => [u.pos, u]));
  const h = Math.round(cell * 1.15);
  return (
    <div className="mx-auto w-max max-w-full overflow-x-auto pb-1" role="img" aria-label="Bàn cờ mẫu">
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="flex gap-1"
          style={{ marginLeft: r % 2 ? cell / 2 + 2 : 0, marginTop: r ? -h * 0.22 : 0 }}
        >
          {Array.from({ length: cols }, (_, c) => {
            const u = at.get(r * cols + c);
            return u ? (
              <HexPortrait
                key={c}
                name={u.name}
                icon={u.icon}
                cost={u.cost}
                size={cell}
                items={u.items}
                highlight={u.highlight}
              />
            ) : (
              <span key={c} className="hex-v block shrink-0 bg-white/[0.06]" style={{ width: cell, height: h }} />
            );
          })}
        </div>
      ))}
    </div>
  );
}
