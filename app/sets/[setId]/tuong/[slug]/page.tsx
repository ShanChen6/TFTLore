import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconGold, IconLock, IconMana } from "@/components/ui/icons";
import HtmlText from "@/components/wiki/HtmlText";
import ChampionStatsGrid, { hasStats } from "@/components/wiki/ChampionStatsGrid";
import { championSlugs, getChampionBuilds, type BuildRow } from "@/lib/champion-builds";
import { getSet, getSetIndex } from "@/lib/data";
import { abilityHtml } from "@/lib/format";
import { CURRENT_SET_ID } from "@/lib/site";
import { costColor, costLabel, thumb } from "@/lib/ui";

type Props = { params: Promise<{ setId: string; slug: string }> };

// Dựng sẵn tướng của mùa hiện hành; các mùa cũ dựng khi có người mở lần đầu.
export const dynamicParams = true;

export function generateStaticParams() {
  const set = getSet(CURRENT_SET_ID);
  if (!set) return [];
  return [...championSlugs(set).values()].map((slug) => ({ setId: CURRENT_SET_ID, slug }));
}

function find(setId: string, slug: string) {
  const set = getSet(setId);
  if (!set) return null;
  const slugs = championSlugs(set);
  const champ = set.champions.find((c) => slugs.get(c.id) === slug);
  return champ ? { set, champ, slugs } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { setId, slug } = await params;
  const hit = find(setId, slug);
  if (!hit) return {};
  return {
    title: `${hit.champ.name} ${hit.set.name} – TFTLore`,
    description: `Kỹ năng, chỉ số và trang bị đề xuất cho ${hit.champ.name} trong ${hit.set.name} Đấu Trường Chân Lý.`,
  };
}

const roleColor = (role: string) =>
  /Phép/.test(role) ? "text-sky-300" : /Vật Lý/.test(role) ? "text-orange-300" : "text-fuchsia-300";

const TIER_STYLE: Record<string, string> = {
  S: "border-amber-300/70 text-amber-200",
  A: "border-fuchsia-300/60 text-fuchsia-200",
  B: "border-sky-300/60 text-sky-200",
  C: "border-white/30 text-white/70",
  D: "border-white/15 text-white/50",
};

