import Image from "next/image";
import Link from "next/link";
import Timeline from "@/components/wiki/Timeline";
import { getSet, getSetIndex } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";
import { ButtonLink } from "@/components/ui";
import {
  IconArrowRight as ArrowRight,
  IconBoard as HexIcon,
  IconBuilder,
  IconComps,
  IconLock as LockIcon,
  IconNostalgia as TrophyIcon,
  IconTimeline as TimelineIcon,
} from "@/components/ui/icons";
import { costColor, formatDate, thumb } from "@/lib/ui";

export default function Home() {
  const index = getSetIndex();
  const sets = index.map((e) => getSet(e.id)!);
  const mainSets = index.filter((s) => !s.isMidSet).length;
  const midSets = index.length - mainSets;
  const totalChampions = sets.reduce((n, s) => n + s.champions.length, 0);
  const totalTraits = sets.reduce((n, s) => n + s.traits.length, 0);

  const current = getSet(CURRENT_SET_ID)!;
  const unlockables = current.champions.filter((c) => c.unlock);
  // Ảnh ghép hero: tướng đắt nhất (ưu tiên tướng mở khóa) của mùa hiện hành.
  const showcase = [...current.champions]
    .sort((a, b) => b.cost - a.cost || Number(!!b.unlock) - Number(!!a.unlock))
    .slice(0, 9);

  const stats: [string, string][] = [
    [String(mainSets), "mùa chính"],
    [String(midSets), "mùa giữa kỳ"],
    [totalChampions.toLocaleString("vi-VN"), "lượt tướng"],
    [totalTraits.toLocaleString("vi-VN"), "Tộc/Hệ"],
  ];

  const features = [
    {
      href: "/#timeline",
      title: "Dòng thời gian",
      text: "Đi qua từng mùa giải từ 2019: tướng, Tộc/Hệ kèm mốc kích hoạt và bảng ghép trang bị.",
      icon: TimelineIcon,
    },
    {
      href: "/builder",
      title: "Xếp đội hình",
      text: "Bàn cờ lục giác cho mọi mùa: kéo thả tướng, gắn trang bị, tự tính Tộc/Hệ và chia sẻ bằng liên kết.",
      icon: HexIcon,
    },
    {
      href: "/nostalgia",
      title: "Kỷ Lục & Hoài Niệm",
      text: "Những vị tướng góp mặt nhiều mùa nhất, sự tiến hóa của các Tộc/Hệ kinh điển và Đại sảnh CKTG.",
      icon: TrophyIcon,
    },
  ];

  return (
    <>
      {/* Hero: mùa hiện hành */}
      <section data-no-hover className="relative overflow-hidden px-4 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="mx-auto grid max-w-page grid-cols-1 items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0">
            <p className="eyebrow">Bách khoa toàn thư Đấu Trường Chân Lý</p>
            <h1 className="mt-4 text-4xl leading-[1.1] font-bold sm:text-6xl">
              Mọi mùa giải TFT,
              <br />
              <span className="text-prismatic">trong một thư viện.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/70 sm:text-lg">
              Tra cứu tướng, Tộc/Hệ và trang bị của {index.length} mùa giải, xếp đội hình ở bất kỳ mùa nào và theo dõi
              mùa mới nhất.
            </p>

            <Link
              href={`/sets/${current.setId}`}
              className="surface surface-hover mt-8 flex max-w-xl items-center gap-4 p-4"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 via-fuchsia-400 to-amber-300 font-display text-lg font-bold text-slate-950">
                {current.setId}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-xs text-white/60">
                  <span className="inline-block h-1.5 w-1.5 motion-safe:animate-pulse rounded-full bg-emerald-400" />
                  Mùa hiện hành, ra mắt {formatDate(current.releaseDate)}
                </span>
                <span className="mt-0.5 block font-display text-lg leading-snug font-semibold">{current.name}</span>
                <span className="block text-xs text-white/55">
                  {current.champions.length} tướng, {current.traits.length} Tộc/Hệ và {unlockables.length} tướng mở khóa
                </span>
              </span>
              <ArrowRight aria-hidden className="h-5 w-5 shrink-0 text-amber-300" />
            </Link>

            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href={`/builder?set=${current.setId}`} icon={IconBuilder}>
                Xếp đội hình Mùa {current.setId}
              </ButtonLink>
              <ButtonLink href={`/sets/${current.setId}#comps`} variant="ghost" icon={IconComps}>
                Đội hình đề xuất
              </ButtonLink>
            </div>
          </div>

          {/* Ảnh ghép tướng */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-8 rounded-full bg-gradient-to-br from-cyan-400/20 via-fuchsia-500/25 to-amber-300/20 blur-3xl" />
            <ul className="relative grid grid-cols-3 gap-3">
              {showcase.map((c, i) => (
                <li
                  key={c.id}
                  className={`group relative aspect-square overflow-hidden rounded-2xl border-2 bg-slate-900 shadow-xl shadow-black/40 ${costColor(c.cost).border} ${
                    i % 3 === 1 ? "translate-y-4" : ""
                  }`}
                >
                  <Image
                    src={c.icon}
                    alt={c.name}
                    fill
                    sizes="(min-width: 1024px) 150px, 30vw"
                    className="object-cover transition duration-500 motion-safe:group-hover:scale-110"
                    priority={i < 3}
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pt-6 pb-1.5 text-xs font-semibold">
                    {c.name}
                  </span>
                  {c.unlock && (
                    <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-sm bg-fuchsia-700/90 px-1.5 py-0.5 text-[10px] font-semibold">
                      <LockIcon className="h-3 w-3" />
                      <span className="sr-only sm:not-sr-only">Mở khóa</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Số liệu */}
        <dl className="mx-auto mt-16 grid max-w-page grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="surface flex flex-col-reverse px-4 py-4">
              <dt className="mt-0.5 text-xs text-white/55">{label}</dt>
              <dd className="font-display text-3xl font-bold text-amber-300">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Tính năng */}
      <section className="px-4 pb-20">
        <ul className="mx-auto grid max-w-page gap-4 md:grid-cols-3">
          {features.map((f) => (
            <li key={f.href}>
              <Link href={f.href} className="surface surface-hover group flex h-full flex-col p-5">
                <span
                  aria-hidden
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300/10 text-lg text-amber-300"
                >
                  <f.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold">{f.title}</h2>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-white/60">{f.text}</p>
                <span className="mt-4 text-sm text-amber-300 transition motion-safe:group-hover:translate-x-1">
                  Khám phá <ArrowRight aria-hidden className="inline h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Mùa mở khóa nổi bật */}
      {unlockables.length > 0 && (
        <section className="px-4 pb-20">
          <div className="surface mx-auto max-w-page overflow-hidden p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Cơ chế Mùa {current.setId}</p>
                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Tướng mở khóa</h2>
                <p className="mt-2 max-w-2xl text-sm text-white/60">
                  {unlockables.length} tướng không bán sẵn trong cửa hàng. Hoàn thành điều kiện trong trận để đưa họ vào
                  đội hình.
                </p>
              </div>
              <ButtonLink href={`/sets/${current.setId}#champions`} variant="ghost" iconEnd={ArrowRight}>
                Xem điều kiện mở khóa
              </ButtonLink>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2">
              {[...unlockables]
                .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"))
                .map((c) => (
                  <li key={c.id} title={`${c.name}: ${c.unlock!.condition}`}>
                    <Image
                      src={thumb(c.icon)}
                      alt={c.name}
                      width={48}
                      height={48}
                      className={`h-12 w-12 rounded-xl border-2 object-cover ${costColor(c.cost).border}`}
                    />
                  </li>
                ))}
            </ul>
          </div>
        </section>
      )}

      <section id="timeline" className="scroll-mt-20 px-4 pb-24">
        <div className="mx-auto mb-12 max-w-page text-center">
          <p className="eyebrow">2019 – {current.releaseDate?.slice(0, 4) ?? "nay"}</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Dòng thời gian các mùa giải</h2>
        </div>
        <Timeline />
      </section>
    </>
  );
}
