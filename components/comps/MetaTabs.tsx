"use client";

import { useState } from "react";
import Segmented from "../ui/Segmented";

/** Trang Meta: ba phần Đội hình, Trang bị, Lõi Nâng Cấp (chỉ dựng phần đang mở). */
export default function MetaTabs({
  comps,
  items,
  augments,
  counts,
}: {
  comps: React.ReactNode;
  items?: React.ReactNode;
  augments?: React.ReactNode;
  counts: { comps: number; items: number; augments: number };
}) {
  const [tab, setTab] = useState<"comps" | "items" | "augments">("comps");
  const options = [
    { value: "comps" as const, label: "Đội hình", count: counts.comps },
    ...(items ? [{ value: "items" as const, label: "Trang bị", count: counts.items }] : []),
    ...(augments ? [{ value: "augments" as const, label: "Lõi Nâng Cấp", count: counts.augments }] : []),
  ];
  return (
    <div className="space-y-6">
      <Segmented label="Phần meta" value={tab} onChange={setTab} options={options} />
      <div key={tab}>{tab === "comps" ? comps : tab === "items" ? items : augments}</div>
    </div>
  );
}