export default async function ChampionPage({ params }: Props) {
  const { setId, slug } = await params;
  const hit = find(setId, slug);
  if (!hit) notFound();
  const { set, champ, slugs } = hit;
  const setName = getSetIndex().find((s) => s.id === setId)?.name ?? set.name;
  const traitById = new Map(set.traits.map((t) => [t.id, t]));
  const html = abilityHtml(champ);
  const builds = getChampionBuilds(setId, set, champ.id);
  const s = champ.stats;
  const mana = s.mana.max != null ? `${s.mana.initial ?? 0}/${s.mana.max}` : null;
  const related = set.champions
    .filter((c) => c.id !== champ.id && c.traits.some((t) => champ.traits.includes(t)))
    .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));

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
            <Link href={`/sets/${setId}#champions`} className="hover:text-white">
              Tướng
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-white/85" aria-current="page">
            {champ.name}
          </li>
        </ol>
      </nav>

      {/* Phần đầu: ảnh tướng, Tộc/Hệ, kỹ năng */}
      <section className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
        {champ.splash && (
          <div className="absolute inset-y-0 right-0 w-full md:w-3/5">
            <Image
              src={champ.splash}
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover object-center opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
          </div>
        )}
        <div className="relative p-5 sm:p-8 md:max-w-[62%]">
          <p className="eyebrow">TFT Mùa {setId}</p>
          <div className="mt-2 flex items-center gap-4">
            <Image
              src={champ.icon}
              alt=""
              width={72}
              height={72}
              className={`h-16 w-16 rounded-xl border-2 object-cover sm:h-[72px] sm:w-[72px] ${costColor(champ.cost).border}`}
            />
            <div>
              <h1 className="text-3xl font-extrabold sm:text-5xl">{champ.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className={`inline-flex items-center gap-1 font-bold ${costColor(champ.cost).text}`}>
                  <IconGold aria-hidden className="h-4 w-4" /> {costLabel(champ.cost)}
                </span>
                {champ.role && <span className={`font-semibold ${roleColor(champ.role)}`}>{champ.role}</span>}
              </p>
            </div>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {champ.traits.map((id) => {
              const t = traitById.get(id);
              return (
                <li key={id}>
                  <Link
                    href={`/sets/${setId}#traits`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/[0.07] px-3 text-sm ring-1 ring-white/10 hover:ring-amber-300/60"
                  >
                    {t?.icon && <Image src={t.icon} alt="" width={16} height={16} className="h-4 w-4" />}
                    {t?.name ?? id}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-6">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-lg font-semibold text-amber-200">{champ.ability.name || "Kỹ năng"}</span>
              {mana && (
                <span className="inline-flex items-center gap-1 font-mono text-sm text-sky-300">
                  <IconMana aria-hidden className="h-4 w-4" /> {mana} năng lượng
                </span>
              )}
            </p>
            {html ? (
              <p className="mt-2 leading-relaxed text-white/85">
                <HtmlText html={html} />
              </p>
            ) : (
              <p className="mt-2 text-white/55">Mô tả kỹ năng đang được cập nhật.</p>
            )}
            {html && <p className="mt-2 text-xs text-white/50">Giá trị dạng a/b/c tương ứng 1, 2 và 3 sao.</p>}
          </div>

          {champ.unlock && (
            <div className="mt-6 rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/10 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-fuchsia-200">
                <IconLock aria-hidden className="h-4 w-4" /> Điều kiện mở khóa
              </p>
              <p className="mt-1 text-sm text-white/85">{champ.unlock.condition}</p>
            </div>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {builds ? (
            <>
              <BuildSection title="Trang bị mạnh nhất" rows={builds.best} empty="Chưa đủ dữ liệu." />
              <RadiantSection picks={builds.radiantPicks} rows={builds.radiant} />
              <BuildSection
                title="Trang bị tạo tác"
                rows={builds.artifact}
                empty="Chưa có bộ trang bị Tạo Tác đủ dữ liệu."
              />
              <BuildSection
                title="Ấn Tộc/Hệ tối ưu"
                rows={builds.emblem}
                empty="Chưa có bộ trang bị có Ấn đủ dữ liệu."
              />
              <p className="text-xs text-white/50">
                Thống kê trang bị theo xếp hạng trung bình, tỷ lệ Top 1 và số trận, tổng hợp từ{" "}
                <a
                  href={builds.source}
                  className="underline hover:text-white"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  doihinhtft.vn
                </a>{" "}
                (Mùa {setId}, cập nhật 03/12/2026).
              </p>
            </>
          ) : (
            <section className="surface p-5">
              <h2 className="text-lg font-semibold">Trang bị đề xuất</h2>
              <p className="mt-2 text-sm text-white/55">Chưa có thống kê trang bị cho tướng này.</p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="surface p-5">
            <h2 className="text-lg font-semibold">Thông tin tướng</h2>
            <div className="mt-3">
              {hasStats(s) ? (
                <ChampionStatsGrid stats={s} compact />
              ) : (
                <p className="text-sm text-white/55">Chưa có số liệu.</p>
              )}
            </div>
            {s.hpByStar && <p className="mt-3 text-xs text-white/50">Máu và sát thương ghi theo 1/2/3 sao.</p>}
          </section>

          {related.length > 0 && (
            <section className="surface p-5">
              <h2 className="text-lg font-semibold">Tướng cùng Tộc/Hệ</h2>
              <ul className="mt-3 grid grid-cols-5 gap-2">
                {related.slice(0, 15).map((c) => (
                  <li key={c.id}>
                    <Link href={`/sets/${setId}/tuong/${slugs.get(c.id)}`} title={c.name} className="group block">
                      <Image
                        src={thumb(c.icon)}
                        alt={c.name}
                        width={56}
                        height={56}
                        className={`aspect-square w-full rounded-lg border-2 object-cover transition group-hover:brightness-110 ${costColor(c.cost).border}`}
                      />
                      <span className="mt-0.5 block truncate text-center text-[11px] text-white/65">{c.name}</span>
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

function ItemIcons({ items }: { items: BuildRow["items"] }) {
  return (
    <span className="flex shrink-0 gap-1">
      {items.map((i, k) => (
        <Image
          key={k}
          src={i.icon}
          alt={i.name}
          title={i.name}
          width={40}
          height={40}
          className={`h-9 w-9 rounded-lg border sm:h-10 sm:w-10 ${/radiant/i.test(i.id) ? "border-yellow-200/70" : "border-white/15"}`}
        />
      ))}
    </span>
  );
}

function BuildSection({ title, rows, empty }: { title: string; rows: BuildRow[]; empty: string }) {
  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length ? (
        <ul className="mt-3 space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/[0.04] p-2.5 sm:flex-nowrap">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${TIER_STYLE[r.tier] ?? TIER_STYLE.C}`}
                title={`Hạng ${r.tier}`}
              >
                {r.tier}
              </span>
              <ItemIcons items={r.items} />
              <span className="min-w-0 flex-1 truncate text-xs text-white/60 max-sm:basis-full max-sm:order-last">
                {r.items.map((i) => i.name).join(", ")}
              </span>
              <dl className="ml-auto grid shrink-0 grid-cols-3 gap-3 text-center">
                <Stat label="Hạng TB" value={r.avgPlace?.toFixed(2)} />
                <Stat label="Top 1" value={r.top1} />
                <Stat label="Trận" value={r.games} />
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-white/55">{empty}</p>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-12">
      <dd className="font-mono text-sm font-semibold text-white">{value ?? "?"}</dd>
      <dt className="text-[10px] text-white/50 uppercase">{label}</dt>
    </div>
  );
}

function RadiantSection({
  picks,
  rows,
}: {
  picks: { id: string; name: string; icon: string; from: string }[];
  rows: BuildRow[];
}) {
  if (!picks.length && !rows.length) return null;
  return (
    <>
      {rows.length > 0 && <BuildSection title="Bộ trang bị có đồ Ánh Sáng" rows={rows} empty="" />}
      {picks.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Trang bị Ánh Sáng nên chọn</h2>
          <p className="mt-1 text-xs text-white/55">
            Bản Ánh Sáng của các món xuất hiện nhiều nhất trong bộ trang bị mạnh nhất, xếp theo mức ưu tiên.
          </p>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {picks.slice(0, 6).map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5">
                <span className="w-5 text-center font-mono text-sm text-white/50">{i + 1}</span>
                <Image
                  src={p.icon}
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-lg border border-yellow-200/70"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-yellow-100">{p.name}</span>
                  <span className="block truncate text-xs text-white/50">Thay cho {p.from}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
