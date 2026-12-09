"use client";

import Image from "next/image";
import { IconStar as Star } from "../ui/icons";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import type { BuilderChampion, BuilderItem, Unit } from "@/lib/builder";

/** Màu sao theo cấp: 1 đồng, 2 bạc, 3 vàng, 4 cầu vồng. */
const STAR_COLOR: Record<number, string> = {
  1: "text-amber-700",
  2: "text-slate-200",
  3: "text-amber-300",
  4: "text-fuchsia-300",
};

/** Màu nền viền lục giác theo giá tướng (dùng background vì clip-path cắt mất border). */
const COST_BG: Record<number, string> = {
  1: "bg-slate-400",
  2: "bg-emerald-500",
  3: "bg-sky-500",
  4: "bg-fuchsia-500",
  5: "bg-amber-400",
  7: "bg-rose-400",
  0: "bg-slate-500",
};

export default function HexBoard({
  rows,
  cols,
  units,
  champById,
  itemById,
  selectedPos,
  onSelect,
  onRemove,
  onRemoveItem,
  onMove,
  showNames = false,
  reserve,
}: {
  rows: number;
  cols: number;
  units: Unit[];
  champById: Map<string, BuilderChampion>;
  itemById: Map<string, BuilderItem>;
  selectedPos: number | null;
  onSelect: (pos: number | null) => void;
  onRemove: (pos: number) => void;
  /** Gỡ một trang bị của tướng (chuột phải vào trang bị, hoặc kéo trang bị ra khỏi bàn cờ). */
  onRemoveItem: (pos: number, index: number) => void;
  onMove: (from: number, to: number) => void;
  /** Hiện tên tướng dưới mỗi ô. */
  showNames?: boolean;
  /** Có: ô co lại để bàn cờ cao tối đa (chiều cao màn hình − reserve px). */
  reserve?: number;
}) {
  const unitAt = new Map(units.map((u) => [u.pos, u]));
  return (
    <div
      className="hex-wrap"
      style={{
        ["--cols" as string]: cols,
        // chiều cao bàn cờ ≈ ô × (0,967 × số hàng + 0,188)
        ...(reserve != null
          ? { ["--hex-hmax" as string]: `calc((100dvh - ${reserve}px) / ${(0.967 * rows + 0.188).toFixed(3)})` }
          : {}),
      }}
    >
      <div className="hex-board mx-auto w-fit select-none">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className={`hex-row flex ${r % 2 === 1 ? "hex-row-odd" : ""}`}>
            {Array.from({ length: cols }, (_, c) => {
              const pos = r * cols + c;
              const unit = unitAt.get(pos);
              return (
                <HexCell
                  key={pos}
                  pos={pos}
                  label={`Hàng ${r + 1}, ô ${c + 1}`}
                  onMoveHere={selectedPos !== null && !unit ? () => onMove(selectedPos, pos) : undefined}
                >
                  {unit && champById.get(unit.champion) && (
                    <BoardUnit
                      unit={unit}
                      champ={champById.get(unit.champion)!}
                      itemById={itemById}
                      selected={selectedPos === pos}
                      onSelect={() => onSelect(pos)}
                      onRemove={() => onRemove(pos)}
                      onRemoveItem={(i) => onRemoveItem(pos, i)}
                      showName={showNames}
                    />
                  )}
                </HexCell>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function HexCell({
  pos,
  label,
  onMoveHere,
  children,
}: {
  pos: number;
  label: string;
  /** Có giá trị khi đang chọn một tướng và ô này trống: bấm để chuyển tướng tới đây. */
  onMoveHere?: () => void;
  children?: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `cell:${pos}`, data: { pos } });
  return (
    <div ref={setNodeRef} className="hex-cell relative">
      <div
        className={`hex absolute inset-0 transition ${
          isOver ? "bg-amber-300/40" : onMoveHere ? "bg-amber-300/[0.12]" : "bg-white/[0.07]"
        }`}
      />
      {onMoveHere && (
        <button
          type="button"
          onClick={onMoveHere}
          aria-label={`Chuyển tướng đang chọn tới ${label.toLowerCase()}`}
          className="hex absolute inset-0 cursor-pointer hover:bg-amber-300/25 focus-visible:bg-amber-300/30"
        />
      )}
      {children}
    </div>
  );
}

function BoardUnit({
  unit,
  champ,
  itemById,
  selected,
  onSelect,
  onRemove,
  onRemoveItem,
  showName,
}: {
  unit: Unit;
  champ: BuilderChampion;
  itemById: Map<string, BuilderItem>;
  selected: boolean;
  showName?: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onRemoveItem: (index: number) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `unit:${unit.pos}`,
    data: { type: "unit", pos: unit.pos, champion: champ.id },
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        } else if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          onRemove();
        }
      }}
      aria-pressed={selected}
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove();
      }}
      aria-label={`${champ.name}, ${unit.stars} sao${unit.items.length ? `, ${unit.items.length} trang bị` : ""}`}
      className={`absolute inset-0 cursor-grab touch-none ${isDragging ? "opacity-30" : ""}`}
    >
      <div className={`hex absolute inset-0 ${selected ? "bg-white" : (COST_BG[champ.cost] ?? "bg-rose-400")}`} />
      <div className="hex absolute inset-[3px] overflow-hidden bg-slate-900">
        <Image src={champ.icon} alt="" fill sizes="80px" className="object-cover" draggable={false} />
      </div>
      {/* sao */}
      <div className="absolute -top-1 left-1/2 flex w-max -translate-x-1/2 text-[11px] leading-none drop-shadow">
        {Array.from({ length: unit.stars }, (_, i) => (
          <Star key={i} aria-hidden className={`h-3 w-3 ${STAR_COLOR[unit.stars] ?? STAR_COLOR[1]}`} />
        ))}
      </div>
      {showName && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 max-w-[110%] -translate-x-1/2 truncate rounded-sm bg-black/75 px-1.5 text-[10px] leading-4 font-semibold text-white">
          {champ.name}
        </span>
      )}
      {/* trang bị */}
      {unit.items.length > 0 && (
        <div className="absolute -bottom-1 left-1/2 flex w-max -translate-x-1/2 gap-px">
          {unit.items.map((id, i) =>
            itemById.get(id) ? (
              <BoardItem key={i} pos={unit.pos} index={i} item={itemById.get(id)!} onRemove={() => onRemoveItem(i)} />
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}

/** Trang bị trên tướng: kéo sang tướng khác để chuyển, kéo ra khỏi bàn cờ hoặc chuột phải để gỡ. */
function BoardItem({
  pos,
  index,
  item,
  onRemove,
}: {
  pos: number;
  index: number;
  item: BuilderItem;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `uitem:${pos}:${index}`,
    data: { type: "unitItem", pos, index, item: item.id },
  });
  // không để thao tác trên trang bị lan lên ô tướng (kéo tướng, tăng sao, gỡ tướng)
  const stopped = Object.fromEntries(
    Object.entries(listeners ?? {}).map(([k, fn]) => [
      k,
      (e: React.SyntheticEvent) => {
        (fn as (e: React.SyntheticEvent) => void)(e);
        e.stopPropagation();
      },
    ]),
  );
  return (
    <span
      ref={setNodeRef}
      {...attributes}
      {...stopped}
      role="button"
      aria-label={`${item.name}: kéo sang tướng khác để chuyển, chuột phải hoặc kéo ra ngoài để gỡ`}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onRemove();
      }}
      onKeyDown={(e) => {
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          e.stopPropagation();
          onRemove();
        }
      }}
      className={`block cursor-grab touch-none ${isDragging ? "opacity-30" : ""}`}
    >
      <Image
        src={item.icon}
        alt={item.name}
        width={18}
        height={18}
        className="h-[var(--item)] w-[var(--item)] rounded-sm border border-black/60"
        draggable={false}
      />
    </span>
  );
}
