"use client";

import { CONTROL_H } from "@/lib/ui";
import Image from "next/image";
import Select from "../ui/Select";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import BuilderSkeleton from "./BuilderSkeleton";
import HexBoard from "./HexBoard";
import { SynergyPanel } from "./Panels";
import { HoverSet, preloadHover } from "../hover/HoverCards";
import AugmentPanel, { AUGMENT_SLOTS } from "./AugmentPanel";
import { IconCopy, IconImageDown, IconRedo, IconTrash, IconUndo } from "../ui/icons";
import { ChampionPool, ItemPool } from "./Pools";
import {
  canEquip,
  computeTraits,
  decodeBoard,
  encodeBoard,
  type BuilderData,
  type Unit,
  MAX_STARS,
} from "@/lib/builder";
import type { SetIndexEntry } from "@/lib/types";
import { slotOrder } from "@/lib/board-lines.mjs";

type Toast = { msg: string; action?: { label: string; run: () => void } };

// phần chiếm chỗ ngoài bàn cờ trên máy tính (thanh điều hướng, thanh công cụ, khung bàn cờ, khu chọn tướng/trang bị):
// bàn cờ co theo chiều cao để cả bàn cờ lẫn khu chọn cùng nằm trong một màn hình, không phải cuộn qua lại
const BOARD_RESERVE = 570;

type DragInfo = { type: "champion" | "unit" | "item" | "unitItem"; icon: string } | null;

