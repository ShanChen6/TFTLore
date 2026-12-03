/** Cuộn ngang thanh chứa (tab, bộ lọc) để phần tử được chọn nằm giữa, không làm cuộn trang theo chiều dọc. */
export function centerInScroller(el: HTMLElement | null) {
  const box = el?.parentElement;
  if (!el || !box || box.scrollWidth <= box.clientWidth) return;
  const left = el.offsetLeft - box.offsetLeft - (box.clientWidth - el.clientWidth) / 2;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
}
