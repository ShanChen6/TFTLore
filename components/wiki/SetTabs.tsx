"use client";

import { useEffect, useRef, useState } from "react";
import { centerInScroller } from "../ui/centerInScroller";

export interface SetTab {
  id: string;
  label: string;
  count: number;
}

/**
 * Tab cho trang Mùa: mỗi lần chỉ hiện một phần (Tướng, Tộc/Hệ, Trang bị, Lõi Nâng Cấp).
 * Các phần vẫn được render sẵn (ẩn bằng `hidden`) để giữ nội dung cho tìm kiếm và giữ trạng thái bộ lọc khi đổi tab.
 * Tab đang mở được ghi vào #hash để chia sẻ link. Panel có id `panel-<tab>` (khác #hash) để trình duyệt/Next
 * không tự cuộn tới panel khi mở link có #hash: panel còn ẩn lúc cuộn nên trang bị đẩy xuống tận footer.
 */
export default function SetTabs({ tabs, panels }: { tabs: SetTab[]; panels: Record<string, React.ReactNode> }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      // không có #hash (vd. bấm "Mùa 19" trên header khi đang ở #comps): về tab đầu
      const id = window.location.hash.slice(1) || tabs[0]?.id;
      if (tabs.some((t) => t.id === id)) {
        setActive(id);
        requestAnimationFrame(() => centerInScroller(document.getElementById(`tab-${id}`)));
      }
    };
    fromHash();
    // Chuyển trang bằng Link: Next cập nhật URL (có #hash) sau khi effect này chạy, nên đọc lại một nhịp sau
    // và đưa trang về đầu (Next tự cuộn theo #hash, không tìm thấy phần tử thì cuộn lệch xuống)
    const t = setTimeout(() => {
      if (tabs.some((x) => `#${x.id}` === window.location.hash)) {
        fromHash();
        window.scrollTo({ top: 0 });
      }
    }, 0);
    // Link của Next đổi #hash bằng pushState nên không phát hashchange: bắt cú bấm vào liên kết cùng trang
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (a && a.pathname === window.location.pathname) setTimeout(fromHash, 0);
    };
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("popstate", fromHash);
    document.addEventListener("click", onClick);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("popstate", fromHash);
      document.removeEventListener("click", onClick);
    };
  }, [tabs]);

  const select = (id: string) => {
    setActive(id);
    centerInScroller(document.getElementById(`tab-${id}`));
    history.replaceState(null, "", `#${id}`);
    // báo cho header (link "Đội hình đề xuất" sáng khi đang ở #comps)
    window.dispatchEvent(new Event("tftlore:hash"));
    // nếu thanh tab đã dính trên đầu thì đưa nội dung về đầu tab mới
    const top = bar.current?.getBoundingClientRect().top ?? 0;
    if (top <= 80) bar.current?.scrollIntoView({ block: "start" });
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : null;
    if (next === null) return;
    e.preventDefault();
    select(tabs[next].id);
    document.getElementById(`tab-${tabs[next].id}`)?.focus();
  };

  return (
    <>
      <div
        ref={bar}
        className="sticky top-[var(--nav-h)] z-10 -mx-4 mb-8 scroll-mt-[var(--nav-h)] border-b border-white/[0.07] bg-slate-950/85 px-4 py-2 backdrop-blur-xl"
      >
        <div role="tablist" aria-label="Nội dung mùa" className="flex gap-1 overflow-x-auto">
          {tabs.map((t, i) => {
            const on = t.id === active;
            return (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={`panel-${t.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(t.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm border px-4 text-sm transition ${
                  on
                    ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                    : "border-transparent text-white/75 hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                {t.label} <span className={on ? "text-amber-200/80" : "text-white/50"}>{t.count}</span>
              </button>
            );
          })}
        </div>
      </div>
      {tabs.map((t) => (
        <section
          key={t.id}
          id={`panel-${t.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${t.id}`}
          hidden={t.id !== active}
        >
          {panels[t.id]}
        </section>
      ))}
    </>
  );
}
