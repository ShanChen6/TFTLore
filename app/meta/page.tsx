import type { Metadata } from "next";
import Link from "next/link";
import MetaTierList from "@/components/comps/MetaTierList";
import { getChampInfo } from "@/lib/champ-info";
import { compViewKit, getComps, getMeta } from "@/lib/comps";
import { getSet } from "@/lib/data";
import { CURRENT_SET_ID } from "@/lib/site";

export const metadata: Metadata = {
  title: "Đội hình Meta – TFTLore",
  description: "Bảng xếp hạng đội hình Đấu Trường Chân Lý theo hạng S, A, B, C, cập nhật mỗi tuần.",
};

/**
 * Đội hình meta: phần riêng, luôn theo mùa hiện hành (data/meta/set-<CURRENT_SET_ID>.json do scripts/fetch-meta.mjs
 * cập nhật hằng tuần). Trang các mùa không hiển thị meta, nên sang mùa mới không lẫn dữ liệu.
 */
export default function MetaPage() {
  const set = getSet(CURRENT_SET_ID);
  const meta = getMeta(CURRENT_SET_ID);
  const comps = getComps(CURRENT_SET_ID);
  const views = set && meta && comps ? meta.comps.map(compViewKit(set, comps.assumptions).metaCard) : [];
  const updated = meta?.comps
    .map((c) => c.updated)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);

  return (
    <div className="mx-auto max-w-page px-page pt-8 pb-24">
      <p className="eyebrow">
        Mùa {CURRENT_SET_ID}
        {set ? `: ${set.name}` : ""}
      </p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Đội hình Meta</h1>
      <p className="mt-2 max-w-2xl text-white/60">
        {views.length} đội hình xếp theo hạng. Bấm vào chân dung để xem cách chơi, trang bị và lõi. Cập nhật thứ Năm hàng tuần
        {updated
          ? `, lần gần nhất ${new Date(updated).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
          : ""}
        .
      </p>
      <div className="mt-8">
        {views.length && set ? (
          <MetaTierList cards={views} champInfo={getChampInfo(set)} />
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
            Chưa có dữ liệu meta cho mùa này. Xem{" "}
            <Link href={`/sets/${CURRENT_SET_ID}#comps`} className="text-amber-200 underline">
              đội hình đề xuất
            </Link>{" "}
            trong lúc chờ.
          </p>
        )}
      </div>
    </div>
  );
}
