import type { Metadata } from "next";
import CompExplorer from "@/components/comps/CompExplorer";
import { Container, SectionHeading } from "@/components/ui";
import { IconInfo } from "@/components/ui/icons";
import { buildCompViews, getComps } from "@/lib/comps";
import { getSet } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: `Đội hình đề xuất Mùa ${CURRENT_SET_ID} – TFTLore`,
  description:
    "Đội hình đề xuất cho từng Lõi Nâng Cấp Tộc/Hệ theo bậc Bạc, Vàng, Kim Cương và đội hình mở khóa Smeech với 0–3 Ấn, kèm bàn cờ mẫu.",
};

export default function CompsPage() {
  const set = getSet(CURRENT_SET_ID);
  const data = getComps(CURRENT_SET_ID);
  if (!set || !data) notFound();

  const { traitViews, smeechViews, smeechTraitViews, ladderViews } = buildCompViews(set, data);
  const usedTraits = new Set([...traitViews, ...smeechTraitViews, ...ladderViews].map((v) => v.traitId));
  const traitFilters = set.traits
    .filter((t) => usedTraits.has(t.id))
    .map((t) => ({ id: t.id, name: t.name, icon: t.icon }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const smeech = data.assumptions.smeech ? set.champions.find((c) => c.id === data.assumptions.smeech) : undefined;

  return (
    <Container className="pt-8 pb-24">
      <SectionHeading
        as="h1"
        eyebrow={`Mùa ${CURRENT_SET_ID} · ${set.name}`}
        title="Đội hình đề xuất"
        description="Mỗi Lõi Nâng Cấp Tộc/Hệ (Bạc: Vòng Tròn, Vàng: Vương Miện, Kim Cương: Nhạc Hội Muôn Màu và các Lõi riêng) có một đội hình cấp 10 kèm bàn cờ mẫu. Tab Thứ Hạng Tộc Hệ có một đội hình cho mỗi Ấn ngẫu nhiên có thể nhận (mốc 2–10 và 13). Tab Mở khóa Smeech gợi ý đội hình cấp 9 cho mọi trường hợp Ấn."
      />

      <aside className="mb-8 flex gap-3 rounded-2xl border border-sky-300/20 bg-sky-300/[0.06] p-4 text-sm leading-relaxed text-sky-50/90">
        <IconInfo aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
        <p>
          Đội hình được tính tự động từ Tộc/Hệ và mốc kích hoạt: ưu tiên đạt mốc cao nhất của Tộc/Hệ chính, sau đó kích
          hoạt thêm nhiều Tộc/Hệ phụ. Tướng mà Lõi tặng được đưa sẵn vào đội hình. Tộc/Hệ tính theo cấp sao như K/DA giả
          định mọi tướng đạt {data.assumptions.stars} sao. Đây là gợi ý về Tộc/Hệ, chưa phản ánh sức mạnh theo meta.
        </p>
      </aside>

      <CompExplorer
        traitViews={traitViews}
        smeechViews={smeechViews}
        smeechTraitViews={smeechTraitViews}
        ladderViews={ladderViews}
        traitFilters={traitFilters}
        smeechIcon={smeech?.icon ?? null}
      />
    </Container>
  );
}