export default function TeamBuilder({ sets }: { sets: SetIndexEntry[] }) {
  const params = useSearchParams();
  const initialSet = sets.some((s) => s.id === params.get("set")) ? params.get("set")! : sets[sets.length - 1].id;
  const initialCode = useRef(params.get("code"));
  const initialAug = useRef(params.get("aug"));

  const [setId, setSetId] = useState(initialSet);
  const [data, setData] = useState<BuilderData | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Lịch sử bàn cờ cho Hoàn tác / Làm lại
  const [hist, setHist] = useState<{ past: Unit[][]; present: Unit[]; future: Unit[][] }>({
    past: [],
    present: [],
    future: [],
  });
  const units = hist.present;
  const setUnits = useCallback((u: Unit[] | ((prev: Unit[]) => Unit[])) => {
    setHist((h) => {
      const next = typeof u === "function" ? u(h.present) : u;
      if (next === h.present) return h;
      return { past: [...h.past.slice(-49), h.present], present: next, future: [] };
    });
  }, []);
  const resetUnits = useCallback((u: Unit[]) => setHist({ past: [], present: u, future: [] }), []);
  const undo = useCallback(
    () =>
      setHist((h) =>
        h.past.length
          ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] }
          : h,
      ),
    [],
  );
  const redo = useCallback(
    () =>
      setHist((h) =>
        h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h,
      ),
    [],
  );
  const [augs, setAugs] = useState<string[]>(Array(AUGMENT_SLOTS).fill(""));
  const [showNames, setShowNames] = useState(false);
  const [selectedPos, setSelectedPos] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [drag, setDrag] = useState<DragInfo>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  // ---- tải dữ liệu mùa --------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    preloadHover(setId);
    fetch(`/api/builder/${setId}`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<BuilderData>;
      })
      .then((d) => {
        if (cancelled) return;
        setData(d);
        // Chỉ khôi phục đội hình từ URL ở lần tải đầu tiên.
        resetUnits(initialCode.current ? decodeBoard(initialCode.current, d) : []);
        const known = new Set(d.augments.map((a) => a.id));
        const fromUrl = (initialAug.current ?? "").split(",").filter((id) => known.has(id));
        setAugs(Array.from({ length: AUGMENT_SLOTS }, (_, i) => fromUrl[i] ?? ""));
        initialCode.current = null;
        initialAug.current = null;
        setSelectedPos(null);
      })
      .catch(() => !cancelled && setError("Không tải được dữ liệu mùa này."));
    return () => {
      cancelled = true;
    };
  }, [setId, resetUnits]);

  // ---- đồng bộ URL (không cần database) ----------------------------------
  const code = useMemo(() => encodeBoard(units), [units]);
  useEffect(() => {
    if (!data) return;
    const aug = augs.filter(Boolean).join(",");
    const url = `/builder?set=${encodeURIComponent(setId)}${code ? `&code=${code}` : ""}${aug ? `&aug=${encodeURIComponent(aug)}` : ""}`;
    window.history.replaceState(null, "", url);
  }, [setId, code, augs, data]);

  // Ctrl/Cmd + Z để hoàn tác, Ctrl/Cmd + Shift + Z hoặc Ctrl + Y để làm lại
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ---- tra cứu nhanh ----------------------------------------------------
  const champById = useMemo(() => new Map(data?.champions.map((c) => [c.id, c])), [data]);
  const itemById = useMemo(() => new Map(data?.items.map((i) => [i.id, i])), [data]);
  const traits = useMemo(() => (data ? computeTraits(units, data) : []), [units, data]);

  const notify = useCallback((msg: string, action?: Toast["action"]) => {
    const next: Toast = { msg, action };
    setToast(next);
    // Toast có nút hành động ở lại lâu hơn để kịp bấm.
    window.setTimeout(() => setToast((t) => (t === next ? null : t)), action ? 6000 : 2500);
  }, []);

  // ---- thao tác ----------------------------------------------------------
  const placeChampion = useCallback(
    (champion: string, pos?: number) => {
      setUnits((prev) => {
        let target = pos;
        if (target === undefined) {
          // Bấm tướng: vào ô trống đầu tiên của hàng hợp vai trò (đỡ đòn / đấu sĩ hàng 1–2, còn lại hàng 3–4).
          const used = new Set(prev.map((u) => u.pos));
          const line = champById.get(champion)?.line ?? "back";
          target = slotOrder(line, data!.rows, data!.cols).find((i) => !used.has(i));
          if (target === undefined) {
            notify("Bàn cờ đã đầy.");
            return prev;
          }
        }
        const next = prev.filter((u) => u.pos !== target);
        return [...next, { champion, pos: target, stars: 1, items: [] }];
      });
    },
    [data, champById, notify, setUnits],
  );

  const moveUnit = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      setUnits((prev) =>
        prev.map((u) => (u.pos === from ? { ...u, pos: to } : u.pos === to ? { ...u, pos: from } : u)),
      );
      setSelectedPos((s) => (s === from ? to : s === to ? from : s));
    },
    [setUnits],
  );

  const removeUnit = useCallback(
    (pos: number) => {
      setUnits((prev) => prev.filter((u) => u.pos !== pos));
      setSelectedPos((s) => (s === pos ? null : s));
    },
    [setUnits],
  );

  const equip = useCallback(
    (pos: number, itemId: string) => {
      if (!data) return;
      const item = itemById.get(itemId);
      const unit = units.find((u) => u.pos === pos);
      if (!item || !unit) return;
      const reason = canEquip(unit, item, data);
      if (reason) return notify(reason);
      setUnits((prev) => prev.map((u) => (u.pos === pos ? { ...u, items: [...u.items, itemId] } : u)));
    },
    [data, itemById, units, notify, setUnits],
  );

  const removeItem = useCallback(
    (pos: number, index: number) =>
      setUnits((prev) => prev.map((u) => (u.pos === pos ? { ...u, items: u.items.filter((_, i) => i !== index) } : u))),
    [setUnits],
  );

  // chuyển trang bị từ tướng này sang tướng khác (giữ nguyên nếu tướng nhận không mang được)
  const moveItem = useCallback(
    (from: number, index: number, to: number) => {
      if (!data || from === to) return;
      const src = units.find((u) => u.pos === from);
      const dst = units.find((u) => u.pos === to);
      const id = src?.items[index];
      const item = id ? itemById.get(id) : undefined;
      if (!src || !dst || !item) return;
      const reason = canEquip(dst, item, data);
      if (reason) return notify(reason);
      setUnits((prev) =>
        prev.map((u) =>
          u.pos === from
            ? { ...u, items: u.items.filter((_, i) => i !== index) }
            : u.pos === to
              ? { ...u, items: [...u.items, item.id] }
              : u,
        ),
      );
    },
    [data, units, itemById, notify, setUnits],
  );

  // ---- kéo thả -------------------------------------------------------------
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );

  const onDragStart = (e: DragStartEvent) => {
    const d = e.active.data.current as { type: string; champion?: string; item?: string };
    if (d.type === "item" || d.type === "unitItem") setDrag({ type: "item", icon: itemById.get(d.item!)?.icon ?? "" });
    else setDrag({ type: d.type as "champion" | "unit", icon: champById.get(d.champion!)?.icon ?? "" });
  };

  const onDragEnd = (e: DragEndEvent) => {
    setDrag(null);
    const d = e.active.data.current as { type: string; champion?: string; item?: string; pos?: number; index?: number };
    const overId = e.over?.id ? String(e.over.id) : null;
    // thả ra ngoài bàn cờ (hoặc về khu chọn tướng): gỡ tướng / gỡ trang bị
    if (!overId || overId === "pool") {
      if (d.type === "unit") removeUnit(d.pos!);
      else if (d.type === "unitItem") removeItem(d.pos!, d.index!);
      return;
    }
    const pos = Number(overId.replace("cell:", ""));
    if (d.type === "unitItem") {
      if (!units.some((u) => u.pos === pos)) return removeItem(d.pos!, d.index!);
      return moveItem(d.pos!, d.index!, pos);
    }
    if (d.type === "champion") placeChampion(d.champion!, pos);
    else if (d.type === "unit") moveUnit(d.pos!, pos);
    else if (d.type === "item") {
      if (!units.some((u) => u.pos === pos)) return notify("Hãy thả trang bị lên một tướng.");
      equip(pos, d.item!);
    }
  };

  // ---- chia sẻ ------------------------------------------------------------
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify("Đã sao chép liên kết đội hình.");
    } catch {
      notify("Không sao chép được, hãy copy trực tiếp từ thanh địa chỉ.");
    }
  };

  const exportPng = async () => {
    if (!exportRef.current) return;
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(exportRef.current, {
        pixelRatio: 2,
        backgroundColor: "#07080f",
        cacheBust: true,
        // Bỏ dòng hướng dẫn khỏi ảnh xuất.
        filter: (node) => !(node instanceof HTMLElement && "noExport" in node.dataset),
      });
      const a = document.createElement("a");
      a.href = url;
      a.download = `tftlore-mua-${setId}.png`;
      a.click();
    } catch {
      notify("Xuất ảnh thất bại.");
    }
  };

  const changeSet = (id: string) => {
    const prevSet = setId;
    const prevCode = code;
    const prevAug = augs.filter(Boolean).join(",");
    resetUnits([]);
    setAugs(Array(AUGMENT_SLOTS).fill(""));
    setSetId(id);
    // Không chặn bằng hộp thoại: đổi mùa ngay và cho phép hoàn tác.
    if (prevCode) {
      notify("Đã đổi mùa và xóa đội hình cũ.", {
        label: "Hoàn tác",
        run: () => {
          initialCode.current = prevCode;
          initialAug.current = prevAug;
          setSetId(prevSet);
        },
      });
    }
  };

  // Bấm tướng trên bàn cờ: chọn tướng và tăng 1 sao (1 → 2 → 3 → 4 → 1)
  const clickUnit = (pos: number | null) => {
    if (pos === null) return setSelectedPos(null);
    setSelectedPos(pos);
    setUnits((prev) => prev.map((u) => (u.pos === pos ? { ...u, stars: (u.stars % MAX_STARS) + 1 } : u)));
  };
  const currentSet = sets.find((s) => s.id === setId);

  return (
    <HoverSet id={setId}>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDrag(null)}>
        {/* thanh công cụ */}
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={setId}
            onChange={changeSet}
            label="Chọn mùa"
            className="max-w-full"
            options={sets.map((s) => ({ value: s.id, label: `Mùa ${s.id}: ${s.name}` }))}
          />
          <span className="text-sm text-white/50">
            {units.length} tướng. Chuột trái: tăng sao. Chuột phải hoặc kéo ra ngoài: gỡ. Kéo trang bị lên tướng để gắn.
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label
              className={`flex ${CONTROL_H.md} cursor-pointer items-center gap-2 rounded-sm border border-white/15 px-3.5 text-sm`}
            >
              <input
                type="checkbox"
                checked={showNames}
                onChange={(e) => setShowNames(e.target.checked)}
                className="h-4 w-4 accent-amber-300"
              />
              Hiện tên tướng
            </label>
            <div className="flex rounded-sm border border-white/15">
              <IconButton onClick={undo} disabled={!hist.past.length} label="Hoàn tác (Ctrl+Z)">
                <IconUndo className="h-4 w-4" />
              </IconButton>
              <IconButton onClick={redo} disabled={!hist.future.length} label="Làm lại (Ctrl+Y)">
                <IconRedo className="h-4 w-4" />
              </IconButton>
            </div>
            <ToolbarButton onClick={copyLink} disabled={!units.length}>
              <IconCopy aria-hidden className="h-4 w-4" /> Sao chép liên kết
            </ToolbarButton>
            <ToolbarButton onClick={exportPng} disabled={!units.length}>
              <IconImageDown aria-hidden className="h-4 w-4" /> Xuất ảnh PNG
            </ToolbarButton>
            <ToolbarButton
              onClick={() => {
                setUnits([]);
                setSelectedPos(null);
              }}
              disabled={!units.length}
            >
              <IconTrash aria-hidden className="h-4 w-4" /> Xóa hết
            </ToolbarButton>
          </div>
        </div>

        {error && <p className="mt-6 text-rose-300">{error}</p>}
        {!data && !error && <BuilderSkeleton label={`Đang tải dữ liệu ${currentSet?.name ?? ""}…`} />}

        {data && (
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px] xl:grid-cols-[260px_1fr_300px]">
            <aside className="surface order-2 p-3 lg:sticky lg:top-20 lg:self-start xl:order-none">
              <h2 className="mb-2 font-semibold">Tộc/Hệ</h2>
              <SynergyPanel traits={traits} />
            </aside>

            <div className="order-1 min-w-0 space-y-4 xl:order-none">
              {/* vùng xuất ảnh: bàn cờ + tộc/hệ đang kích hoạt */}
              <div ref={exportRef} className="rounded-2xl border border-white/[0.08] bg-slate-950 p-3 sm:p-4">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <p className="font-semibold">{data.name}</p>
                  <span className="text-xs text-amber-300/80">TFTLore</span>
                </div>
                <HexBoard
                  rows={data.rows}
                  cols={data.cols}
                  units={units}
                  champById={champById}
                  itemById={itemById}
                  selectedPos={selectedPos}
                  onSelect={clickUnit}
                  onRemove={removeUnit}
                  onRemoveItem={removeItem}
                  onMove={moveUnit}
                  showNames={showNames}
                  reserve={BOARD_RESERVE}
                />
                {augs.some(Boolean) && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {augs.filter(Boolean).map((id) => {
                      const a = data.augments.find((x) => x.id === id);
                      return a ? (
                        <span
                          key={id}
                          className="flex items-center gap-1.5 rounded-sm bg-white/5 py-0.5 pr-2.5 pl-0.5 text-xs"
                        >
                          <Image src={a.icon} alt="" width={20} height={20} className="h-5 w-5 rounded-full bg-black" />
                          {a.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                )}
                {traits.some((t) => t.style) && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {traits
                      .filter((t) => t.style)
                      .map((t) => (
                        <span
                          key={t.trait.id}
                          className="flex items-center gap-1 rounded-sm bg-white/5 px-2 py-0.5 text-xs"
                        >
                          <span className="font-mono font-bold">{t.count}</span> {t.trait.name}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <ChampionPool champions={data.champions} traits={data.traits} onPick={(id) => placeChampion(id)} />
                <ItemPool
                  items={data.items}
                  onPick={(id) =>
                    selectedPos === null ? notify("Chọn một tướng trên bàn cờ trước.") : equip(selectedPos, id)
                  }
                />
              </div>
            </div>

            <aside className="surface order-3 p-3 lg:sticky lg:top-20 lg:self-start xl:order-none">
              <h2 className="mb-1 font-semibold">Lõi Nâng Cấp</h2>
              <p className="mb-3 text-xs text-white/55">
                Ba Lõi chọn ở giai đoạn 2-1, 3-2 và 4-2. Được lưu vào liên kết chia sẻ.
              </p>
              <AugmentPanel augments={data.augments} value={augs} onChange={setAugs} />
            </aside>
          </div>
        )}

        <DragOverlay dropAnimation={null}>
          {drag?.icon && (
            <Image
              src={drag.icon}
              alt=""
              width={56}
              height={56}
              className={`pointer-events-none shadow-xl ${drag.type === "item" || drag.type === "unitItem" ? "h-10 w-10 rounded-lg" : "h-14 w-14 rounded-lg"}`}
            />
          )}
        </DragOverlay>

        {toast && (
          <div
            role="status"
            data-toast
            className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-sm border border-white/10 bg-slate-800 py-2 pr-2 pl-4 text-sm shadow-lg"
          >
            <span>{toast.msg}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action!.run();
                  setToast(null);
                }}
                className="min-h-11 shrink-0 rounded-sm px-3 font-semibold text-amber-300 hover:bg-white/10"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </DndContext>
    </HoverSet>
  );
}

function ToolbarButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={disabled ? "Thêm tướng lên bàn cờ trước" : undefined}
      className={`inline-flex ${CONTROL_H.md} items-center gap-1.5 rounded-sm border border-white/15 px-3.5 text-sm transition hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

function IconButton({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex ${CONTROL_H.md} min-w-11 items-center justify-center rounded-sm text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-10`}
    >
      {children}
    </button>
  );
}
