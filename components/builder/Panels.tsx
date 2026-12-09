"use client";

import Image from "next/image";
import type { ActiveTrait } from "@/lib/builder";
import { Hover } from "../hover/HoverCards";
import { TRAIT_STYLE } from "@/lib/ui";

export function SynergyPanel({ traits }: { traits: ActiveTrait[] }) {
  if (!traits.length) {
    return <p className="text-sm text-white/55">Chưa có Tộc/Hệ nào. Hãy thêm tướng lên bàn cờ.</p>;
  }
  return (
    <ul className="space-y-1.5">
      {traits.map((t) => (
        <li key={t.trait.id}>
          <Hover
            kind="trait"
            id={t.trait.id}
            count={t.count}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${t.style ? "bg-white/5" : "opacity-50"}`}
          >
            <span
              className={`hex flex h-8 w-8 shrink-0 items-center justify-center ${
                t.style ? TRAIT_STYLE[t.style].className : "bg-slate-700"
              }`}
            >
              {t.trait.icon && (
                <Image
                  src={t.trait.icon}
                  alt=""
                  width={18}
                  height={18}
                  className={t.style && t.style !== "bronze" && t.style !== "unique" ? "invert" : ""}
                />
              )}
            </span>
            <span className="w-6 text-center font-mono font-bold">{t.count}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {t.trait.name}
                {t.trait.countBy === "stars" && (
                  <span className="ml-1 text-xs text-amber-200" title="Tính theo tổng cấp sao của các tướng khác nhau">
                    ★ cấp sao
                  </span>
                )}
              </p>
              <p className="flex flex-wrap gap-x-1 text-xs text-white/55">
                {t.trait.breakpoints.map((b, i) => (
                  <span key={i} className={i === t.level ? "font-bold text-white" : ""}>
                    {i > 0 && <span className="text-white/20">›</span>} {b.count}
                  </span>
                ))}
              </p>
            </div>
          </Hover>
        </li>
      ))}
    </ul>
  );
}
