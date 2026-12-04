import type { Metadata } from "next";
import Image from "next/image";
import { IconArrowRight as ArrowRight, IconChevronDown } from "@/components/ui/icons";
import Link from "next/link";
import worlds from "@/data/worlds.json";
import { getSet, getSetIndex } from "@/lib/data";
import { championHistory, quickRecords, traitEvolution } from "@/lib/nostalgia";
import { costColor, thumb, TRAIT_STYLE } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Kỷ Lục & Hoài Niệm – TFTLore",
  description:
    "Những vị tướng xuất hiện nhiều mùa nhất, sự tiến hóa của các Tộc/Hệ kinh điển và Đại sảnh Danh vọng CKTG Đấu Trường Chân Lý.",
};

/** Huy chương cho hạng 1–3 */
const MEDAL = ["bg-amber-300 text-slate-950", "bg-slate-300 text-slate-900", "bg-orange-400/90 text-slate-950"];

type WorldsEntry = {
  setId: string;
  event: string | null;
  year: number;
  champion: string | null;
  region: string | null;
  comp: string | null;
  verified: boolean;
};

export default function NostalgiaPage() {
  const records = quickRecords();
  const champions = championHistory(16);
  const traits = traitEvolution();
  // các mùa có tướng trong Bảng vàng, theo thứ tự ra mắt
  const shown = new Set(champions.flatMap((c) => c.appearances.map((a) => a.setId)));
  const sets = getSetIndex().filter((st) => shown.has(st.id));
  const hall = (worlds.entries as WorldsEntry[]).map((e) => ({
    ...e,
    set: getSet(e.setId),
  }));

  return (
    <div className="mx-auto max-w-page px-page pt-8 pb-24">
      <p className="eyebrow">2019 – nay</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Kỷ Lục & Hoài Niệm</h1>
      <p className="mt-2 max-w-2xl text-white/60">
        Nhìn lại hành trình Đấu Trường Chân Lý từ 2019: những gương mặt quen thuộc, các Tộc/Hệ kinh điển và những nhà vô
        địch thế giới.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2 text-sm">
        {[
          ["#bang-vang", "Bảng vàng tướng"],
          ["#toc-he", "Tiến hóa Tộc/Hệ"],
          ["#cktg", "Đại sảnh CKTG"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-sm border border-white/15 px-3 py-1 hover:border-amber-300">
            {label}
          </a>
        ))}
      </nav>

      {/* Kỷ lục nhanh */}
      <dl className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        {records.map((r) => (
          <div key={r.label} className="surface p-4">
            <dt className="text-xs text-white/50">{r.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold text-amber-300">{r.value}</dd>
            <dd className="mt-1 text-xs text-white/60">{r.detail}</dd>
          </div>
        ))}
      </dl>

      {/* Bảng vàng */}
      <section id="bang-vang" className="mt-16 scroll-mt-20">
        <h2 className="text-2xl font-bold">Bảng vàng lịch sử</h2>
        <p className="mt-1 text-sm text-white/60">
          Những vị tướng góp mặt ở nhiều mùa chính nhất. Mỗi cột là một mùa, màu ô là giá tiền. Bấm vào tướng để xem kỹ
          năng và Tộc/Hệ qua từng mùa.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/60">
          <span>Giá:</span>
          {[1, 2, 3, 4, 5].map((g) => (
            <span key={g} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`h-3 w-3 rounded-[3px] ${costColor(g).bg}`} />
              {g} vàng
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-3 rounded-[3px] border border-white/10 bg-white/[0.03]" />
            Không có mặt
          </span>
        </div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
          <div className="min-w-max">
            {/* hàng tiêu đề: tên mùa */}
            <div className="flex items-end border-b border-white/10 bg-black/20 py-2 pr-3 text-[10px] text-white/45">
              <span className="sticky left-0 z-10 w-48 shrink-0 bg-[#0d0f1a] pl-4 text-[11px] font-semibold tracking-wider uppercase sm:w-64">
                Tướng
              </span>
              <span className="flex gap-1">
                {sets.map((st) => (
                  <span key={st.id} title={st.name} className="w-6 text-center font-mono">
                    {st.id}
                  </span>
                ))}
              </span>
            </div>
            <ol>
              {champions.map((c, rank) => {
                const by = new Map(c.appearances.map((a) => [a.setId, a]));
                return (
                  <li key={c.key} className="border-b border-white/[0.06] last:border-b-0">
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center py-2 pr-3 transition hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden">
                        <span className="sticky left-0 z-10 flex w-48 shrink-0 items-center gap-2.5 bg-[#0d0f1a] pl-4 group-hover:bg-[#13151f] sm:w-64">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm font-mono text-xs font-bold ${MEDAL[rank] ?? "text-white/50"}`}
                          >
                            {rank + 1}
                          </span>
                          <Image
                            src={thumb(c.icon)}
                            alt=""
                            width={36}
                            height={36}
                            className={`h-9 w-9 shrink-0 rounded-md object-cover ${rank < 3 ? "ring-2 ring-amber-300/60" : ""}`}
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{c.name}</span>
                            <span className="block truncate text-[11px] text-white/50">
                              {c.mainSets} mùa<span className="hidden sm:inline"> chính</span> · {c.appearances.length}{" "}
                              lần
                            </span>
                          </span>
                          <IconChevronDown
                            aria-hidden
                            className="ml-auto mr-2 h-4 w-4 shrink-0 text-white/40 transition group-open:rotate-180"
                          />
                        </span>
                        <span className="flex gap-1" aria-label={`Giá qua các mùa của ${c.name}`}>
                          {sets.map((st) => {
                            const a = by.get(st.id);
                            return a ? (
                              <span
                                key={st.id}
                                title={`${a.setName}: ${a.cost} vàng, kỹ năng ${a.abilityName}`}
                                className={`flex h-6 w-6 items-center justify-center rounded-[4px] text-[11px] font-bold ${costColor(a.cost).bg}`}
                              >
                                {a.cost}
                              </span>
                            ) : (
                              <span
                                key={st.id}
                                aria-hidden
                                className="h-6 w-6 rounded-[4px] border border-white/[0.06] bg-white/[0.02]"
                              />
                            );
                          })}
                        </span>
                      </summary>
                      <div className="sticky left-0 max-w-[calc(100vw-2rem)] px-4 pb-3 sm:max-w-3xl">
                        <table className="w-full text-left text-xs">
                          <thead className="text-white/50">
                            <tr>
                              <th className="py-1.5 pr-3 font-normal">Mùa</th>
                              <th className="py-1.5 pr-3 font-normal">Giá</th>
                              <th className="py-1.5 pr-3 font-normal">Kỹ năng</th>
                              <th className="py-1.5 font-normal">Tộc/Hệ</th>
                            </tr>
                          </thead>
                          <tbody>
                            {c.appearances.map((a) => (
                              <tr key={a.setId} className="border-t border-white/5 align-top">
                                <td className="py-1.5 pr-3 whitespace-nowrap">
                                  <Link href={`/sets/${a.setId}`} className="hover:text-amber-200">
                                    <span className="mr-1.5 font-mono text-white/45">M{a.setId}</span>
                                    {a.setName}
                                  </Link>
                                </td>
                                <td className={`py-1.5 pr-3 font-bold ${costColor(a.cost).text}`}>{a.cost}</td>
                                <td className="py-1.5 pr-3">{a.abilityName || "–"}</td>
                                <td className="py-1.5 text-white/60">{a.traits.join(", ")}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Tiến hóa Tộc/Hệ */}
      <section id="toc-he" className="mt-16 scroll-mt-20">
        <h2 className="text-2xl font-bold">Tiến hóa Tộc/Hệ biểu tượng</h2>
        <p className="mt-1 text-sm text-white/60">
          Cùng một Tộc/Hệ nhưng mỗi mùa lại mang mốc kích hoạt và dàn tướng khác nhau. Kéo ngang để xem toàn bộ.
        </p>
        <div className="mt-6 space-y-8">
          {traits.map((t) => (
            <div key={t.title}>
              <h3 className="text-lg font-semibold">
                {t.title} <span className="chip ml-1 align-middle font-normal">{t.appearances.length} mùa</span>
              </h3>
              <ol className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2 [mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]">
                {t.appearances.map((a) => (
                  <li key={`${a.setId}-${a.name}`} className="w-60 shrink-0 snap-start surface p-3">
                    <Link href={`/sets/${a.setId}#traits`} className="text-xs text-white/50 hover:text-white">
                      {a.setName}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="hex flex h-8 w-8 shrink-0 items-center justify-center bg-slate-700">
                        {a.icon && <Image src={a.icon} alt="" width={18} height={18} />}
                      </span>
                      <span className="font-semibold">{a.name}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {a.breakpoints.map((b, i) => (
                        <span
                          key={i}
                          title={TRAIT_STYLE[b.style].label}
                          className={`inline-flex h-5 min-w-6 items-center justify-center rounded px-1 text-xs font-bold ${TRAIT_STYLE[b.style].className}`}
                        >
                          {b.count}
                        </span>
                      ))}
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-1">
                      {a.champions.map((c) => (
                        <li key={c.name} title={`${c.name} (${c.cost} vàng)`}>
                          <Image
                            src={thumb(c.icon)}
                            alt={c.name}
                            width={28}
                            height={28}
                            className={`h-7 w-7 rounded-lg border object-cover ${costColor(c.cost).border}`}
                          />
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
                {/* chừa chỗ cho lớp mờ báo hiệu còn nội dung để cuộn */}
                <li aria-hidden className="w-10 shrink-0" />
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* CKTG */}
      <section id="cktg" className="mt-16 scroll-mt-20">
        <h2 className="text-2xl font-bold">Đại sảnh Danh vọng CKTG</h2>
        <p className="mt-1 text-sm text-white/60">
          Các nhà vô địch Chung Kết Thế Giới Đấu Trường Chân Lý. Thông tin đang được đối chiếu với nguồn chính thức, mục
          “Cần xác minh” có thể chưa chính xác.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {hall.map((e) => (
            <li key={e.setId} className="flex flex-col surface p-4">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/sets/${e.setId}`} className="text-xs text-white/50 hover:text-white">
                  {e.set?.name}
                </Link>
                {!e.verified && (
                  <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                    Cần xác minh
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-white/70">
                {e.event ?? `CKTG ${e.set?.name ?? ""}`} ({e.year})
              </p>
              <p className="mt-3 text-2xl font-extrabold">
                {e.champion ?? <span className="text-base font-normal text-white/55">Đang cập nhật</span>}
              </p>
              {e.region && <p className="text-xs text-white/50">{e.region}</p>}
              <div className="mt-auto pt-4">
                {e.comp ? (
                  <Link
                    href={`/builder?set=${e.setId}&code=${e.comp}`}
                    className="inline-block rounded-sm border border-amber-300/50 px-3.5 py-1.5 text-sm text-amber-200 hover:bg-amber-300/10"
                  >
                    Xem đội hình vô địch <ArrowRight aria-hidden className="inline h-4 w-4" />
                  </Link>
                ) : (
                  <span className="text-xs text-white/55">Chưa có đội hình vô địch</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
