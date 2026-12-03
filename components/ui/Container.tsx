/** Khung nội dung chuẩn của trang: căn giữa, rộng tối đa theo màn hình, lề ngang thích ứng. */
export default function Container({
  as: Tag = "div",
  className = "",
  children,
}: {
  as?: "div" | "section" | "main" | "header" | "nav";
  className?: string;
  children: React.ReactNode;
}) {
  return <Tag className={`mx-auto w-full max-w-page px-page ${className}`}>{children}</Tag>;
}
