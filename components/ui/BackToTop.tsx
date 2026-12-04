"use client";

import { useEffect, useState } from "react";
import { IconArrowUp } from "./icons";

/** Nút cuộn lên đầu trang ở góc dưới bên phải, hiện khi đã cuộn quá một màn hình. */
export default function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      aria-label="Cuộn lên đầu trang"
      title="Lên đầu trang"
      tabIndex={show ? 0 : -1}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className={`fixed right-4 bottom-4 z-40 flex h-11 w-11 items-center justify-center rounded-md border border-amber-300/50 bg-slate-950/85 text-amber-200 shadow-lg shadow-black/40 backdrop-blur transition duration-200 hover:border-amber-300 hover:bg-amber-300 hover:text-slate-950 sm:right-6 sm:bottom-6 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <IconArrowUp aria-hidden className="h-5 w-5" />
    </button>
  );
}
