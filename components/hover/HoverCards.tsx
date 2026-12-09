"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { ChampInfo } from "@/lib/champ-info";
import type { HoverData } from "@/lib/hover-data";
import { statLines } from "@/lib/item-stats";
import { costColor, RARITY } from "@/lib/ui";
import { LINE_LABEL } from "@/lib/board-lines.mjs";
import { CURRENT_SET_ID } from "@/lib/site";
import { IconLock } from "../ui/icons";

/**
 * Thẻ hover dùng chung toàn trang: tướng, trang bị, Lõi Nâng Cấp, Tộc/Hệ.
 * Bọc phần tử bằng <Hover kind id>; dữ liệu của mùa tải một lần từ /api/sets/<id>/hover ở lần rê chuột đầu tiên.
 * Mùa mặc định là mùa hiện hành, đổi bằng <HoverSet id>.
 */
export type HoverKind = "champ" | "item" | "augment" | "trait";
type Target = { kind: HoverKind; id: string; set: string; rect: DOMRect; count?: number };

// ---- kho trạng thái nhỏ (không cần provider ở gốc cho phần kích hoạt) ----
let current: Target | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function showHover(t: Target) {
  current = t;
  emit();
}
export function hideHover() {
  if (!current) return;
  current = null;
  emit();
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

const cache = new Map<string, HoverData | Promise<HoverData | null> | null>();
function loadSet(set: string): HoverData | Promise<HoverData | null> | null {
  if (!cache.has(set)) {
    const p = fetch(`/api/sets/${set}/hover`)
      .then((r) => (r.ok ? (r.json() as Promise<HoverData>) : null))
      .catch(() => null)
      .then((d) => {
        cache.set(set, d);
        emit();
        return d;
      });
    cache.set(set, p);
  }
  return cache.get(set)!;
}
/** Tải sẵn dữ liệu hover của một mùa (vd. khi mở Xếp đội hình). */
export function preloadHover(set: string) {
  loadSet(set);
}

const SetCtx = createContext<string>(CURRENT_SET_ID);
export function HoverSet({ id, children }: { id: string; children: React.ReactNode }) {
  return <SetCtx.Provider value={id}>{children}</SetCtx.Provider>;
}

/**
 * Bọc một phần tử để gắn thẻ hover khi phần tử không phải ảnh icon có sẵn đường dẫn chuẩn.
 * `count`: số tướng đang có (thẻ Tộc/Hệ tô mốc đạt được).
 */
export function Hover({
  kind,
  id,
  set,
  count,
  className = "inline-flex",
  children,
}: {
  kind: HoverKind;
  id: string;
  set?: string;
  count?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ctxSet = useContext(SetCtx);
  return (
    <span className={className} data-hover={`${kind}|${set ?? ctxSet}|${id}`} data-hover-count={count}>
      {children}
    </span>
  );
}

// Ảnh icon trong dự án có dạng /assets/set<mùa>/<loại>/<id>[-sm].webp: tự nhận ra để hiện thẻ ở mọi nơi.
const ICON_RE = /\/assets\/set([\d.]+)\/(champions|items|augments|traits)\/([^/?#]+?)(?:-sm)?\.(?:webp|png)/;
const KIND: Record<string, HoverKind> = { champions: "champ", items: "item", augments: "augment", traits: "trait" };

function targetOf(
  el: Element | null,
): { kind: HoverKind; set: string; id: string; el: Element; count?: number } | null {
  if (!el || el.closest("[data-no-hover]")) return null;
  const tagged = el.closest("[data-hover]");
  if (tagged) {
    const [kind, set, id] = tagged.getAttribute("data-hover")!.split("|");
    const c = tagged.getAttribute("data-hover-count");
    return { kind: kind as HoverKind, set, id, el: tagged, count: c ? Number(c) : undefined };
  }
  if (el.tagName !== "IMG") return null;
  const m = ICON_RE.exec((el as HTMLImageElement).getAttribute("src") ?? "");
  if (!m) return null;
  const c = el.closest("[data-hover-count]")?.getAttribute("data-hover-count");
  return { kind: KIND[m[2]], set: m[1], id: decodeURIComponent(m[3]), el, count: c ? Number(c) : undefined };
}

/** Gắn một lần ở layout gốc: lắng nghe rê chuột trên toàn trang và vẽ thẻ vào body. */
export function HoverRoot() {
  const t = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  useEffect(() => {
    let on: Element | null = null;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      const hit = targetOf(e.target as Element);
      if (!hit) {
        if (on) {
          on = null;
          hideHover();
        }
        return;
      }
      if (hit.el === on) return;
      on = hit.el;
      loadSet(hit.set);
      showHover({ kind: hit.kind, id: hit.id, set: hit.set, rect: hit.el.getBoundingClientRect(), count: hit.count });
    };
    const focus = (e: FocusEvent) => {
      const hit = targetOf(e.target as Element) ?? targetOf((e.target as Element).querySelector?.("img") ?? null);
      if (!hit) return;
      on = hit.el;
      loadSet(hit.set);
      showHover({ kind: hit.kind, id: hit.id, set: hit.set, rect: hit.el.getBoundingClientRect(), count: hit.count });
    };
    const hide = () => {
      on = null;
      hideHover();
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    window.addEventListener("resize", hide);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);
  const data = useSyncExternalStore(
    subscribe,
    () => (t ? cache.get(t.set) : undefined),
    () => undefined,
  );
  if (!t || !data || data instanceof Promise) return null;
  const body =
    t.kind === "champ"
      ? data.champs[t.id] && <ChampBody c={data.champs[t.id]} />
      : t.kind === "item"
        ? data.items[t.id] && <ItemBody i={data.items[t.id]} />
        : t.kind === "augment"
          ? data.augments[t.id] && <AugmentBody a={data.augments[t.id]} />
          : data.traits[t.id] && <TraitBody tr={data.traits[t.id]} count={t.count} />;
  if (!body) return null;
  return createPortal(
    <Card anchor={t.rect} width={t.kind === "item" || t.kind === "augment" ? 288 : 320}>
      {body}
    </Card>,
    document.body,
  );
}

function Card({ anchor, width, children }: { anchor: DOMRect; width: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // ưu tiên bên dưới, thiếu chỗ thì lên trên; căn giữa theo phần tử và giữ trong màn hình
    let top = anchor.bottom + 8;
    if (top + h > vh - 8) top = Math.max(8, anchor.top - h - 8);
    const left = Math.min(Math.max(8, anchor.left + anchor.width / 2 - width / 2), vw - width - 8);
    setPos({ left, top });
  }, [anchor, width]);
  return (
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-[100] overflow-hidden rounded-lg border border-white/15 bg-slate-950 text-left shadow-2xl shadow-black/70"
      style={{ width, left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
    >
      {children}
    </div>
  );
}

export function ChampBody({ c }: { c: ChampInfo }) {
  const cc = costColor(c.cost);
  return (
    <>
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
          {c.items.length > 0 && <IconLine label="Trang bị đề xuất" list={c.items} />}
          {c.emblemBuild.length > 0 && <IconLine label="Với Ấn" list={c.emblemBuild} />}
        </div>
      )}
      {c.unlock && (
        <p className="flex items-start gap-1.5 border-t border-white/[0.08] px-3 py-2 text-[11px] text-amber-100/80">
          <IconLock aria-hidden className="mt-0.5 h-3 w-3 shrink-0" /> {c.unlock}
        </p>
      )}
    </>
  );
}

function IconLine({ label, list }: { label: string; list: { name: string; icon: string }[] }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold text-white/60">{label}</p>
      <div className="flex gap-1.5">
        {list.map((i, k) => (
          <Image key={k} src={i.icon} alt={i.name} width={30} height={30} className="rounded-sm ring-1 ring-black/60" />
        ))}
      </div>
    </div>
  );
}

function ItemBody({ i }: { i: HoverData["items"][string] }) {
  const stats = statLines(i.stats);
  return (
    <div className="p-3">
      <div className="flex items-center gap-2.5">
        <Image src={i.icon} alt="" width={40} height={40} className="h-10 w-10 rounded-md ring-1 ring-black/60" />
        <div className="min-w-0">
          <p className="font-semibold leading-tight text-white">{i.name}</p>
          {i.parts.length > 0 && (
            <p className="mt-1 flex items-center gap-1 text-xs text-white/55">
              {i.parts.map((p, k) => (
                <span key={k} className="flex items-center gap-1">
                  {k > 0 && "+"}
                  <Image src={p.icon} alt={p.name} width={18} height={18} className="h-[18px] w-[18px] rounded-sm" />
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
      {stats.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-white/80">
          {stats.map((s) => (
            <li key={s.key}>
              <span className="font-semibold text-amber-200">{s.value}</span> {s.label}
            </li>
          ))}
        </ul>
      )}
      {i.html && (
        <p className="mt-2 text-[11px] leading-relaxed text-white/70" dangerouslySetInnerHTML={{ __html: i.html }} />
      )}
      {i.unique && <p className="mt-1.5 text-[11px] text-amber-300">Duy nhất: mỗi tướng chỉ giữ 1 món</p>}
    </div>
  );
}

function AugmentBody({ a }: { a: HoverData["augments"][string] }) {
  return (
    <div className="p-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-black ring-1 ring-white/10">
          <Image src={a.icon} alt="" width={36} height={36} className="h-9 w-9" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold leading-tight text-white">{a.name}</p>
          {a.rarity && (
            <p className={`mt-0.5 text-xs font-semibold ${RARITY[a.rarity].text}`}>{RARITY[a.rarity].label}</p>
          )}
        </div>
      </div>
      {a.text && <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-white/75">{a.text}</p>}
    </div>
  );
}

function TraitBody({ tr, count }: { tr: HoverData["traits"][string]; count?: number }) {
  const reached = count == null ? -1 : tr.rows.reduce((acc, r, i) => (count >= r.count ? i : acc), -1);
  return (
    <div className="p-3">
      <div className="flex items-center gap-2">
        <Image src={tr.icon} alt="" width={22} height={22} className="h-[22px] w-[22px]" />
        <p className="font-semibold text-white">{tr.name}</p>
      </div>
      {tr.intro && (
        <p
          className="mt-1.5 text-[11px] leading-relaxed text-white/70"
          dangerouslySetInnerHTML={{ __html: tr.intro }}
        />
      )}
      {tr.rows.some((r) => r.html) && (
        <ul className="mt-2 space-y-1">
          {tr.rows.map((r, i) => (
            <li
              key={i}
              className={`flex gap-2 text-[11px] leading-relaxed ${i === reached ? "text-white" : "text-white/50"}`}
            >
              <span
                className={`flex h-4 min-w-4 shrink-0 items-center justify-center rounded-sm px-1 text-[10px] font-bold ${
                  i === reached ? "bg-amber-300 text-slate-950" : "bg-white/10"
                }`}
              >
                {r.count}
              </span>
              <span dangerouslySetInnerHTML={{ __html: r.html }} />
            </li>
          ))}
        </ul>
      )}
      {tr.champs.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {tr.champs.map((c) => (
            <Image
              key={c.id}
              src={c.icon}
              alt={c.name}
              width={26}
              height={26}
              className={`h-[26px] w-[26px] rounded-sm border ${costColor(c.cost).border}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
