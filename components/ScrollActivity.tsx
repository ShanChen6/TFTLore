"use client";

import { useEffect } from "react";

/** Gắn data-scrolling lên <html> khi đang cuộn trang (để hiện thanh cuộn), gỡ sau 900ms không cuộn. */
export default function ScrollActivity() {
  useEffect(() => {
    const html = document.documentElement;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      html.setAttribute("data-scrolling", "");
      clearTimeout(timer);
      timer = setTimeout(() => html.removeAttribute("data-scrolling"), 900);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, []);
  return null;
}
