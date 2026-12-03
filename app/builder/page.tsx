import type { Metadata } from "next";
import { Suspense } from "react";
import BuilderSkeleton from "@/components/builder/BuilderSkeleton";
import TeamBuilder from "@/components/builder/TeamBuilder";
import { getSetIndex } from "@/lib/data";

export const metadata: Metadata = {
  title: "Xếp đội hình đa mùa – TFTLore",
  description:
    "Công cụ xếp đội hình Đấu Trường Chân Lý cho mọi mùa giải: kéo thả tướng, gắn trang bị, tự tính Tộc/Hệ và chia sẻ bằng liên kết.",
};

export default function BuilderPage() {
  const sets = getSetIndex();
  return (
    <div className="mx-auto max-w-page px-page pt-8 pb-24">
      <p className="eyebrow">Xếp đội hình cho mọi mùa</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Xếp đội hình</h1>
      <p className="mt-1 mb-6 text-sm text-white/60">
        Chọn mùa, kéo tướng lên bàn cờ, gắn trang bị và chia sẻ đội hình bằng liên kết – không cần đăng nhập.
      </p>
      <Suspense fallback={<BuilderSkeleton withToolbar />}>
        <TeamBuilder sets={sets} />
      </Suspense>
    </div>
  );
}
