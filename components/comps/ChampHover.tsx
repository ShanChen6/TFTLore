"use client";

import Image from "next/image";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ChampInfo } from "@/lib/champ-info";
import { costColor } from "@/lib/ui";
import { LINE_LABEL } from "@/lib/board-lines.mjs";
import { IconLock } from "../ui/icons";

type Ctx = { info: Record<string, ChampInfo>; show: (id: string, el: HTMLElement) => void; hide: () => void };
const HoverCtx = createContext<Ctx | null>(null);

/** Cung cấp dữ liệu tướng và một thẻ hover dùng chung (gắn vào body để không bị khung cha cắt). */
export function ChampHoverProvider({ info, children }: { info: Record<string, ChampInfo>; children: React.ReactNode }) {
  const [state, setState] = useState<{ id: string; rect: DOMRect } | null>(null);
  const ctx: Ctx = {
    info,
    show: (id, el) => setState({ id, rect: el.getBoundingClientRect() }),
    hide: () => setState(null),
  };
  return (
    <HoverCtx.Provider value={ctx}>
      {children}
      {state && info[state.id] && typeof document !== "undefined"
        ? createPortal(<ChampCard c={info[state.id]} anchor={state.rect} />, document.body)
        : null}
    </HoverCtx.Provider>
  );
}

/** Dữ liệu tướng (trang bị đề xuất…) cho các khối trong chi tiết đội hình. */
export function useChampInfo(): Record<string, ChampInfo> {
  return useContext(HoverCtx)?.info ?? {};
}

/** Bọc chân dung tướng: rê chuột (hoặc focus) để xem thẻ thông tin và trang bị đề xuất. */
export function ChampHover({ id, children }: { id: string; children: React.ReactNode }) {
  const ctx = useContext(HoverCtx);
  if (!ctx?.info[id]) return <>{children}</>;
  return (
    <span
      className="inline-flex"
      onMouseEnter={(e) => ctx.show(id, e.currentTarget)}
      onMouseLeave={ctx.hide}
      onFocus={(e) => ctx.show(id, e.currentTarget)}
      onBlur={ctx.hide}
    >
      {children}
    </span>
  );
}

const W = 320;

function ChampCard({ c, anchor }: { c: ChampInfo; anchor: DOMRect }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // ưu tiên bên dưới, thiếu chỗ thì lên trên; căn giữa theo chân dung và giữ trong màn hình
    let top = anchor.bottom + 8;
    if (top + h > vh - 8) top = Math.max(8, anchor.top - h - 8);
    const left = Math.min(Math.max(8, anchor.left + anchor.width / 2 - W / 2), vw - W - 8);
    setPos({ left, top });
  }, [anchor]);
  const cc = costColor(c.cost);
  return (
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-[100] overflow-hidden rounded-lg border border-sky-400/40 bg-slate-950 text-left shadow-2xl shadow-black/70"
      style={{ width: W, left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
    >
      <div className="relative px-3 pt-3 pb-2.5">
        {c.splash && (
          <Image
            src={c.splash}
            alt=""
            fill
            sizes="320px"
            className="object-cover object-[70%_20%] opacity-35 [mask-image:linear-gradient(to_left,black,transparent)]"
          />
        )}
        <div className="relative">
          <p className="font-display text-lg leading-tight font-bold text-white">{c.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/75">
            <span className={`font-semibold ${cc.text}`}>{c.cost} vàng</span>
            {c.role && <span>· {c.role}</span>}
            <span>· {LINE_LABEL[c.line]}</span>
          </p>
          <ul className="mt-2 space-y-1">
            {c.traits.map((t) => (
              <li key={t.name} className="flex items-center gap-1.5 text-xs text-white/85">
                <Image src={t.icon} alt="" width={14} height={14} className="h-3.5 w-3.5 opacity-90" />
                {t.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {c.ability.name && (
        <div className="border-t border-white/[0.08] px-3 py-2.5">
          <p className="flex items-baseline justify-between gap-2 text-sm font-semibold text-white">
            {c.ability.name}
            {c.ability.mana && <span className="text-xs font-normal text-sky-300">{c.ability.mana} năng lượng</span>}
          </p>
          {c.ability.html && (
            <p
              className="mt-1 text-[11px] leading-relaxed text-white/70"
              dangerouslySetInnerHTML={{ __html: c.ability.html }}
            />
          )}
        </div>
      )}
      {(c.items.length > 0 || c.emblemBuild.length > 0) && (
        <div className="space-y-2 border-t border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
          {c.items.length > 0 && <ItemLine label="Trang bị đề xuất" items={c.items} />}
          {c.emblemBuild.length > 0 && <ItemLine label="Với Ấn" items={c.emblemBuild} />}
        </div>
      )}
      {c.unlock && (
        <p className="flex items-start gap-1.5 border-t border-white/[0.08] px-3 py-2 text-[11px] text-amber-100/80">
          <IconLock aria-hidden className="mt-0.5 h-3 w-3 shrink-0" /> {c.unlock}
        </p>
      )}
    </div>
  );
}

function ItemLine({ label, items }: { label: string; items: ChampInfo["items"] }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold text-white/60">{label}</p>
      <div className="flex gap-1.5">
        {items.map((i, k) => (
          <Image
            key={k}
            src={i.icon}
            alt={i.name}
            title={i.name}
            width={30}
            height={30}
            className="rounded-sm ring-1 ring-black/60"
          />
        ))}
      </div>
    </div>
  );
}
