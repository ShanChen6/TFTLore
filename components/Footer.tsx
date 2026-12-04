import Link from "next/link";
import Logo from "./Logo";
import { IconCurrentSet } from "./ui/icons";
import { getSetIndex } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";

/** Chân trang: giới thiệu, liên kết nhanh theo nhóm và tuyên bố pháp lý của Riot. */
export default function Footer() {
  const current = getSetIndex().find((s) => s.id === CURRENT_SET_ID);
  const setHref = `/sets/${CURRENT_SET_ID}`;
  const groups: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: `Mùa ${CURRENT_SET_ID}`,
      links: [
        { href: `${setHref}#champions`, label: "Tướng" },
        { href: `${setHref}#traits`, label: "Tộc/Hệ" },
        { href: `${setHref}#items`, label: "Trang bị" },
        { href: `${setHref}#augments`, label: "Lõi Nâng Cấp" },
      ],
    },
    {
      title: "Công cụ",
      links: [
        { href: "/meta", label: "Đội hình Meta" },
        { href: "/builder", label: "Xếp đội hình" },
        { href: `${setHref}#comps`, label: "Đội hình đề xuất" },
      ],
    },
    {
      title: "Khám phá",
      links: [
        { href: "/#timeline", label: "Dòng thời gian các mùa" },
        { href: "/nostalgia", label: "Kỷ Lục & Hoài Niệm" },
      ],
    },
  ];

  return (
    <footer className="relative mt-8 border-t border-white/[0.07] bg-slate-950/80">
      {/* dải màu Hextech phía trên */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/50 to-transparent"
      />
      <div className="mx-auto max-w-page px-page pt-12 pb-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)]">
          <div className="max-w-md">
            <Link href="/" className="inline-flex items-center gap-2 text-white" aria-label="TFTLore, trang chủ">
              <Logo variant="wordmark" height={30} />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-white/60">
              Bách khoa Đấu Trường Chân Lý bằng tiếng Việt: tướng, Tộc/Hệ, trang bị và Lõi Nâng Cấp của mọi mùa, cùng
              công cụ xếp đội hình và đội hình đề xuất.
            </p>
            {current && (
              <Link
                href={setHref}
                className="mt-5 inline-flex items-center gap-2 rounded-md border border-amber-300/30 bg-amber-300/[0.07] px-3 py-2 text-sm text-amber-100 transition hover:border-amber-300/60"
              >
                <IconCurrentSet aria-hidden className="h-4 w-4" />
                Mùa hiện hành: {current.name}
              </Link>
            )}
          </div>

          <nav aria-label="Liên kết chân trang" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {groups.map((g) => (
              <div key={g.title}>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-amber-300/90 uppercase">{g.title}</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-white/65 transition hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 grid gap-3 border-t border-white/[0.06] pt-6 text-[11px] leading-relaxed text-white/40 lg:grid-cols-2 lg:gap-8">
          {/* Văn bản bắt buộc theo "Legal Jibber Jabber" của Riot Games (giữ nguyên bản tiếng Anh). */}
          <p lang="en">
            TFTLore isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or
            anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated
            properties are trademarks or registered trademarks of Riot Games, Inc.
          </p>
          <p>
            TFTLore không được Riot Games chứng thực và không phản ánh quan điểm của Riot Games hay bất kỳ ai tham gia
            chính thức vào việc sản xuất hoặc quản lý các tài sản của Riot Games. Riot Games và mọi tài sản liên quan là
            thương hiệu hoặc thương hiệu đã đăng ký của Riot Games, Inc.
          </p>
        </div>
        <p className="mt-6 text-xs text-white/45">© {new Date().getFullYear()} TFTLore</p>
      </div>
    </footer>
  );
}
