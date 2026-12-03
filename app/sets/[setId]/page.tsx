import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Chip } from "@/components/ui";
import { IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight, IconBuilder, IconComps } from "@/components/ui/icons";
import AugmentBrowser, { type AugmentView } from "@/components/wiki/AugmentBrowser";
import ChampionBrowser from "@/components/wiki/ChampionBrowser";
import ItemCombiner from "@/components/wiki/ItemCombiner";
import TraitList from "@/components/wiki/TraitList";
import type { ChampionView, EmblemCraftingView, ItemView, TraitView } from "@/components/wiki/view";
import { getSet, getSetIndex, setBanner } from "@/lib/data";
import { formatTrait } from "@/lib/format";
import { CURRENT_SET_ID } from "@/lib/site";
import { formatDate } from "@/lib/ui";

type Props = { params: Promise<{ setId: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getSetIndex().map((s) => ({ setId: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { setId } = await params;
  const set = getSet(setId);
  if (!set) return {};
  const title = `${set.name} – TFTLore`;
  return {
    title,
    description: `Tra cứu ${set.champions.length} tướng, ${set.traits.length} tộc/hệ và bảng ghép trang bị của ${set.name} Đấu Trường Chân Lý.`,
  };
}

export default async function SetPage({ params }: Props) {
  const { setId } = await params;
  const set = getSet(setId);
  if (!set) notFound();

  const index = getSetIndex();
  const banner = setBanner(set, setId);
  const pos = index.findIndex((s) => s.id === setId);
  const prev = index[pos - 1];
  const next = index[pos + 1];

  const champions: ChampionView[] = set.champions.map((c) => ({
    id: c.id,
    name: c.name,
    cost: c.cost,
    icon: c.icon,
    traits: c.traits,
    ...(c.unlock ? { unlock: c.unlock } : {}),
  }));

  const traits: TraitView[] = set.traits.map((t) => {
    const f = formatTrait(t);
    return {
      id: t.id,
      name: t.name,
      icon: t.icon,
      introHtml: f.introHtml,
      breakpoints: t.breakpoints.map((b, i) => ({ count: b.count, style: b.style, effectHtml: f.effectsHtml[i] ?? "" })),
      champions: set.champions.filter((c) => c.traits.includes(t.id)).map((c) => c.id),
      ...(t.countBy ? { countBy: t.countBy } : {}),
    };
  });

  const items: ItemView[] = set.items.map((i) => ({
    id: i.id,
    name: i.name.trim(),
    icon: i.icon,
    components: i.components,
    isUnique: i.isUnique,
  }));

  // Ghép Ấn: Xẻng Vàng + mảnh → Ấn Tộc, Chảo Vàng + mảnh → Ấn Hệ; Ấn không có công thức chỉ nhận từ Lõi/phần thưởng
  const itemById = new Map(items.map((i) => [i.id, i]));
  const spatula = items.find((i) => /Component_Spatula$/.test(i.id));
  const pan = items.find((i) => /Component_FryingPan$/.test(i.id));
  const emblems = items.filter((i) => /_Emblem$/i.test(i.id));
  const recipesFor = (tool: ItemView) =>
    emblems
      .filter((e) => e.components.length === 2 && e.components.includes(tool.id))
      .map((e) => ({ component: itemById.get(e.components.find((c) => c !== tool.id) ?? tool.id)!, emblem: e }))
      .filter((r) => r.component);
  const tools = [
    ...(spatula ? [{ tool: spatula, label: "Ấn Tộc", recipes: recipesFor(spatula) }] : []),
    ...(pan ? [{ tool: pan, label: "Ấn Hệ", recipes: recipesFor(pan) }] : []),
  ].filter((t) => t.recipes.length);
  const emblemCrafting: EmblemCraftingView | undefined = tools.length
    ? { tools, uncraftable: emblems.filter((e) => e.components.length === 0) }
    : undefined;

  const GROUP_ORDER = { trait: 0, emblem: 1, hero: 2, other: 3 } as const;
  const traitNames = new Map(set.traits.map((t) => [t.id, t.name]));
  const augments: AugmentView[] = (set.augments ?? [])
    .map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      icon: a.icon,
      group: a.group,
      ...(a.trait ? { traitName: traitNames.get(a.trait) ?? a.trait } : {}),
      ...(a.tier ? { tier: a.tier } : {}),
      ...(a.emblems ? { emblems: a.emblems } : {}),
      ...(a.rarity ? { rarity: a.rarity } : {}),
    }))
    .sort(
      (a, b) =>
        GROUP_ORDER[a.group] - GROUP_ORDER[b.group] ||
        (a.traitName ?? "").localeCompare(b.traitName ?? "", "vi") ||
        (a.rarity ?? 9) - (b.rarity ?? 9) ||
        a.name.localeCompare(b.name, "vi"),
    );

  const sections = [
    { id: "champions", label: "Tướng", count: champions.length },
    { id: "traits", label: "Tộc/Hệ", count: traits.length },
    { id: "items", label: "Trang bị", count: items.length },
    ...(augments.length ? [{ id: "augments", label: "Lõi Nâng Cấp", count: augments.length }] : []),
  ];

  return (
    <div className="mx-auto max-w-page px-page pb-24">
      <header className="relative -mx-4 mb-2 overflow-hidden px-4 pt-8 pb-8 sm:rounded-b-3xl">
        {banner && (
          <Image
            src={banner.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className={
              banner.official
                ? "object-cover object-center opacity-55"
                : "object-cover object-[center_20%] opacity-25 blur-[2px]"
            }
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-slate-950/80 to-slate-950" />
        <div className="relative">
          <Link href="/#timeline" className="-ml-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm text-white/60 hover:text-white">
            <ArrowLeft aria-hidden className="mr-1 h-4 w-4" /> Dòng thời gian
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Chip tone="gold">Mùa {setId}</Chip>
            {set.isMidSet && <Chip tone="accent">Giữa mùa</Chip>}
            {setId === CURRENT_SET_ID && <Chip tone="highlight">Mùa hiện hành</Chip>}
          </div>
          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{set.name}</h1>
          <ul className="mt-4 flex flex-wrap gap-2">
            <Chip as="li">Ra mắt {formatDate(set.releaseDate)}</Chip>
            <Chip as="li">
              Bàn cờ {set.boardSize.rows}×{set.boardSize.cols}
            </Chip>
            <Chip as="li">
              {set.preview
                ? "Dữ liệu Riot Data Dragon"
                : `Bản vá ${set.source.patch === "latest" ? "mới nhất" : set.source.patch}${
                    set.source.lang === "en_us" ? " (một phần tiếng Anh)" : ""
                  }`}
            </Chip>
          </ul>
          {set.mechanic && <p className="mt-4 max-w-3xl leading-relaxed text-white/80">{set.mechanic}</p>}
          {set.preview && (
            <p className="mt-4 max-w-3xl rounded-xl border border-amber-300/30 bg-amber-300/[0.07] px-4 py-2.5 text-sm text-amber-100">
              Dữ liệu đang cập nhật: đã có tướng, giá, Tộc/Hệ, mốc kích hoạt, trang bị và điều kiện mở khóa. Chỉ số, kỹ
              năng và mô tả Tộc/Hệ sẽ được bổ sung khi có dữ liệu đầy đủ.
            </p>
          )}
          <ButtonLink href={`/builder?set=${set.setId}`} icon={IconBuilder} className="mt-6">
            Xếp đội hình {set.name}
          </ButtonLink>
        </div>
      </header>

      <nav className="sticky top-[var(--nav-h)] z-10 -mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-white/[0.07] bg-slate-950/85 px-4 py-2 backdrop-blur-xl">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm hover:bg-white/10">
            {s.label} <span className="text-white/55">{s.count}</span>
          </a>
        ))}
      </nav>

      <section id="champions" className="scroll-mt-32">
        <h2 className="mb-5 text-2xl font-bold sm:text-3xl">Tướng</h2>
        <ChampionBrowser setId={setId} champions={champions} traits={traits} />
      </section>

      {/* content-visibility: bỏ qua render phần ngoài màn hình cho tới khi cuộn tới */}
      <section id="traits" className="mt-16 scroll-mt-32 [content-visibility:auto] [contain-intrinsic-size:auto_1500px]">
        <h2 className="mb-5 text-2xl font-bold sm:text-3xl">Tộc/Hệ</h2>
        <TraitList traits={traits} champions={champions} />
      </section>

      <section id="items" className="mt-16 scroll-mt-32 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <h2 className="mb-5 text-2xl font-bold sm:text-3xl">Bảng ghép trang bị</h2>
        <ItemCombiner setId={setId} items={items} emblemCrafting={emblemCrafting} />
      </section>

      {augments.length > 0 && (
        <section id="augments" className="mt-16 scroll-mt-32">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold sm:text-3xl">Lõi Nâng Cấp</h2>
            {setId === CURRENT_SET_ID && (
              <ButtonLink href="/comps" variant="ghost" icon={IconComps}>
                Đội hình đề xuất theo Lõi
              </ButtonLink>
            )}
          </div>
          <AugmentBrowser augments={augments} />
        </section>
      )}

      <nav className="mt-20 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/sets/${prev.id}`} className="surface surface-hover p-4">
            <span className="inline-flex items-center gap-1 text-xs text-white/50"><ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Mùa trước</span>
            <span className="mt-0.5 block font-display font-semibold">{prev.name}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/sets/${next.id}`} className="surface surface-hover p-4 text-right">
            <span className="inline-flex items-center gap-1 text-xs text-white/50">Mùa sau <ArrowRight aria-hidden className="h-3.5 w-3.5" /></span>
            <span className="mt-0.5 block font-display font-semibold">{next.name}</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
