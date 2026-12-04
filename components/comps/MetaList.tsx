"use client";

import { useState } from "react";
import type { ChampInfo } from "@/lib/champ-info";
import type { CompView } from "@/lib/comp-views";
import { ChampHoverProvider } from "./ChampHover";
import { CompRow } from "./CompExplorer";

/** Danh sách đội hình meta: mở sẵn đội hình đầu tiên, rê chuột vào tướng để xem thông tin. */
export default function MetaList({ views, champInfo }: { views: CompView[]; champInfo: Record<string, ChampInfo> }) {
  const [open, setOpen] = useState<string | null>(views[0]?.id ?? null);
  return (
    <ChampHoverProvider info={champInfo}>
      <ol className="space-y-3">
        {views.map((v) => (
          <li key={v.id}>
            <CompRow view={v} open={open === v.id} onToggle={() => setOpen(open === v.id ? null : v.id)} />
          </li>
        ))}
      </ol>
    </ChampHoverProvider>
  );
}
