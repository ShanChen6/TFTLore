/** Tiêu đề khu vực: nhãn nhỏ, tiêu đề, mô tả và hành động bên phải (nếu có). */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  as: Tag = "h2",
  className = "",
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const size = Tag === "h1" ? "text-3xl sm:text-4xl lg:text-5xl" : Tag === "h2" ? "text-2xl sm:text-3xl" : "text-xl";
  return (
    <div className={`mb-6 flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Tag className={`${eyebrow ? "mt-2" : ""} font-bold text-balance ${size}`}>{title}</Tag>
        {description && <p className="mt-2 leading-relaxed text-pretty text-white/70">{description}</p>}
      </div>
      {action}
    </div>
  );
}
