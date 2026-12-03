import Image from "next/image";
import Link from "next/link";
import { getSet, getSetIndex, setBanner } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";
import { formatDate } from "@/lib/ui";

export default function Timeline() {
  const entries = getSetIndex().map((entry) => {
    const set = getSet(entry.id)!;
    return {
      ...entry,
      mechanic: set.mechanic,
      banner: setBanner(set, entry.id, "sm"),
      champions: set.champions.length,
      traits: set.traits.length,
      year: entry.releaseDate?.slice(0, 4) ?? null,
      current: entry.id === CURRENT_SET_ID,
    };
  });

  let lastYear: string | null = null;

  return (
    <ol className="relative mx-auto max-w-5xl">
      {/* trục dọc */}
      <div
        aria-hidden
        className="absolute top-0 bottom-0 left-4 w-px bg-gradient-to-b from-amber-300/50 via-white/10 to-fuchsia-400/70 md:left-1/2"
      />
      {entries.map((s, i) => {
        const showYear = s.year && s.year !== lastYear;
        if (s.year) lastYear = s.year;
        const right = i % 2 === 1;
        return (
          <li key={s.id} className="relative">
            {showYear && (
              <div className="relative z-10 mb-5 flex pl-10 md:justify-center md:pl-0">
                <span className="rounded-sm border border-amber-300/30 bg-slate-950 px-3.5 py-1 font-display text-sm font-bold text-amber-300">
                  {s.year}
                </span>
              </div>
            )}
            <div className={`mb-6 flex pl-10 md:pl-0 ${right ? "md:justify-end" : "md:justify-start"}`}>
              {/* chấm trên trục */}
              <span
                aria-hidden
                className={`absolute top-7 left-4 z-10 -translate-x-1/2 rounded-full border-2 border-slate-950 md:left-1/2 ${
                  s.current
                    ? "h-5 w-5 motion-safe:animate-pulse bg-gradient-to-br from-cyan-300 via-fuchsia-400 to-amber-300"
                    : s.isMidSet
                      ? "h-3 w-3 bg-fuchsia-400"
                      : "h-4 w-4 bg-amber-300"
                }`}
              />
              <Link
                href={`/sets/${s.id}`}
                className={`group relative block w-full overflow-hidden rounded-2xl border bg-slate-900/80 transition motion-safe:hover:-translate-y-0.5 hover:shadow-xl hover:shadow-fuchsia-500/10 md:w-[calc(50%-2.25rem)] ${
                  s.current
                    ? "border-fuchsia-400/50 ring-1 ring-fuchsia-400/20"
                    : "border-white/[0.08] hover:border-amber-300/50"
                }`}
              >
                {s.banner && (
                  <div className="relative aspect-[2/1] w-full overflow-hidden sm:aspect-[5/2]">
                    <Image
                      src={s.banner.src}
                      alt={`Ảnh nền ${s.name}`}
                      fill
                      sizes="(min-width: 768px) 480px, 100vw"
                      className={`${s.banner.official ? "object-center" : "object-top opacity-60 blur-[1px]"} object-cover transition duration-500 motion-safe:group-hover:scale-105`}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-900 to-transparent" />
                  </div>
                )}
                <div className="relative p-5 pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
                    <span className="rounded-sm border border-amber-300/40 px-2 py-0.5 font-semibold text-amber-200">
                      Mùa {s.id}
                    </span>
                    <span className="tabular-nums">{formatDate(s.releaseDate)}</span>
                    {s.isMidSet && (
                      <span className="rounded-sm bg-fuchsia-500/20 px-2 py-0.5 text-fuchsia-200">Giữa mùa</span>
                    )}
                    {s.current && (
                      <span className="rounded-sm bg-gradient-to-r from-fuchsia-500 to-amber-400 px-2 py-0.5 font-semibold text-slate-950">
                        Mùa hiện hành
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-xl font-bold">{s.name}</h3>
                  {s.mechanic && <p className="mt-2 line-clamp-2 text-sm text-white/70">{s.mechanic}</p>}
                  <p className="mt-3 flex gap-3 text-xs text-white/50">
                    <span>{s.champions} tướng</span>
                    <span>{s.traits} Tộc/Hệ</span>
                  </p>
                </div>
              </Link>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
