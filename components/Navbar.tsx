"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, History, LayoutGrid, Menu, Sparkles, Swords, X, type LucideIcon } from "lucide-react";
import Logo from "./Logo";
import { CURRENT_SET_ID } from "@/lib/site";

const CURRENT = `/sets/${CURRENT_SET_ID}`;

const LINKS: { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean; badge?: string }[] = [
  { href: CURRENT, label: `Mùa ${CURRENT_SET_ID}`, icon: Sparkles, match: (p) => p === CURRENT, badge: "Mới" },
  { href: "/#timeline", label: "Các mùa", icon: BookOpen, match: (p) => p.startsWith("/sets/") && p !== CURRENT },
  { href: "/builder", label: "Xếp đội hình", icon: LayoutGrid, match: (p) => p.startsWith("/builder") },
  { href: "/comps", label: "Đội hình đề xuất", icon: Swords, match: (p) => p.startsWith("/comps") },
  { href: "/nostalgia", label: "Hoài niệm", icon: History, match: (p) => p.startsWith("/nostalgia") },
];

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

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
      <nav aria-label="Điều hướng chính" className="mx-auto flex max-w-page items-center justify-between gap-3 px-page py-1">
        <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full" aria-label="TFTLore – Trang chủ">
          <Logo className="h-8 w-8" />
          <span className="font-display text-lg font-bold tracking-tight">
            TFT<span className="text-amber-300">Lore</span>
          </span>
        </Link>

        {/* Từ máy tính bảng ngang trở lên: thanh liên kết đầy đủ */}
        <ul className="hidden items-center gap-1 text-sm lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <NavLink link={l} active={l.match(pathname)} />
            </li>
          ))}
        </ul>

        {/* Điện thoại / máy tính bảng dọc: lối tắt Mùa hiện hành + menu */}
        <div className="flex items-center gap-1 lg:hidden">
          <Link
            href={CURRENT}
            className={`flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm ${
              pathname === CURRENT ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/[0.06]"
            }`}
          >
            Mùa {CURRENT_SET_ID}
            <span className="rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1.5 text-[10px] font-bold leading-4 text-slate-950">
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
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-white/[0.07] bg-slate-950/95 lg:hidden">
          <ul className="mx-auto grid max-w-page gap-1 px-page py-3 sm:grid-cols-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <NavLink link={l} active={l.match(pathname)} block />
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}

function NavLink({ link: l, active, block = false }: { link: (typeof LINKS)[number]; active: boolean; block?: boolean }) {
  const Icon = l.icon;
  return (
    <Link
      href={l.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-11 items-center gap-2 rounded-full px-3 transition ${block ? "rounded-xl text-base" : ""} ${
        active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      <Icon aria-hidden className={`h-4 w-4 ${active ? "text-amber-300" : "text-white/50"}`} />
      {l.label}
      {l.badge && (
        <span className="rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1.5 text-[10px] font-bold leading-4 text-slate-950">
          {l.badge}
        </span>
      )}
    </Link>
  );
}
