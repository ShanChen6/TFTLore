"use client";

import Image from "next/image";
import Select from "../ui/Select";
import SearchInput from "../ui/SearchInput";
import { useMemo, useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import type { BuilderChampion, BuilderItem, BuilderTrait, ItemKind } from "@/lib/builder";
import { IconLock as LockIcon } from "../ui/icons";
import { costColor, costLabel } from "@/lib/ui";
import { centerInScroller } from "../ui/centerInScroller";

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

// ---------------------------------------------------------------------------

export function ChampionPool({
  champions,
  traits,
  onPick,
}: {
  champions: BuilderChampion[];
  traits: BuilderTrait[];
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [trait, setTrait] = useState("");
  const [cost, setCost] = useState(0);
  const [sortBy, setSortBy] = useState<"cost" | "name" | "trait">("cost");
  // Vùng thả để xóa tướng khỏi bàn cờ.
  const { setNodeRef, isOver } = useDroppable({ id: "pool" });

  const sortedTraits = useMemo(() => [...traits].sort((a, b) => a.name.localeCompare(b.name, "vi")), [traits]);
  const traitName = useMemo(() => new Map(traits.map((t) => [t.id, t.name])), [traits]);
  const costs = useMemo(() => [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b), [champions]);
  const visible = useMemo(() => {
    const q = normalize(query.trim());
    const firstTrait = (c: BuilderChampion) => traitName.get(c.traits[0]) ?? "";
    return champions
      .filter((c) => !trait || c.traits.includes(trait))
      .filter((c) => !cost || c.cost === cost)
      .filter((c) => !q || normalize(c.name).includes(q))
      .sort((a, b) =>
        sortBy === "cost"
          ? a.cost - b.cost || a.name.localeCompare(b.name, "vi")
          : sortBy === "trait"
            ? firstTrait(a).localeCompare(firstTrait(b), "vi") || a.cost - b.cost
            : a.name.localeCompare(b.name, "vi"),
      );
  }, [champions, trait, cost, query, sortBy, traitName]);

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border p-3 transition ${isOver ? "border-rose-400 bg-rose-500/10" : "border-white/10 bg-slate-900/60"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold">
          Tướng <span className="text-sm font-normal text-white/50">{visible.length}</span>
        </h2>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Tìm tướng"
          placeholder="Tìm tướng…"
          className="w-36 sm:w-44"
        />
        <Select
          value={trait}
          onChange={setTrait}
          label="Lọc theo Tộc/Hệ"
          size="sm"
          className="max-w-40"
          options={[{ value: "", label: "Mọi Tộc/Hệ" }, ...sortedTraits.map((t) => ({ value: t.id, label: t.name }))]}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Lọc theo giá" className="scroll-thin flex gap-1 overflow-x-auto">
          {[0, ...costs].map((c) => (
            <Pill key={c} on={cost === c} onClick={() => setCost(c)} className={c ? costColor(c).text : ""}>
              {c ? `${c} vàng` : "Tất cả"}
            </Pill>
          ))}
        </div>
        <div role="radiogroup" aria-label="Sắp xếp" className="flex gap-1">
          {(
            [
              ["cost", "Giá"],
              ["name", "Tên"],
              ["trait", "Tộc/Hệ"],
            ] as const
          ).map(([v, l]) => (
            <Pill key={v} on={sortBy === v} onClick={() => setSortBy(v)}>
              {l}
            </Pill>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-white/55">
        Kéo tướng lên bàn cờ, hoặc bấm để tự xếp: đỡ đòn, đấu sĩ vào hàng 1–2, tướng còn lại vào hàng 3–4. Kéo tướng từ bàn cờ về đây để xóa.
      </p>
      <ul className="mt-2 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2 overflow-y-auto pr-1">
        {visible.map((c) => (
          <li key={c.id}>
            <PoolChampion champ={c} onPick={() => onPick(c.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PoolChampion({ champ, onPick }: { champ: BuilderChampion; onPick: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `champ:${champ.id}`,
    data: { type: "champion", champion: champ.id },
  });
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onPick}
      title={`${champ.name} (${costLabel(champ.cost)})${champ.unlock ? `\nCần mở khóa: ${champ.unlock}` : ""}`}
      className={`w-full touch-manipulation ${isDragging ? "opacity-30" : ""}`}
    >
      <span
        className={`relative block aspect-square overflow-hidden rounded-lg border-2 ${costColor(champ.cost).border}`}
      >
        <Image src={champ.icon} alt="" fill sizes="56px" className="object-cover" draggable={false} />
        {champ.unlock && (
          <span className="absolute right-0 bottom-0 flex rounded-tl bg-fuchsia-700 p-0.5" title="Cần mở khóa">
            <LockIcon className="h-2.5 w-2.5" />
            <span className="sr-only">Cần mở khóa</span>
          </span>
        )}
      </span>
      <span className="mt-0.5 block truncate text-center text-xs text-white/70">{champ.name}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------

const KIND_LABEL: Record<ItemKind, string> = {
  completed: "Hoàn chỉnh",
  emblem: "Ấn Tộc/Hệ",
  special: "Đặc biệt",
};

export function ItemPool({ items, onPick }: { items: BuilderItem[]; onPick: (id: string) => void }) {
  const kinds = useMemo(
    () => (["completed", "emblem", "special"] as ItemKind[]).filter((k) => items.some((i) => i.kind === k)),
    [items],
  );
  const [kind, setKind] = useState<ItemKind>("completed");
  const [query, setQuery] = useState("");
  const active = kinds.includes(kind) ? kind : kinds[0];
  const q = normalize(query.trim());
  // Khi đang tìm thì tìm trên mọi nhóm trang bị.
  const visible = items
    .filter((i) => (q ? normalize(i.name).includes(q) : i.kind === active))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));

  return (
    <div className="surface p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h2 className="mr-auto font-semibold">Trang bị</h2>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Tìm trang bị"
          placeholder="Tìm trang bị…"
          className="w-36 sm:w-44"
        />
      </div>
      <div role="radiogroup" aria-label="Nhóm trang bị" className="scroll-thin mt-2 flex gap-1 overflow-x-auto">
        {kinds.map((k) => (
          <Pill key={k} on={!q && active === k} onClick={() => (setKind(k), setQuery(""))}>
            {KIND_LABEL[k]} <span className="text-white/45">{items.filter((i) => i.kind === k).length}</span>
          </Pill>
        ))}
      </div>
      <p className="mt-1 text-xs text-white/55">
        Kéo trang bị thả lên tướng, hoặc chọn tướng trên bàn cờ rồi bấm vào trang bị.
      </p>
      <ul className="mt-2 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2 overflow-y-auto pr-1">
        {visible.map((i) => (
          <li key={i.id}>
            <PoolItem item={i} onPick={() => onPick(i.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PoolItem({ item, onPick }: { item: BuilderItem; onPick: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `item:${item.id}`,
    data: { type: "item", item: item.id },
  });
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onPick}
      title={item.name + (item.isUnique ? " (Duy Nhất)" : "")}
      aria-label={item.name}
      className={`block touch-manipulation overflow-hidden rounded-lg border border-white/10 hover:border-amber-300 ${isDragging ? "opacity-30" : ""}`}
    >
      <Image src={item.icon} alt="" width={40} height={40} className="aspect-square w-full" draggable={false} />
    </button>
  );
}

function Pill({
  on,
  onClick,
  className = "",
  children,
}: {
  on: boolean;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={(e) => {
        onClick();
        centerInScroller(e.currentTarget);
      }}
      className={`flex min-h-11 shrink-0 items-center gap-1 rounded-sm border px-3 text-xs transition sm:min-h-8 ${
        on ? "border-amber-300/60 bg-amber-300/15 text-amber-100" : `border-white/10 hover:border-white/30 ${className}`
      }`}
    >
      {children}
    </button>
  );
}
