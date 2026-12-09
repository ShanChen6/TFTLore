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
    <div className="mx-auto max-w-page px-page pt-3 pb-24">
      <h1 className="sr-only">Xếp đội hình</h1>
      <Suspense fallback={<BuilderSkeleton withToolbar />}>
        <TeamBuilder sets={sets} />
      </Suspense>
    </div>
  );
}
