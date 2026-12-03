/** Khung thẻ dùng chung (nền mờ, viền mảnh). */
export default function Card({
  as: Tag = "div",
  hover = false,
  className = "",
  children,
}: {
  as?: "div" | "article" | "li" | "section";
  hover?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return <Tag className={`surface ${hover ? "surface-hover" : ""} ${className}`}>{children}</Tag>;
}
