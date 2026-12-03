"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import HtmlText from "./HtmlText";
import { useSetDetails } from "./useSetDetails";
import type { EmblemCraftingView, ItemView } from "./view";

type Selection = { kind: "component"; id: string } | { kind: "item"; id: string } | null;

const pairKey = (a: string, b: string) => [a, b].sort().join("+");

function groupOf(item: ItemView): string {
  const id = item.id.toLowerCase();
  if (id.includes("emblem") || item.name.startsWith("Ấn ")) return "Ấn Tộc/Hệ";
  if (id.includes("radiant")) return "Ánh Sáng";
  if (id.includes("shadow")) return "Bóng Tối";
  if (id.includes("artifact") || id.includes("ornn")) return "Tạo Tác";
  return "Khác";
}

export default function ItemCombiner({
  setId,
  items,
  emblemCrafting,
}: {
  setId: string;
  items: ItemView[];
  emblemCrafting?: EmblemCraftingView;
}) {
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Mảnh cơ bản = trang bị không có công thức nhưng được dùng để ghép trang bị khác.
  const components = useMemo(() => {
    const used = new Set(items.flatMap((i) => i.components));
    return items.filter((i) => i.components.length === 0 && used.has(i.id));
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
      const inMatrix = componentIds.has(i.id) || (i.components.length === 2 && i.components.every((c) => componentIds.has(c)));
      if (inMatrix) continue;
      // Ấn đã hiển thị ở khu ghép Ấn
      if (emblemCrafting?.uncraftable.some((e) => e.id === i.id)) continue;
      const g = groupOf(i);
      groups.set(g, [...(groups.get(g) ?? []), i]);
    }
    return [...groups.entries()];
  }, [items, componentIds, emblemCrafting]);

  const [sel, setSelRaw] = useState<Selection>(components[0] ? { kind: "component", id: components[0].id } : null);
  const [touched, setTouched] = useState(false);
  const setSel = (s: Selection) => {
    setTouched(true);
    setSelRaw(s);
  };
  // Mô tả trang bị chỉ tải khi người dùng tương tác với bảng ghép đồ.
  const { details } = useSetDetails(setId, touched);
  const htmlOf = (id: string) => (details ? (details.items[id] ?? "") : null);
  const selectedComponent = sel?.kind === "component" ? sel.id : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <div className="min-w-0 space-y-4">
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

      <div className="min-w-0 surface p-4">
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

      {emblemCrafting && (
        <section className="lg:col-span-2" aria-labelledby="ghep-an">
          <h3 id="ghep-an" className="text-lg font-bold">
            Ghép Ấn bằng Xẻng Vàng và Chảo Vàng
          </h3>
          <p className="mt-1 text-sm text-white/60">
            Xẻng Vàng hoặc Chảo Vàng + 1 mảnh trang bị = Ấn Tộc/Hệ (+1 Tộc/Hệ cho tướng mang). Hai dụng cụ ghép với nhau
            cho trang bị Chiến Thuật.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {emblemCrafting.tools.map((t) => (
              <div key={t.tool.id} className="rounded-xl border border-white/[0.07] bg-slate-950/40 p-3">
                <div className="flex items-center gap-2">
                  <ItemIcon item={t.tool} size={32} active={sel?.kind === "item" && sel.id === t.tool.id} onClick={() => setSel({ kind: "item", id: t.tool.id })} />
                  <span className="font-semibold">{t.tool.name} + mảnh = {t.label}</span>
                </div>
                <ul className="mt-2 space-y-1">
                  {t.recipes.map(({ component, emblem }) => (
                    <li key={emblem.id}>
                      <button
                        type="button"
                        onClick={() => setSel({ kind: "item", id: emblem.id })}
                        className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-sm transition hover:bg-white/[0.06] ${
                          sel?.kind === "item" && sel.id === emblem.id ? "bg-amber-300/10 ring-1 ring-amber-300/50" : ""
                        }`}
                      >
                        <Image src={component.icon} alt={component.name} title={component.name} width={28} height={28} className="h-7 w-7 shrink-0 rounded" />
                        <span aria-hidden className="text-white/40">+</span>
                        <Image src={t.tool.icon} alt={t.tool.name} title={t.tool.name} width={28} height={28} className="h-7 w-7 shrink-0 rounded" />
                        <span aria-hidden className="text-white/40">=</span>
                        <Image src={emblem.icon} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded" />
                        <span className="min-w-0 truncate font-medium">{emblem.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {emblemCrafting.uncraftable.length > 0 && (
            <div className="mt-4">
              <h4 className="text-sm font-semibold text-white/80">
                Ấn độc nhất, không ghép được{" "}
                <span className="font-normal text-white/50">(chỉ nhận qua Lõi Nâng Cấp hoặc phần thưởng)</span>
              </h4>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {emblemCrafting.uncraftable.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setSel({ kind: "item", id: e.id })}
                      className={`flex min-h-11 items-center gap-2 rounded-lg border border-white/[0.07] px-2 text-sm hover:bg-white/[0.06] ${
                        sel?.kind === "item" && sel.id === e.id ? "bg-amber-300/10 ring-1 ring-amber-300/50" : ""
                      }`}
                    >
                      <Image src={e.icon} alt="" width={28} height={28} className="h-7 w-7 rounded" />
                      {e.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {special.length > 0 && (
        <div className="lg:col-span-2">
          {special.map(([group, list]) => (
            <div key={group} className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-white/70">
                {group} <span className="text-white/55">({list.length})</span>
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {list.map((i) => (
                  <li key={i.id}>
                    <ItemIcon item={i} size={40} active={sel?.kind === "item" && sel.id === i.id} onClick={() => setSel({ kind: "item", id: i.id })} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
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
              <ItemIcon item={c} size={36} active={selectedComponent === c.id} onClick={() => onSelect({ kind: "component", id: c.id })} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {components.map((row) => (
          <tr key={row.id}>
            <th>
              <ItemIcon item={row} size={36} active={selectedComponent === row.id} onClick={() => onSelect({ kind: "component", id: row.id })} />
            </th>
            {components.map((col) => {
              const item = recipe.get(pairKey(row.id, col.id));
              const highlight = selectedComponent && (row.id === selectedComponent || col.id === selectedComponent);
              return (
                <td key={col.id} className={highlight ? "rounded bg-amber-300/10" : ""}>
                  {item ? (
                    <ItemIcon item={item} size={36} active={selectedItem === item.id} onClick={() => onSelect({ kind: "item", id: item.id })} />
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

function ItemIcon({ item, size, active, onClick }: { item: ItemView; size: number; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      title={item.name}
      aria-label={item.name}
      className={`block overflow-hidden rounded-md border-2 p-[2px] transition ${active ? "border-amber-300" : "border-transparent hover:border-white/40"}`}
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
        <Image src={component.icon} alt="" width={40} height={40} className="rounded" />
        <div>
          <h3 className="font-semibold">{component.name}</h3>
          <p className="text-xs text-white/50">Mảnh trang bị cơ bản</p>
        </div>
      </div>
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
              <button onClick={() => onPick(result.id)} className="flex min-h-11 w-full items-center gap-2 rounded-lg p-1 text-left text-sm hover:bg-white/5">
                <Image src={component.icon} alt="" width={24} height={24} className="rounded" />
                <span className="text-white/55">+</span>
                <Image src={other.icon} alt={other.name} width={24} height={24} className="rounded" />
                <span className="text-white/55">=</span>
                <Image src={result.icon} alt="" width={28} height={28} className="rounded" />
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
        <Image src={item.icon} alt="" width={48} height={48} className="rounded" />
        <div>
          <h3 className="text-lg font-semibold">{item.name}</h3>
          {item.isUnique && <p className="text-xs text-amber-300">Duy nhất – mỗi tướng chỉ giữ 1 món</p>}
        </div>
      </div>
      {item.components.length > 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm">
          {item.components.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span className="text-white/55">+</span>}
              {byId.get(c) && <Image src={byId.get(c)!.icon} alt="" width={24} height={24} className="rounded" />}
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
          <span className="text-white/55">Chưa có mô tả.</span>
        )}
      </p>
    </div>
  );
}
