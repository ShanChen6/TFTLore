"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ChampionAvatar } from "@/components/ui";
import type { ItemStats } from "@/lib/types";
import HtmlText from "./HtmlText";
import { useSetDetails } from "./useSetDetails";
import type { ItemView } from "./view";

type Selection = { kind: "component"; id: string } | { kind: "item"; id: string } | null;

const COMPONENT_ORDER = [
  /BFSword/i,
  /RecurveBow/i,
  /NeedlesslyLargeRod/i,
  /TearOfTheGoddess/i,
  /ChainVest/i,
  /NegatronCloak/i,
  /GiantsBelt/i,
  /SparringGloves/i,
  /Spatula/i,
  /FryingPan/i,
];

const pairKey = (a: string, b: string) => [a, b].sort().join("+");

function groupOf(item: ItemView): string {
  const id = item.id.toLowerCase();
  if (id.includes("ionicspark19_")) return "Vật phẩm Ionic Spark (Bùa và Encore)";
  if (id.includes("heavenscale19_")) return "Cuộn Cổ Phong";
  if (id.includes("emblem") || item.name.startsWith("Ấn "))
    return "Ấn độc nhất (không ghép được, nhận qua Lõi Nâng Cấp hoặc phần thưởng)";
  if (id.includes("radiant")) return "Ánh Sáng";
  if (id.includes("shadow")) return "Bóng Tối";
  if (id.includes("artifact") || id.includes("ornn")) return "Tạo Tác";
  return "Khác";
}

