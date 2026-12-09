import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconBuilder } from "@/components/ui/icons";
import { augmentExtras, augmentSlugs } from "@/lib/augment-extra";
import { encodeBoard } from "@/lib/builder";
import { getSet, getSetIndex } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";
import { costColor, thumb } from "@/lib/ui";

type Props = { params: Promise<{ setId: string; slug: string }> };

export const dynamicParams = true;

export function generateStaticParams() {
  const set = getSet(CURRENT_SET_ID);
  if (!set?.augments) return [];
  return [...augmentSlugs(set.augments).values()].map((slug) => ({ setId: CURRENT_SET_ID, slug }));
}

function find(setId: string, slug: string) {
  const set = getSet(setId);
  if (!set?.augments) return null;
  const slugs = augmentSlugs(set.augments);
  const aug = set.augments.find((a) => slugs.get(a.id) === slug);
  return aug ? { set, aug, slugs } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { setId, slug } = await params;
  const hit = find(setId, slug);
  if (!hit) return {};
  return {
    title: `${hit.aug.name} – Lõi Nâng Cấp ${hit.set.name} – TFTLore`,
    description: hit.aug.description.slice(0, 160),
  };
}

const RARITY_LABEL = { 1: "Bạc", 2: "Vàng", 3: "Kim Cương" } as const;

const TONE: Record<number, { card: string; ribbon: string; hex: string; title: string }> = {
  0: {
    card: "border-white/10 from-white/[0.04]",
    ribbon: "bg-white/20 text-white",
    hex: "bg-white/25",
    title: "text-white",
  },
  1: {
    card: "border-slate-300/30 from-slate-300/[0.1]",
    ribbon: "bg-slate-300 text-slate-900",
    hex: "bg-gradient-to-b from-slate-200 to-slate-500",
    title: "text-slate-100",
  },
  2: {
    card: "border-amber-300/40 from-amber-300/[0.12]",
    ribbon: "bg-amber-300 text-amber-950",
    hex: "bg-gradient-to-b from-amber-200 to-amber-600",
    title: "text-amber-200",
  },
  3: {
    card: "border-fuchsia-300/40 from-fuchsia-400/[0.12]",
    ribbon: "bg-gradient-to-r from-sky-300 via-fuchsia-300 to-amber-200 text-slate-950",
    hex: "bg-gradient-to-b from-fuchsia-300 via-sky-300 to-amber-200",
    title: "text-fuchsia-200",
  },
};

const COMP_TIER: Record<string, string> = {
  S: "border-amber-300/70 text-amber-200",
  A: "border-fuchsia-300/60 text-fuchsia-200",
  B: "border-sky-300/60 text-sky-200",
  C: "border-white/30 text-white/70",
  D: "border-white/15 text-white/50",
};

const STAGE_HINT: Record<string, string> = {
  "2-1": "Lõi đầu trận",
  "3-2": "Lõi giữa trận",
  "4-2": "Lõi cuối trận",
};

