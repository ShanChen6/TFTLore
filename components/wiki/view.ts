// Dữ liệu đã định dạng sẵn ở phía server để truyền xuống các component client.
import type { ChampionStats, ItemStats, TraitStyle } from "@/lib/types";

/** Dữ liệu tướng gọn, nhúng sẵn trong trang (lưới tướng, bộ lọc). */
export interface ChampionView {
  id: string;
  name: string;
  cost: number;
  icon: string;
  traits: string[];
  /** Vai trò (Đỡ Đòn Phép…), nếu có. */
  role?: string;
  /** Hàng đứng theo vai trò: front = hàng 1–2 (đỡ đòn, đấu sĩ), back = hàng 3–4. */
  line: "front" | "back";
  /** Có = tướng cần mở khóa trong trận. */
  unlock?: { condition: string; verified: boolean; source?: string };
  /** Đường dẫn trang chi tiết tướng. */
  href: string;
  splash?: string;
  ability?: { name: string; html: string };
  stats?: ChampionStats;
}

/** Chi tiết tướng, chỉ tải khi mở popup (từ /api/sets/<id>/details). */
export interface ChampionDetail {
  stats: ChampionStats;
  ability: { name: string; html: string; variables: { name: string; values: string[] }[] };
}

/** Dữ liệu tải theo yêu cầu cho trang mùa. */
export interface SetDetails {
  champions: Record<string, ChampionDetail>;
  /** HTML mô tả trang bị theo id. */
  items: Record<string, string>;
}

export interface TraitView {
  id: string;
  name: string;
  icon: string;
  introHtml: string;
  breakpoints: { count: number; style: TraitStyle; effectHtml: string }[];
  champions: string[];
  /** "stars": mốc tính theo tổng cấp sao. */
  countBy?: "stars";
}

export interface ItemView {
  id: string;
  name: string;
  icon: string;
  components: string[];
  isUnique: boolean;
  stats?: ItemStats;
  /** Tướng hợp với trang bị (hạng TB/số trận có khi lấy từ thống kê đội hình). */
  picks?: { name: string; icon: string; cost: number; href: string; avgPlace?: number | null; games?: number }[];
}
