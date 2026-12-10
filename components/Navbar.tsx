"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconBuilder,
  IconClose,
  IconComps,
  IconCurrentSet,
  IconMenu,
  IconMeta,
  IconNostalgia,
  IconSets,
  type Icon,
} from "./ui/icons";
import Logo from "./Logo";
import { CURRENT_SET_ID } from "@/lib/site";

const CURRENT = `/sets/${CURRENT_SET_ID}`;

const LINKS: {
  href: string;
  label: string;
  icon: Icon;
  match: (p: string, hash: string) => boolean;
  badge?: string;
}[] = [
  {
    href: CURRENT,
    label: `Mùa ${CURRENT_SET_ID}`,
    icon: IconCurrentSet,
    match: (p, h) => p === CURRENT && h !== "#comps",
    badge: "Mới",
  },
  { href: "/#timeline", label: "Các mùa", icon: IconSets, match: (p) => p.startsWith("/sets/") && p !== CURRENT },
  { href: "/builder", label: "Xếp đội hình", icon: IconBuilder, match: (p) => p.startsWith("/builder") },
  { href: "/meta", label: "Meta", icon: IconMeta, match: (p) => p.startsWith("/meta") },
  {
    href: `/sets/${CURRENT_SET_ID}#comps`,
    label: "Đội hình đề xuất",
    icon: IconComps,
    match: (p, h) => p === CURRENT && h === "#comps",
  },
  { href: "/nostalgia", label: "Hoài niệm", icon: IconNostalgia, match: (p) => p.startsWith("/nostalgia") },
];

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  // #hash hiện tại: "Mùa 19" và "Đội hình đề xuất" cùng trỏ tới trang mùa, phân biệt bằng #comps
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => {
      setHash(window.location.hash);
      setOpen(false);
    };
    read();
    const t = setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    window.addEventListener("tftlore:hash", read);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
      window.removeEventListener("tftlore:hash", read);
    };
  }, [pathname]);

  // Đóng menu khi chuyển trang hoặc bấm Esc
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-slate-950/80 backdrop-blur-xl">
      <nav
        aria-label="Điều hướng chính"
        className="mx-auto flex max-w-page items-center justify-between gap-3 px-page py-1"
      >
        <Link href="/" className="flex min-h-11 items-center gap-2 rounded-sm" aria-label="TFTLore – Trang chủ">
          <Logo variant="wordmark" height={30} priority />
        </Link>

        {/* Từ máy tính bảng ngang trở lên: thanh liên kết đầy đủ */}
        <ul className="hidden items-center gap-1 text-sm lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <NavLink link={l} active={l.match(pathname, hash)} />
            </li>
          ))}
        </ul>

        {/* Điện thoại / máy tính bảng dọc: lối tắt Mùa hiện hành + menu */}
        <div className="flex items-center gap-1 lg:hidden">
          <Link
            href={CURRENT}
            onClick={samePage}
            className={`flex min-h-11 items-center gap-1.5 rounded-sm px-3 text-sm ${
              LINKS[0].match(pathname, hash) ? "text-amber-300" : "text-white/75 hover:text-white"
            }`}
          >
            Mùa {CURRENT_SET_ID}
            <span className="rounded-sm bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1.5 text-[10px] font-bold leading-4 text-slate-950">
              Mới
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Đóng menu" : "Mở menu"}
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/[0.08]"
          >
            {open ? <IconClose aria-hidden className="h-5 w-5" /> : <IconMenu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <>
          {/* Menu đè lên trang (không đẩy nội dung xuống); bấm ra ngoài để đóng */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-full -z-10 h-[100dvh] bg-slate-950/60 lg:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--nav-h))] overflow-y-auto border-y border-white/[0.07] bg-slate-950 shadow-2xl shadow-black/50 lg:hidden"
          >
            <ul className="mx-auto grid max-w-page gap-1 px-page py-3 sm:grid-cols-2">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <NavLink link={l} active={l.match(pathname, hash)} block />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </header>
  );
}

/**
 * Liên kết tới chính trang đang mở nhưng khác #hash (vd. "Đội hình đề xuất" khi đang ở trang Mùa 19): Link của Next
 * đổi URL bằng pushState, không phát hashchange nên tab không đổi. Tự đổi URL, phát hashchange cho SetTabs và cuộn
 * lên đầu trang.
 */
function samePage(e: React.MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const url = new URL(e.currentTarget.href);
  if (url.pathname !== window.location.pathname) return;
  e.preventDefault();
  if (url.hash !== window.location.hash) {
    history.pushState(null, "", url.pathname + url.hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

function NavLink({
  link: l,
  active,
  block = false,
}: {
  link: (typeof LINKS)[number];
  active: boolean;
  block?: boolean;
}) {
  const Icon = l.icon;
  return (
    <Link
      href={l.href}
      onClick={samePage}
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-11 items-center gap-2 rounded-sm px-3 transition ${block ? "text-base" : ""} ${
        active ? "text-amber-300" : "text-white/70 hover:text-white"
      }`}
    >
      <Icon aria-hidden className={`h-4 w-4 transition ${active ? "text-amber-300" : "text-white/50"}`} />
      {l.label}
      {l.badge && (
        <span className="rounded-sm bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1.5 text-[10px] font-bold leading-4 text-slate-950">
          {l.badge}
        </span>
      )}
    </Link>
  );
}
