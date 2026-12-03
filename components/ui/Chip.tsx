import type { Icon as LucideIcon } from "./icons";

type Tone = "default" | "gold" | "accent" | "warning" | "highlight";

const TONE: Record<Tone, string> = {
  default: "",
  gold: "font-display font-semibold text-amber-200",
  accent: "border-fuchsia-400/30 text-fuchsia-200",
  warning: "border-amber-300/30 bg-amber-300/[0.08] text-amber-100",
  highlight: "border-transparent bg-gradient-to-r from-fuchsia-500 to-amber-400 font-semibold text-slate-950",
};

/** Nhãn nhỏ dạng viên thuốc. */
export default function Chip({
  tone = "default",
  icon: Icon,
  className = "",
  as: Tag = "span",
  children,
}: {
  as?: "span" | "li";
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag className={`chip ${TONE[tone]} ${className}`}>
      {Icon && <Icon aria-hidden className="h-3.5 w-3.5 shrink-0" />}
      {children}
    </Tag>
  );
}