export default async function AugmentPage({ params }: Props) {
  const { setId, slug } = await params;
  const hit = find(setId, slug);
  if (!hit) notFound();
  const { set, aug, slugs } = hit;
  const setName = getSetIndex().find((s) => s.id === setId)?.name ?? set.name;
  const extra = augmentExtras(setId, set).get(aug.id);
  const tone = TONE[aug.rarity ?? 0];
  const trait = aug.trait ? set.traits.find((t) => t.id === aug.trait) : undefined;

  // Lõi liên quan: cùng Tộc/Hệ, hoặc cùng tên gốc (bản +, II…)
  const root = aug.name.replace(/\s*(\+|I{1,3}\+?|IV)+$/u, "").trim();
  const related = set.augments!.filter(
    (a) => a.id !== aug.id && ((aug.trait && a.trait === aug.trait) || a.name.startsWith(root)),
  );

  return (
    <div className="mx-auto max-w-page px-page pt-6 pb-24">
      <nav aria-label="Đường dẫn" className="text-xs text-white/55">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={`/sets/${setId}`} className="hover:text-white">
              Mùa {setId}: {setName}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/sets/${setId}#augments`} className="hover:text-white">
              Lõi Nâng Cấp
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-white/85" aria-current="page">
            {aug.name}
          </li>
        </ol>
      </nav>

      <section
        className={`relative rounded-2xl mt-4 overflow-hidden border bg-gradient-to-br to-slate-950 p-5 sm:p-8 ${tone.card}`}
      >
        {aug.rarity && (
          <span
            className={`absolute top-0 right-6 rounded-b-lg px-3 py-1 text-xs font-bold tracking-wider uppercase ${tone.ribbon}`}
          >
            Lõi {RARITY_LABEL[aug.rarity]}
          </span>
        )}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className={`hex flex h-24 w-24 shrink-0 p-[2px] ${tone.hex}`}>
            <span className="hex flex h-full w-full items-center justify-center bg-black">
              <Image src={aug.icon} alt="" width={64} height={64} className="h-16 w-16" priority />
            </span>
          </span>
          <div className="min-w-0">
            <p className="eyebrow">Lõi Nâng Cấp Mùa {setId}</p>
            <h1 className={`mt-1 text-3xl font-extrabold tracking-wide uppercase sm:text-4xl ${tone.title}`}>
              {aug.name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {trait && (
                <Link
                  href={`/sets/${setId}#traits`}
                  className="inline-flex items-center gap-1 rounded-sm bg-white/[0.07] px-2.5 py-1 ring-1 ring-white/10 hover:ring-amber-300/60"
                >
                  {trait.icon && <Image src={trait.icon} alt="" width={14} height={14} className="h-3.5 w-3.5" />}
                  {trait.name}
                </Link>
              )}
              {aug.emblems ? (
                <span className="rounded-sm bg-white/[0.07] px-2.5 py-1 ring-1 ring-white/10">+{aug.emblems} Ấn</span>
              ) : null}
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-base leading-relaxed whitespace-pre-line text-white/85">{aug.description}</p>

        {extra && extra.stages.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-white/70">Vòng có thể xuất hiện</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {extra.stages.map((st) => (
                <li key={st} className="rounded-xl bg-white/[0.06] px-3 py-2 ring-1 ring-white/10">
                  <span className="block font-mono text-lg font-bold text-white">{st}</span>
                  <span className="block text-[11px] text-white/55">{STAGE_HINT[st] ?? "Vòng đặc biệt"}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Đội hình gợi ý</h2>
          {extra?.comps.length ? (
            <ul className="mt-3 space-y-2">
              {extra.comps.map((c, i) => {
                const code = encodeBoard(c.units.map((u, k) => ({ champion: u.id, pos: 21 + k, stars: 1, items: [] })));
                return (
                  <li key={i} className="rounded-xl bg-white/[0.04] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${COMP_TIER[c.tier] ?? COMP_TIER.C}`}
                        title={`Hạng ${c.tier}`}
                      >
                        {c.tier}
                      </span>
                      <h3 className="min-w-0 flex-1 font-semibold">{c.name}</h3>
                      <Link
                        href={`/builder?set=${setId}&code=${code}&aug=${encodeURIComponent(aug.id)}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-sm border border-white/15 px-3 text-xs font-semibold text-amber-200 hover:border-amber-300"
                      >
                        <IconBuilder aria-hidden className="h-3.5 w-3.5" /> Mở trong Xếp đội hình
                      </Link>
                    </div>
                    <ul className="mt-3 grid grid-cols-6 gap-2 sm:max-w-md">
                      {c.units.map((u) => (
                        <li key={u.id}>
                          <Link href={u.href} title={u.name} className="group block">
                            <Image
                              src={thumb(u.icon)}
                              alt={u.name}
                              width={56}
                              height={56}
                              className={`aspect-square w-full rounded-lg border-2 object-cover transition group-hover:brightness-110 ${costColor(u.cost).border}`}
                            />
                            <span className="mt-0.5 block truncate text-center text-[11px] text-white/65">
                              {u.name}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-white/55">Chưa có đội hình gợi ý cho Lõi này.</p>
          )}
        </section>

        <aside>
          {related.length > 0 && (
            <section className="surface p-5">
              <h2 className="text-lg font-semibold">Lõi liên quan</h2>
              <ul className="mt-3 space-y-1">
                {related.slice(0, 10).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/sets/${setId}/loi/${slugs.get(a.id)}`}
                      className="flex items-center gap-2.5 rounded-lg p-1.5 text-sm hover:bg-white/[0.06]"
                    >
                      <span className={`hex flex h-9 w-9 shrink-0 p-[2px] ${TONE[a.rarity ?? 0].hex}`}>
                        <span className="hex flex h-full w-full items-center justify-center bg-black">
                          <Image src={a.icon} alt="" width={24} height={24} className="h-6 w-6" />
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate font-medium ${TONE[a.rarity ?? 0].title}`}>{a.name}</span>
                        {a.rarity && (
                          <span className="block text-[11px] text-white/50">Lõi {RARITY_LABEL[a.rarity]}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
