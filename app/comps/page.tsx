import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronDown, Info, Lock, Sparkles } from "lucide-react";
import CompCard, { type CompLookup } from "@/components/comps/CompCard";
import { Chip, Container, SectionHeading } from "@/components/ui";
import { builderHref, getComps } from "@/lib/comps";
import { getSet } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";

export const metadata: Metadata = {
  title: `Đội hình đề xuất Mùa ${CURRENT_SET_ID} – TFTLore`,
  description:
    "Đội hình đề xuất theo Lõi Nâng Cấp Tộc/Hệ khi nhận Ấn ban đầu và đội hình mở khóa Smeech với 0–3 Ấn, mở thẳng trong Xếp đội hình.",
};

export default function CompsPage() {
  const set = getSet(CURRENT_SET_ID);
  const data = getComps(CURRENT_SET_ID);
  if (!set || !data) notFound();

  const lookup: CompLookup = {
    champions: new Map(set.champions.map((c) => [c.id, c])),
    traits: new Map(set.traits.map((t) => [t.id, t])),
    items: new Map(set.items.map((i) => [i.id, i])),
    augments: new Map((set.augments ?? []).map((a) => [a.id, a])),
  };
  const traitName = (id: string) => lookup.traits.get(id)?.name ?? id;
  const smeech = data.assumptions.smeech ? lookup.champions.get(data.assumptions.smeech) : undefined;

  const traitComps = data.traitComps.slice().sort((a, b) => traitName(a.trait).localeCompare(traitName(b.trait), "vi"));
  const byTrait = data.smeechByTrait.slice().sort((a, b) => traitName(a.trait!).localeCompare(traitName(b.trait!), "vi"));

  return (
    <Container className="pt-8 pb-24">
      <SectionHeading
        as="h1"
        eyebrow={`Mùa ${CURRENT_SET_ID} · ${set.name}`}
        title="Đội hình đề xuất"
        description="Gợi ý dựng bàn cờ theo Lõi Nâng Cấp: chạy mốc Tộc/Hệ khi nhận Ấn từ Vòng Tròn hoặc Vương Miện, và gom đủ Tộc/Hệ để mở khóa Smeech. Bấm “Mở trong Xếp đội hình” để chỉnh sửa và chia sẻ."
      />

      <aside className="mb-10 flex gap-3 rounded-2xl border border-sky-300/20 bg-sky-300/[0.06] p-4 text-sm leading-relaxed text-sky-50/90">
        <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
        <p>
          Đội hình được tính tự động từ dữ liệu Tộc/Hệ và mốc kích hoạt, chỉ dùng tướng có sẵn trong cửa hàng (không
          tính tướng cần mở khóa). Tộc/Hệ tính theo cấp sao như K/DA giả định mọi tướng đạt {data.assumptions.stars}★.
          Đây là gợi ý về Tộc/Hệ, chưa phản ánh sức mạnh thực tế theo meta.
        </p>
      </aside>

      <nav aria-label="Mục lục" className="mb-10 flex flex-wrap gap-2">
        <a href="#theo-loi" className="btn-ghost min-h-11">
          <Sparkles aria-hidden className="h-4 w-4" /> Theo Lõi Tộc/Hệ
        </a>
        <a href="#smeech" className="btn-ghost min-h-11">
          <Lock aria-hidden className="h-4 w-4" /> Mở khóa Smeech
        </a>
      </nav>

      <section id="theo-loi" className="scroll-mt-24">
        <SectionHeading
          title="Theo Lõi Tộc/Hệ khi nhận Ấn ban đầu"
          description={`Vòng Tròn và Vương Miện của mỗi Tộc/Hệ cho 1 Ấn ngay khi chọn. Bàn cờ cấp ${traitComps[0]?.level ?? 10}, Ấn gắn lên tướng chủ lực không có sẵn Tộc/Hệ đó, ưu tiên đạt mốc cao nhất rồi kích hoạt thêm nhiều Tộc/Hệ phụ.`}
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {traitComps.map((c) => (
            <CompCard
              key={c.id}
              comp={c}
              lookup={lookup}
              highlightTrait={c.trait}
              href={builderHref(set, c)}
              title={traitName(c.trait)}
              subtitle={`Mốc ${c.target ?? "–"} (các mốc ${c.breakpoints.join(" / ")})`}
              badges={
                <>
                  <Chip>Cấp {c.level}</Chip>
                  <Chip tone="warning" icon={Sparkles}>
                    1 Ấn
                  </Chip>
                </>
              }
            />
          ))}
        </div>
      </section>

      <section id="smeech" className="mt-20 scroll-mt-24">
        <SectionHeading
          title={
            <span className="inline-flex items-center gap-3">
              {smeech && (
                <Image src={smeech.icon} alt="" width={48} height={48} className="h-12 w-12 rounded-xl border-2 border-rose-400" />
              )}
              Mở khóa Smeech
            </span>
          }
          description={
            smeech?.unlock?.condition ??
            `Trong giao tranh: kích hoạt ${data.assumptions.smeechNeed} Tộc/Hệ không phải duy nhất trở lên. Yêu cầu cấp 9.`
          }
        />
        <p className="-mt-3 mb-6 max-w-3xl text-sm text-white/60">
          Mỗi đội hình đạt đủ {data.assumptions.smeechNeed} Tộc/Hệ với bàn cờ mạnh nhất có thể. Có càng nhiều Ấn, càng
          chừa được nhiều chỗ cho tướng đắt. Lõi cho Ấn ngẫu nhiên thì chọn Ấn theo gợi ý nếu có thể.
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {data.smeechComps.map((c) => (
            <CompCard
              key={c.id}
              comp={c}
              lookup={lookup}
              href={builderHref(set, c)}
              title={c.emblemCount === 0 ? "Không cần Ấn" : `Với ${c.emblemCount} Ấn`}
              subtitle={
                c.emblemCount === 0
                  ? "Dùng được với mọi Lõi"
                  : `Ấn: ${c.emblems.map((e) => `${traitName(e.trait)} → ${lookup.champions.get(e.holder)?.name}`).join(", ")}`
              }
              badges={
                <>
                  <Chip>Cấp {c.level}</Chip>
                  <Chip tone={c.unlocks ? "highlight" : "warning"}>{c.activeNonUnique} Tộc/Hệ</Chip>
                </>
              }
            />
          ))}
        </div>

        <h3 className="mt-14 text-xl font-bold">Theo Lõi Vòng Tròn / Vương Miện (1 Ấn cố định)</h3>
        <p className="mt-2 mb-5 max-w-3xl text-sm text-white/60">
          Nhận Ấn của một Tộc/Hệ cụ thể? Chọn Tộc/Hệ để xem đội hình mở khóa Smeech tận dụng đúng Ấn đó.
        </p>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {byTrait.map((c) => {
            const t = lookup.traits.get(c.trait!);
            return (
              <details key={c.id} className="group surface overflow-hidden">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 hover:bg-white/[0.04] [&::-webkit-details-marker]:hidden">
                  {t && <Image src={t.icon} alt="" width={28} height={28} className="h-7 w-7 rounded-full bg-slate-900 p-1" />}
                  <span className="font-semibold">Ấn {traitName(c.trait!)}</span>
                  <span className="text-sm text-white/55">{c.activeNonUnique} Tộc/Hệ</span>
                  <ChevronDown aria-hidden className="ml-auto h-5 w-5 text-white/50 transition group-open:rotate-180" />
                </summary>
                <div className="border-t border-white/[0.07] p-2 sm:p-3 [&>article]:border-0 [&>article]:bg-transparent">
                  <CompCard
                    comp={c}
                    lookup={lookup}
                    highlightTrait={c.trait}
                    href={builderHref(set, c)}
                    title={`Smeech với Ấn ${traitName(c.trait!)}`}
                    subtitle={`Ấn ${traitName(c.trait!)} → ${c.emblems
                      .filter((e) => e.trait === c.trait)
                      .map((e) => lookup.champions.get(e.holder)?.name)
                      .join(", ")}`}
                    badges={<Chip>Cấp {c.level}</Chip>}
                  />
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </Container>
  );
}
