import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ChampionBrowser from "@/components/wiki/ChampionBrowser";
import ItemCombiner from "@/components/wiki/ItemCombiner";
import TraitList from "@/components/wiki/TraitList";
import type { ChampionView, ItemView, TraitView } from "@/components/wiki/view";
import { coverChampionIcon, getSet, getSetIndex } from "@/lib/data";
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
  const title = `${set.name}${set.nameEn ? ` (${set.nameEn})` : ""} – TFTLore`;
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
  const cover = coverChampionIcon(set);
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

  const sections = [
    { id: "champions", label: "Tướng", count: champions.length },
    { id: "traits", label: "Tộc/Hệ", count: traits.length },
    { id: "items", label: "Trang bị", count: items.length },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <header className="relative -mx-4 mb-2 overflow-hidden px-4 pt-8 pb-8 sm:rounded-b-3xl">
        {cover && (
          <Image
            src={cover}
            alt=""
            fill
            priority
            sizes="1152px"
            className="object-cover object-[center_20%] opacity-25 blur-[2px]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-slate-950/80 to-slate-950" />
        <div className="relative">
          <Link href="/#timeline" className="-ml-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm text-white/60 hover:text-white">
            ← Dòng thời gian
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="chip font-display font-semibold text-amber-200">Mùa {setId}</span>
            {set.isMidSet && <span className="chip border-fuchsia-400/30 text-fuchsia-200">Giữa mùa</span>}
            {setId === CURRENT_SET_ID && (
              <span className="chip border-transparent bg-gradient-to-r from-fuchsia-500 to-amber-400 font-semibold text-slate-950">
                Mùa hiện hành
              </span>
            )}
          </div>
          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{set.name}</h1>
          {set.nameEn && <p className="mt-1 text-lg text-white/60">{set.nameEn}</p>}
          <ul className="mt-4 flex flex-wrap gap-2">
            <li className="chip">Ra mắt {formatDate(set.releaseDate)}</li>
            <li className="chip">
              Bàn cờ {set.boardSize.rows}×{set.boardSize.cols}
            </li>
            <li className="chip">
              {set.preview
                ? "Riot Data Dragon"
                : `Bản vá ${set.source.patch === "latest" ? "mới nhất" : set.source.patch}${
                    set.source.lang === "en_us" ? " (một phần tiếng Anh)" : ""
                  }`}
            </li>
          </ul>
          {set.mechanic && <p className="mt-4 max-w-3xl leading-relaxed text-white/80">{set.mechanic}</p>}
          {set.preview && (
            <p className="mt-4 max-w-3xl rounded-xl border border-amber-300/30 bg-amber-300/[0.07] px-4 py-2.5 text-sm text-amber-100">
              Dữ liệu đang cập nhật: đã có tướng, giá, Tộc/Hệ, mốc kích hoạt, trang bị và điều kiện mở khóa. Chỉ số, kỹ
              năng và mô tả Tộc/Hệ sẽ được bổ sung khi có dữ liệu đầy đủ.
            </p>
          )}
          <Link href={`/builder?set=${set.setId}`} className="btn-primary mt-6">
            Xếp đội hình {set.name} →
          </Link>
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
        <ItemCombiner setId={setId} items={items} />
      </section>

      <nav className="mt-20 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/sets/${prev.id}`} className="surface surface-hover p-4">
            <span className="text-xs text-white/50">← Mùa trước</span>
            <span className="mt-0.5 block font-display font-semibold">{prev.name}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/sets/${next.id}`} className="surface surface-hover p-4 text-right">
            <span className="text-xs text-white/50">Mùa sau →</span>
            <span className="mt-0.5 block font-display font-semibold">{next.name}</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
