import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import ChampionAvatar from "../ui/ChampionAvatar";
import { ButtonLink } from "../ui/Button";
import type { CompBase } from "@/lib/comps";
import type { Augment, Champion, Item, Trait } from "@/lib/types";
import { TRAIT_STYLE } from "@/lib/ui";

export interface CompLookup {
  champions: Map<string, Champion>;
  traits: Map<string, Trait>;
  items: Map<string, Item>;
  augments: Map<string, Augment>;
}

/** Thẻ một đội hình đề xuất: tướng (kèm Ấn), Tộc/Hệ kích hoạt, Lõi liên quan, nút mở trong Xếp đội hình. */
export default function CompCard({
  comp,
  title,
  subtitle,
  badges,
  href,
  lookup,
  highlightTrait,
}: {
  comp: CompBase;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  href: string;
  lookup: CompLookup;
  highlightTrait?: string;
}) {
  return (
    <article className="surface flex min-w-0 flex-col p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-tight">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-white/60">{subtitle}</p>}
        </div>
        {badges && <div className="flex flex-wrap gap-1.5">{badges}</div>}
      </header>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tướng">
        {comp.units.map((id) => {
          const c = lookup.champions.get(id);
          if (!c) return null;
          const emblems = comp.emblems.filter((e) => e.holder === id);
          return (
            <li key={id} className="flex w-14 flex-col items-center gap-1 sm:w-16">
              <ChampionAvatar name={c.name} icon={c.icon} cost={c.cost} size={56} className="h-14 w-14 sm:h-16 sm:w-16">
                {emblems.length > 0 && (
                  <span className="absolute right-0 bottom-0 flex gap-px rounded-tl-md bg-slate-950/85 p-0.5">
                    {emblems.map((e) => {
                      const item = e.item ? lookup.items.get(e.item) : undefined;
                      return item ? (
                        <Image key={e.trait} src={item.icon} alt={item.name} title={item.name} width={18} height={18} className="h-[18px] w-[18px] rounded-sm" />
                      ) : null;
                    })}
                  </span>
                )}
              </ChampionAvatar>
              <span className="w-full truncate text-center text-[11px] leading-tight text-white/75 sm:text-xs">{c.name}</span>
            </li>
          );
        })}
      </ul>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tộc/Hệ kích hoạt">
        {comp.traits.map((t) => {
          const trait = lookup.traits.get(t.trait);
          if (!trait) return null;
          const style = trait.breakpoints[t.tier - 1]?.style ?? "bronze";
          return (
            <li
              key={t.trait}
              className={`inline-flex items-center gap-1 rounded-full py-0.5 pr-2.5 pl-0.5 text-xs font-semibold ${TRAIT_STYLE[style].className} ${
                t.trait === highlightTrait ? "ring-2 ring-amber-200 ring-offset-1 ring-offset-slate-950" : ""
              }`}
            >
              <Image src={trait.icon} alt="" width={20} height={20} className="h-5 w-5 rounded-full bg-slate-950/60 p-0.5" />
              {t.count} {trait.name}
            </li>
          );
        })}
      </ul>

      {comp.augments.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium text-white/55">Lõi Nâng Cấp phù hợp</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {comp.augments.map((id) => {
              const a = lookup.augments.get(id);
              if (!a) return null;
              return (
                <li key={id} className="chip py-0.5 pl-1" title={a.description}>
                  <Image src={a.icon} alt="" width={20} height={20} className="h-5 w-5 rounded" />
                  {a.name}
                  {a.emblems ? (
                    <span className="inline-flex items-center gap-0.5 text-amber-200">
                      <Sparkles aria-hidden className="h-3 w-3" />
                      {a.emblems}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-5">
        <ButtonLink href={href} variant="ghost" iconEnd={ArrowRight} className="w-full justify-center sm:w-auto">
          Mở trong Xếp đội hình
        </ButtonLink>
      </div>
    </article>
  );
}
