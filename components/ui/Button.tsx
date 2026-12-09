import { CONTROL_H } from "@/lib/ui";
import Link from "next/link";
import type { Icon as LucideIcon } from "./icons";

type Variant = "primary" | "ghost" | "subtle";

const VARIANT: Record<Variant, string> = {
  primary: "btn-primary",
  ghost: "btn-ghost",
  subtle:
    "inline-flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-white/75 transition hover:bg-white/[0.07] hover:text-white",
};

type Common = {
  variant?: Variant;
  icon?: LucideIcon;
  /** Icon đặt sau chữ (mũi tên "xem tiếp"). */
  iconEnd?: LucideIcon;
  className?: string;
  children: React.ReactNode;
};

function Inner({ icon: Icon, iconEnd: IconEnd, children }: Pick<Common, "icon" | "iconEnd" | "children">) {
  return (
    <>
      {Icon && <Icon aria-hidden className="h-4 w-4 shrink-0" />}
      {children}
      {IconEnd && <IconEnd aria-hidden className="h-4 w-4 shrink-0" />}
    </>
  );
}

/** Nút dạng liên kết (điều hướng). */
export function ButtonLink({ href, variant = "primary", className = "", ...rest }: Common & { href: string }) {
  return (
    <Link href={href} className={`${VARIANT[variant]} ${CONTROL_H.md} ${className}`}>
      <Inner {...rest} />
    </Link>
  );
}

/** Nút hành động. */
export function Button({
  variant = "ghost",
  className = "",
  type = "button",
  icon,
  iconEnd,
  children,
  ...props
}: Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button type={type} className={`${VARIANT[variant]} ${CONTROL_H.md} ${className}`} {...props}>
      <Inner icon={icon} iconEnd={iconEnd}>
        {children}
      </Inner>
    </button>
  );
}
