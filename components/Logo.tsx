import Image from "next/image";

/** Tỉ lệ ảnh gốc của logo (public/brand). */
const WORDMARK_RATIO = 2004 / 498;

/**
 * Logo TFTLore: lục giác bàn cờ ôm cuốn sách mở thành chữ "T".
 * - variant "mark": chỉ biểu tượng
 * - variant "wordmark": biểu tượng + chữ TFTLore
 */
export default function Logo({
  variant = "mark",
  height = 32,
  className = "",
  priority = false,
}: {
  variant?: "mark" | "wordmark";
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  if (variant === "wordmark") {
    return (
      <Image
        src="/brand/logo-wordmark.webp"
        alt="TFTLore"
        width={Math.round(height * WORDMARK_RATIO)}
        height={height}
        priority={priority}
        className={className}
        style={{ height, width: "auto" }}
      />
    );
  }
  return (
    <Image
      src="/brand/logo-mark.webp"
      alt=""
      aria-hidden
      width={height}
      height={height}
      priority={priority}
      className={className}
    />
  );
}