export default function ItemCombiner({ setId, items }: { setId: string; items: ItemView[] }) {
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Mảnh cơ bản = trang bị không có công thức nhưng được dùng để ghép trang bị khác.
  const components = useMemo(() => {
    const used = new Set(items.flatMap((i) => i.components));
    // thứ tự quen thuộc trong game; Xẻng Vàng, Chảo Vàng xếp cuối để hàng/cột Ấn nằm gọn ở rìa bảng
    const rank = (i: ItemView) => {
      const k = COMPONENT_ORDER.findIndex((re) => re.test(i.id));
      return k === -1 ? COMPONENT_ORDER.length - 2 : k;
    };
    return items.filter((i) => i.components.length === 0 && used.has(i.id)).sort((a, b) => rank(a) - rank(b));
  }, [items]);

  const recipe = useMemo(() => {
    const m = new Map<string, ItemView>();
    for (const i of items) if (i.components.length === 2) m.set(pairKey(i.components[0], i.components[1]), i);
    return m;
  }, [items]);

  // Mùa 5 có hai họ mảnh không ghép chéo: thường và Bóng Tối -> mỗi họ một bảng.
  const families = useMemo(() => {
    const m = new Map<string, ItemView[]>();
    for (const c of components) {
      const f = /shadow/i.test(c.id) ? "Trang bị Bóng Tối" : "Trang bị thường";
      m.set(f, [...(m.get(f) ?? []), c]);
    }
    return [...m.entries()].sort(([a]) => (a === "Trang bị thường" ? -1 : 1));
  }, [components]);

  const componentIds = useMemo(() => new Set(components.map((c) => c.id)), [components]);
  const special = useMemo(() => {
    const groups = new Map<string, ItemView[]>();
    for (const i of items) {
      const inMatrix =
        componentIds.has(i.id) || (i.components.length === 2 && i.components.every((c) => componentIds.has(c)));
      if (inMatrix) continue;
      const g = groupOf(i);
      groups.set(g, [...(groups.get(g) ?? []), i]);
    }
    return [...groups.entries()];
  }, [items, componentIds]);

  const [sel, setSelRaw] = useState<Selection>(components[0] ? { kind: "component", id: components[0].id } : null);
  const [touched, setTouched] = useState(false);
  const [sheet, setSheet] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const setSel = (s: Selection) => {
    setTouched(true);
    setSheet(true);
    setSelRaw(s);
  };
  // Mô tả trang bị chỉ tải khi người dùng tương tác với bảng ghép đồ.
  const { details } = useSetDetails(setId, touched);
  const htmlOf = (id: string) => (details ? (details.items[id] ?? "") : null);
  const selectedComponent = sel?.kind === "component" ? sel.id : null;

  // Bố cục: 3 card (bảng ghép, nhóm trang bị đặc biệt, chi tiết). Màn hình rộng: 3 cột cao bằng nhau,
  // vừa khung nhìn, cột nào dài thì tự cuộn bên trong. Màn hình vừa: 2 card trái xếp chồng, chi tiết dính bên phải.
  const col = "xl:h-[calc(100vh-var(--nav-h)-7rem)] xl:min-h-[30rem] xl:overflow-y-auto";
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[auto_minmax(0,1fr)_24rem] 2xl:grid-cols-[auto_minmax(0,1fr)_28rem]">
      <div className="flex min-w-0 flex-col gap-4 xl:contents">
        <div className={`surface min-w-0 space-y-4 p-4 ${col}`}>
          {families.map(([family, list]) => (
            <div key={family} className="overflow-x-auto">
              {families.length > 1 && <h3 className="mb-1 text-sm font-semibold text-white/70">{family}</h3>}
              <Matrix
                components={list}
                recipe={recipe}
                selectedComponent={selectedComponent}
                selectedItem={sel?.kind === "item" ? sel.id : null}
                onSelect={setSel}
              />
            </div>
          ))}
          <p className="mt-2 text-xs text-white/50">
            Bấm vào mảnh trang bị để xem các công thức, hoặc bấm vào ô để xem chi tiết trang bị.
          </p>
        </div>

        {special.length > 0 && (
          <div className={`surface min-w-0 space-y-4 p-4 ${col}`}>
            {special.map(([group, list]) => (
              <div key={group}>
                <h3 className="mb-2 text-sm font-semibold text-white/70">
                  {group} <span className="text-white/55">({list.length})</span>
                </h3>
                <ul className="flex flex-wrap gap-1">
                  {list.map((i) => (
                    <li key={i.id}>
                      <ItemIcon
                        item={i}
                        size={36}
                        active={sel?.kind === "item" && sel.id === i.id}
                        onClick={() => setSel({ kind: "item", id: i.id })}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* điện thoại: chi tiết hiện thành ngăn trượt ở đáy màn hình, không phải cuộn lên xuống */}
      <div
        ref={panelRef}
        className={`surface min-w-0 p-4 max-lg:fixed max-lg:bg-slate-900 max-lg:inset-x-2 max-lg:bottom-2 max-lg:z-40 max-lg:max-h-[55vh] max-lg:overflow-y-auto max-lg:shadow-2xl max-lg:shadow-black/70 ${
          sheet ? "" : "max-lg:hidden"
        } lg:sticky lg:top-[calc(var(--nav-h)+5rem)] lg:max-h-[calc(100vh-var(--nav-h)-6rem)] lg:self-start lg:overflow-y-auto ${col}`}
      >
        <button
          type="button"
          onClick={() => setSheet(false)}
          className="float-right -mt-1 -mr-1 ml-2 rounded-sm border border-white/15 px-2.5 py-1.5 text-xs text-white/70 lg:hidden"
        >
          Đóng
        </button>
        {sel?.kind === "component" && (
          <ComponentDetail
            component={byId.get(sel.id)!}
            html={htmlOf(sel.id)}
            components={components}
            recipe={recipe}
            onPick={(id) => setSel({ kind: "item", id })}
          />
        )}
        {sel?.kind === "item" && <ItemDetail item={byId.get(sel.id)!} html={htmlOf(sel.id)} byId={byId} />}
        {!sel && <p className="text-sm text-white/50">Mùa này không có dữ liệu ghép đồ.</p>}
      </div>
    </div>
  );
}

function Matrix({
  components,
  recipe,
  selectedComponent,
  selectedItem,
  onSelect,
}: {
  components: ItemView[];
  recipe: Map<string, ItemView>;
  selectedComponent: string | null;
  selectedItem: string | null;
  onSelect: (s: Selection) => void;
}) {
  return (
    <table className="border-separate border-spacing-1">
      <thead>
        <tr>
          <th />
          {components.map((c) => (
            <th key={c.id}>
              <ItemIcon
                item={c}
                size={36}
                active={selectedComponent === c.id}
                onClick={() => onSelect({ kind: "component", id: c.id })}
              />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {components.map((row) => (
          <tr key={row.id}>
            <th>
              <ItemIcon
                item={row}
                size={36}
                active={selectedComponent === row.id}
                onClick={() => onSelect({ kind: "component", id: row.id })}
              />
            </th>
            {components.map((col) => {
              const item = recipe.get(pairKey(row.id, col.id));
              const highlight = selectedComponent && (row.id === selectedComponent || col.id === selectedComponent);
              return (
                <td key={col.id} className={highlight ? "rounded bg-amber-300/10" : ""}>
                  {item ? (
                    <ItemIcon
                      item={item}
                      size={36}
                      active={selectedItem === item.id}
                      onClick={() => onSelect({ kind: "item", id: item.id })}
                    />
                  ) : (
                    <span className="block h-11 w-11" />
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ItemIcon({
  item,
  size,
  active,
  onClick,
}: {
  item: ItemView;
  size: number;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={item.name}
      aria-label={item.name}
      className={`block overflow-hidden rounded-lg border-2 p-[2px] transition ${active ? "border-amber-300" : "border-transparent hover:border-white/40"}`}
    >
      <Image src={item.icon} alt={item.name} width={size} height={size} />
    </button>
  );
}

function ComponentDetail({
  component,
  html,
  components,
  recipe,
  onPick,
}: {
  component: ItemView;
  /** null = chưa tải mô tả. */
  html: string | null;
  components: ItemView[];
  recipe: Map<string, ItemView>;
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Image src={component.icon} alt="" width={40} height={40} className="rounded-lg" />
        <div>
          <h3 className="font-semibold">{component.name}</h3>
          <p className="text-xs text-white/50">Mảnh trang bị cơ bản</p>
        </div>
      </div>
      <StatChips stats={component.stats} />
      {html && (
        <p className="mt-2 text-sm text-white/70">
          <HtmlText html={html} />
        </p>
      )}
      <ul className="mt-4 space-y-1.5">
        {components.map((other) => {
          const result = recipe.get(pairKey(component.id, other.id));
          if (!result) return null;
          return (
            <li key={other.id}>
              <button
                onClick={() => onPick(result.id)}
                className="flex min-h-11 w-full items-center gap-2 rounded-sm p-1 pr-3 text-left text-sm hover:bg-white/5"
              >
                <Image src={component.icon} alt="" width={24} height={24} className="rounded-lg" />
                <span className="text-white/55">+</span>
                <Image src={other.icon} alt={other.name} width={24} height={24} className="rounded-lg" />
                <span className="text-white/55">=</span>
                <Image src={result.icon} alt="" width={28} height={28} className="rounded-lg" />
                <span className="truncate font-medium">{result.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ItemDetail({ item, html, byId }: { item: ItemView; html: string | null; byId: Map<string, ItemView> }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Image src={item.icon} alt="" width={48} height={48} className="rounded-lg" />
        <div>
          <h3 className="text-lg font-semibold">{item.name}</h3>
          {item.isUnique && <p className="text-xs text-amber-300">Duy nhất – mỗi tướng chỉ giữ 1 món</p>}
        </div>
      </div>
      <StatChips stats={item.stats} />
      {item.components.length > 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm">
          {item.components.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-white/55">+</span>}
              {byId.get(c) && <Image src={byId.get(c)!.icon} alt="" width={24} height={24} className="rounded-lg" />}
              <span className="text-white/70">{byId.get(c)?.name ?? c}</span>
            </span>
          ))}
        </div>
      )}
      <p className="mt-3 text-sm leading-relaxed text-white/80">
        {html === null ? (
          <span className="text-white/55">Đang tải mô tả…</span>
        ) : html ? (
          <HtmlText html={html} />
        ) : (
          <span className="text-white/55">
            {item.stats ? "Chỉ cộng chỉ số, không có hiệu ứng riêng." : "Chưa có mô tả."}
          </span>
        )}
      </p>
      <ItemPicks item={item} />
    </div>
  );
}

const STAT_DEFS: { key: keyof ItemStats; label: string; pct?: boolean }[] = [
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

/** Chỉ số cơ bản của trang bị dạng chip: "+10% Sức Mạnh Công Kích". */
function StatChips({ stats }: { stats?: ItemStats }) {
  const list = STAT_DEFS.filter((d) => typeof stats?.[d.key] === "number");
  if (!list.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Chỉ số">
      {list.map((d) => {
        const v = stats![d.key]!;
        return (
          <li key={d.key} className="rounded-sm border border-white/10 bg-white/5 px-2 py-1 text-xs text-white/80">
            <span className="font-semibold text-amber-200">
              {v > 0 ? "+" : ""}
              {fmt(v)}
              {d.pct ? "%" : ""}
            </span>{" "}
            {d.label}
          </li>
        );
      })}
    </ul>
  );
}

/** Tướng nên cầm trang bị này (ưu tiên thống kê đội hình, xếp theo hạng trung bình). */
function ItemPicks({ item }: { item: ItemView }) {
  if (!item.picks?.length) return null;
  const artifact = /artifact|ornn/i.test(item.id);
  const hasStats = item.picks.some((p) => p.avgPlace != null);
  return (
    <div className="mt-4 border-t border-white/10 pt-3">
      <h4 className="text-sm font-semibold text-white/80">
        {artifact ? "Tướng nên cầm Tạo Tác này" : "Tướng hợp với trang bị này"}
      </h4>
      {hasStats && (
        <p className="mt-0.5 text-xs text-white/50">Xếp theo hạng trung bình của các bộ trang bị có món này.</p>
      )}
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {item.picks.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="flex min-h-11 items-center gap-2 rounded-sm p-1 pr-2 text-sm hover:bg-white/5"
            >
              <ChampionAvatar name={p.name} icon={p.icon} cost={p.cost} size={36} />
              <span className="min-w-0">
                <span className="block truncate font-medium">{p.name}</span>
                {p.avgPlace != null && (
                  <span className="block text-xs text-white/55">
                    Hạng TB {fmt(p.avgPlace)}
                    {p.games ? ` · ${fmt(p.games)} trận` : ""}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
