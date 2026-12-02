"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { CURRENT_SET_ID } from "@/lib/site";

const CURRENT = `/sets/${CURRENT_SET_ID}`;

const LINKS = [
  { href: CURRENT, label: `Mùa ${CURRENT_SET_ID}`, match: (p: string) => p === CURRENT, badge: "Mới" },
  { href: "/#timeline", label: "Các mùa", match: (p: string) => p.startsWith("/sets/") && p !== CURRENT },
  { href: "/builder", label: "Xếp đội hình", short: "Đội hình", match: (p: string) => p.startsWith("/builder") },
  { href: "/nostalgia", label: "Hoài niệm", match: (p: string) => p.startsWith("/nostalgia") },
];

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-slate-950/75 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1">
        <Link href="/" className="flex min-h-11 items-center gap-2 rounded-full" aria-label="TFTLore – Trang chủ">
          <Logo className="h-8 w-8" />
          <span className="font-display text-lg font-bold tracking-tight">
            TFT<span className="text-amber-300">Lore</span>
          </span>
        </Link>
        <ul className="flex items-center gap-0.5 text-sm sm:gap-1">
          {LINKS.map((l) => {
            const active = l.match(pathname);
            return (
              <li key={l.href} className={l.href === "/#timeline" ? "hidden sm:block" : ""}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-11 items-center gap-1.5 rounded-full px-2.5 transition sm:px-3 ${
                    active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {l.short ? (
                    <>
                      <span className="sm:hidden">{l.short}</span>
                      <span className="hidden sm:inline">{l.label}</span>
                    </>
                  ) : (
                    l.label
                  )}
                  {l.badge && (
                    <span className="hidden rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1.5 text-[10px] font-bold leading-4 text-slate-950 min-[420px]:inline">
                      {l.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
