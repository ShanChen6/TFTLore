"use client";

import { createContext, useContext } from "react";
import type { ChampInfo } from "@/lib/champ-info";
import { Hover } from "../hover/HoverCards";

const InfoCtx = createContext<Record<string, ChampInfo>>({});

/** Dữ liệu tướng (trang bị đề xuất…) cho các khối trong chi tiết đội hình. Thẻ hover dùng hệ thống chung. */
export function ChampHoverProvider({ info, children }: { info: Record<string, ChampInfo>; children: React.ReactNode }) {
  return <InfoCtx.Provider value={info}>{children}</InfoCtx.Provider>;
}

export function useChampInfo(): Record<string, ChampInfo> {
  return useContext(InfoCtx);
}

/** Bọc chân dung tướng: rê chuột (hoặc focus) để xem thẻ thông tin và trang bị đề xuất. */
export function ChampHover({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Hover kind="champ" id={id}>
      {children}
    </Hover>
  );
}
