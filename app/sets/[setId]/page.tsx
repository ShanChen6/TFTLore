import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Chip } from "@/components/ui";
import {
  IconArrowLeft as ArrowLeft,
  IconArrowRight as ArrowRight,
  IconBuilder,
  IconInfo,
} from "@/components/ui/icons";
import AugmentBrowser, {
  type AugmentView,
} from "@/components/wiki/AugmentBrowser";
import ChampionBrowser from "@/components/wiki/ChampionBrowser";
import ItemCombiner from "@/components/wiki/ItemCombiner";
import SetTabs from "@/components/wiki/SetTabs";
import CompExplorer from "@/components/comps/CompExplorer";
import { buildCompViews, getComps } from "@/lib/comps";
import { getChampInfo } from "@/lib/champ-info";
import TraitList from "@/components/wiki/TraitList";
import RewardTables from "@/components/wiki/RewardTables";
import { getRewards } from "@/lib/rewards";
import type { ChampionView, ItemView, TraitView } from "@/components/wiki/view";
import { getSet, getSetIndex, setBanner } from "@/lib/data";
import type { SetData } from "@/lib/types";
import { abilityHtml, formatTrait } from "@/lib/format";
import { championSlugs, getItemPicks } from "@/lib/champion-builds";
import { augmentExtras, augmentSlugs } from "@/lib/augment-extra";
import { CURRENT_SET_ID } from "@/lib/site";
import { championLine } from "@/lib/board-lines.mjs";
import { formatDate, thumb } from "@/lib/ui";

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

  const slugs = championSlugs(set);
  const champions: ChampionView[] = set.champions.map((c) => {
    const html = abilityHtml(c);
    return {
      id: c.id,
      name: c.name,
      cost: c.cost,
      icon: c.icon,
      traits: c.traits,
      href: `/sets/${setId}/tuong/${slugs.get(c.id)}`,
      ...(c.splash ? { splash: c.splash } : {}),
      ...(c.role ? { role: c.role } : {}),
      line: championLine(c),
      ...(c.unlock ? { unlock: c.unlock } : {}),
      ...(c.ability.name || html
        ? { ability: { name: c.ability.name, html } }
        : {}),
      stats: c.stats,
    };
  });

  const traits: TraitView[] = set.traits.map((t) => {
    const f = formatTrait(t);
    return {
      id: t.id,
      name: t.name,
      icon: t.icon,
      introHtml: f.introHtml,
      breakpoints: t.breakpoints.map((b, i) => ({
        count: b.count,
        style: b.style,
        effectHtml: f.effectsHtml[i] ?? "",
      })),
      champions: set.champions
        .filter((c) => c.traits.includes(t.id))
        .map((c) => c.id),
      ...(t.countBy ? { countBy: t.countBy } : {}),
    };
  });

  const itemPicks = getItemPicks(setId, set);
  const champById = new Map(set.champions.map((c) => [c.id, c]));
  const pickView = (
    champId: string,
    extra: { avgPlace?: number | null; games?: number } = {},
  ) => {
    const c = champById.get(champId);
    return c
      ? [
          {
            name: c.name,
            icon: c.icon,
            cost: c.cost,
            href: `/sets/${setId}/tuong/${slugs.get(c.id)}`,
            ...extra,
          },
        ]
      : [];
  };
  const items: ItemView[] = set.items.map((i) => {
    const stat = itemPicks.get(i.id);
    const picks = stat?.length
      ? stat.flatMap((p) =>
          pickView(p.champId, { avgPlace: p.avgPlace, games: p.games }),
        )
      : (i.recommended ?? []).flatMap((id) => pickView(id));
    return {
      id: i.id,
      name: i.name.trim(),
      icon: i.icon,
      components: i.components,
      isUnique: i.isUnique,
      ...(i.stats ? { stats: i.stats } : {}),
      ...(picks.length ? { picks } : {}),
    };
  });

  const GROUP_ORDER = { trait: 0, emblem: 1, hero: 2, other: 3 } as const;
  const traitNames = new Map(set.traits.map((t) => [t.id, t.name]));
  const augExtra = augmentExtras(setId, set);
  const augSlugs = augmentSlugs(set.augments ?? []);
  const augments: AugmentView[] = (set.augments ?? [])
    .map((a) => ({
      id: a.id,
      href: `/sets/${setId}/loi/${augSlugs.get(a.id)}`,
      ...(augExtra.get(a.id)?.stages.length
        ? { stages: augExtra.get(a.id)!.stages }
        : {}),
      ...(augExtra.get(a.id)?.comps.length
        ? { comps: augExtra.get(a.id)!.comps.length }
        : {}),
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
    ...(augments.length
      ? [{ id: "augments", label: "Lõi Nâng Cấp", count: augments.length }]
      : []),
  ];

  // Tab Phần thưởng: bảng thưởng các cơ chế của mùa (data/preview/coachingtft-rewards-<id>.json)
  const rewards = getRewards(setId);
  if (rewards)
    sections.push({
      id: "rewards",
      label: "Phần thưởng",
      count: rewards.length,
    });

  // Tab Đội hình đề xuất (chỉ mùa có dữ liệu data/comps/set-<id>.json)
  const compsData = getComps(setId);
  const compViews = compsData ? buildCompViews(set, compsData) : null;
  if (compViews) {
    const n =
      compViews.traitViews.length +
      compViews.ladderViews.length +
      compViews.smeechViews.length +
      compViews.smeechTraitViews.length +
      compViews.unlockViews.length +
      compViews.collabGroups.length;
    sections.push({ id: "comps", label: "Đội hình", count: n });
  }
  // Ấn có đội hình → icon Ấn (nút chọn Ấn ban đầu; đội hình đầy đủ tải riêng khi mở tab)
  const emblemIcons = (
    views: { traitId: string | null; emblems: { icon: string }[] }[],
  ) => {
    const out: Record<string, string> = {};
    for (const v of views)
      if (v.traitId && !(v.traitId in out))
        out[v.traitId] = v.emblems[0]?.icon ?? "";
    return out;
  };
  const usedTraits = new Set(
    compViews
      ? [
          ...compViews.traitViews,
          ...compViews.smeechTraitViews,
          ...compViews.ladderViews,
        ].map((v) => v.traitId)
      : [],
  );
  const traitFilters = set.traits
    .filter((t) => usedTraits.has(t.id))
    .map((t) => ({ id: t.id, name: t.name, icon: t.icon }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  // Tướng mở khóa có đội hình: Smeech trước, rồi các tướng khác theo thứ tự trong dữ liệu
  const unlockTargets = [
    ...new Set([
      ...(compsData?.assumptions.smeech ? [compsData.assumptions.smeech] : []),
      ...(compsData?.unlockComps ?? []).map((c) => c.target),
    ]),
  ]
    .map((id) => set.champions.find((c) => c.id === id))
    .filter((c) => !!c)
    .map((c) => ({
      id: c.id,
      name: c.name,
      icon: thumb(c.icon),
      condition: c.unlock?.condition ?? "",
    }));
  // Dữ liệu tối thiểu để trình duyệt tự tính đội hình cho tổ hợp nhiều Ấn (lib/comp-engine.mjs trong Web Worker)
  const planner = compsData
    ? (() => {
        const collabAugs = new Set(
          (compsData.collabComps ?? []).flatMap((c) => c.augments),
        );
        const emblemItems = set.items.filter((i) => /_Emblem$/i.test(i.id));
        const itemIds = new Set([
          ...emblemItems.map((i) => i.id),
          ...emblemItems.flatMap((i) => i.components),
          "DA_Component_Spatula",
          "DA_Component_FryingPan",
        ]);
        const lite: SetData = {
          ...set,
          champions: set.champions.map(
            (c) =>
              ({
                id: c.id,
                name: c.name,
                cost: c.cost,
                traits: c.traits,
                icon: c.icon,
                line: championLine(c),
                // loại đồ của tướng (lộ trình Collab theo đồ phép, vật lý, đấu sĩ)
                ...(c.role ? { role: c.role } : {}),
                ...(c.unlock ? { unlock: c.unlock } : {}),
              }) as SetData["champions"][number],
          ),
          traits: set.traits.map((t) => ({ ...t, description: "" })),
          items: set.items
            .filter((i) => itemIds.has(i.id))
            .map((i) => ({ ...i, description: "", variables: {} })),
          // Lõi Ấn, Thứ Hạng Tộc Hệ và các Lõi gợi ý cho lộ trình Collab
          augments: (set.augments ?? []).filter(
            (a) =>
              a.group === "emblem" ||
              /TraitLadder$/.test(a.id) ||
              collabAugs.has(a.id),
          ),
        };
        return {
          set: JSON.parse(JSON.stringify(lite)) as SetData,
          assumptions: compsData.assumptions,
        };
      })()
    : null;
  const smeech = compsData?.assumptions.smeech
    ? set.champions.find((c) => c.id === compsData.assumptions.smeech)
    : undefined;

  return (
    <div className="mx-auto max-w-page px-page pb-24">
      <header className="relative -mx-4 overflow-hidden px-4 pt-4 pb-6 sm:rounded-b-3xl">
        {banner && (
          <Image
            src={banner.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className={
              banner.official
                ? "object-cover object-center opacity-45"
                : "object-cover object-[center_20%] opacity-25 blur-[2px]"
            }
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-slate-950/80 to-slate-950" />
        <div className="relative">
          <Link
            href="/#timeline"
            className="-ml-2 inline-flex min-h-11 items-center rounded-sm px-2 text-sm text-white/60 hover:text-white"
          >
            <ArrowLeft aria-hidden className="mr-1 h-4 w-4" /> Dòng thời gian
          </Link>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone="gold">Mùa {setId}</Chip>
                {set.isMidSet && <Chip tone="accent">Giữa mùa</Chip>}
                {setId === CURRENT_SET_ID && (
                  <Chip tone="highlight">Mùa hiện hành</Chip>
                )}
              </div>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                {set.name}
              </h1>
              <ul className="mt-3 flex flex-wrap gap-2">
                <Chip as="li">Ra mắt {formatDate(set.releaseDate)}</Chip>
                <Chip as="li">
                  Bàn cờ {set.boardSize.rows}×{set.boardSize.cols}
                </Chip>
                <Chip as="li">
                  {set.preview
                    ? "Dữ liệu Riot Data Dragon"
                    : `Bản vá ${set.source.patch === "latest" ? "mới nhất" : set.source.patch}${
                        set.source.lang === "en_us"
                          ? " (một phần tiếng Anh)"
                          : ""
                      }`}
                </Chip>
              </ul>
              {set.mechanic && (
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75 sm:text-base">
                  {set.mechanic}
                </p>
              )}
              {set.preview && !set.traits.some((t) => t.description) && (
                <p className="mt-2 max-w-3xl text-xs leading-relaxed text-amber-100/75">
                  Mô tả Tộc/Hệ đang được cập nhật và sẽ bổ sung khi có dữ liệu
                  đầy đủ.
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <ButtonLink href={`/builder?set=${set.setId}`} icon={IconBuilder}>
                Xếp đội hình
              </ButtonLink>
            </div>
          </div>
        </div>
      </header>

      <SetTabs
        tabs={sections}
        panels={{
          champions: (
            <>
              <h2 className="sr-only">Tướng</h2>
              <ChampionBrowser champions={champions} traits={traits} />
            </>
          ),
          traits: (
            <>
              <h2 className="sr-only">Tộc/Hệ</h2>
              <TraitList traits={traits} champions={champions} />
            </>
          ),
          items: (
            <>
              <h2 className="sr-only">Bảng ghép trang bị</h2>
              <ItemCombiner setId={setId} items={items} />
            </>
          ),
          augments: (
            <>
              <h2 className="sr-only">Lõi Nâng Cấp</h2>
              <AugmentBrowser augments={augments} />
            </>
          ),
          ...(rewards
            ? {
                rewards: (
                  <>
                    <h2 className="sr-only">Bảng phần thưởng cơ chế</h2>
                    <RewardTables sections={rewards} />
                  </>
                ),
              }
            : {}),
          ...(compViews && compsData
            ? {
                comps: (
                  <>
                    <h2 className="sr-only">Đội hình đề xuất</h2>
                    <aside className="mb-6 flex gap-3 rounded-2xl border border-sky-300/20 bg-sky-300/[0.06] p-4 text-sm leading-relaxed text-sky-50/90">
                      <IconInfo
                        aria-hidden
                        className="mt-0.5 h-5 w-5 shrink-0 text-sky-300"
                      />
                      <p>
                        Đội hình được tính tự động từ Tộc/Hệ và mốc kích hoạt:
                        ưu tiên mốc cao nhất của Tộc/Hệ chính, sau đó kích hoạt
                        thêm nhiều Tộc/Hệ phụ. Tướng mà Lõi tặng được đưa sẵn
                        vào đội hình, Tộc/Hệ tính theo cấp sao giả định mọi
                        tướng đạt {compsData.assumptions.stars} sao. Đây là gợi
                        ý về Tộc/Hệ, chưa phản ánh sức mạnh theo meta.
                      </p>
                    </aside>
                    <CompExplorer
                      traitViews={compViews.traitViews}
                      smeechViews={compViews.smeechViews}
                      lazy={{
                        base: `/api/sets/${setId}/comps`,
                        counts: {
                          ladder: compViews.ladderViews.length,
                          smeechTrait: compViews.smeechTraitViews.length,
                          collab: compsData.collabComps?.length ?? 0,
                        },
                        emblems: {
                          ladder: emblemIcons(compViews.ladderViews),
                          smeech: emblemIcons(compViews.smeechTraitViews),
                        },
                        collabDmg: (compsData.collabComps ?? []).some(
                          (c) => c.dmg,
                        ),
                      }}
                      unlockViews={compViews.unlockViews}
                      unlockTargets={unlockTargets}
                      collabGroups={compViews.collabGroups}
                      traitFilters={traitFilters}
                      smeechIcon={smeech?.icon ?? null}
                      planner={planner}
                      champInfo={getChampInfo(set)}
                    />
                  </>
                ),
              }
            : {}),
        }}
      />

      <nav className="mt-16 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/sets/${prev.id}`} className="surface surface-hover p-4">
            <span className="inline-flex items-center gap-1 text-xs text-white/50">
              <ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Mùa trước
            </span>
            <span className="mt-0.5 block font-display font-semibold">
              Mùa {prev.id}: {prev.name}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/sets/${next.id}`}
            className="surface surface-hover p-4 text-right"
          >
            <span className="inline-flex items-center gap-1 text-xs text-white/50">
              Mùa sau <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </span>
            <span className="mt-0.5 block font-display font-semibold">
              Mùa {next.id}: {next.name}
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
