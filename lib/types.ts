// Schema chuẩn hóa dùng chung cho dữ liệu 18 mùa (xem docs/ROADMAP.md – Phụ lục).

export type TraitStyle = "bronze" | "silver" | "gold" | "prismatic" | "unique";

export interface TraitBreakpoint {
  count: number;
  style: TraitStyle;
  effect: string;
  /** Giá trị biến (@Tên@) trong mô tả Tộc/Hệ ở mốc này. */
  variables: Record<string, number | null>;
}

export interface Trait {
  id: string;
  name: string;
  description: string;
  icon: string;
  breakpoints: TraitBreakpoint[];
  /** "stars": mốc tính theo tổng cấp sao của các tướng khác nhau (vd. K/DA Mùa 19), mặc định theo số tướng. */
  countBy?: "stars";
  /** Mùa 19: "origin" = Tộc (ban nhạc, Ấn ghép từ Xẻng Vàng), "class" = Hệ (Ấn ghép từ Chảo Vàng), "unique" = độc nhất. */
  kind?: "origin" | "class" | "unique";
}

export interface ChampionStats {
  hp: number | null;
  mana: { initial: number | null; max: number | null };
  armor: number | null;
  mr: number | null;
  ad: number | null;
  /** Sát thương đòn đánh theo 1/2/3 sao (nếu có). */
  adByStar?: number[];
  /** Máu theo 1/2/3 sao (nếu có). */
  hpByStar?: number[];
  /** Sức mạnh phép, tỷ lệ và sát thương chí mạng (%), nếu có. */
  ap?: number | null;
  crit?: number | null;
  critDmg?: number | null;
  as: number | null;
  range: number | null;
}

/** Điều kiện mở khóa tướng (cơ chế Mở khóa tướng – Mùa 16, 19). Nhập tay ở data/unlocks.json. */
export interface ChampionUnlock {
  /** Mô tả điều kiện mở khóa. */
  condition: string;
  /** Đã đối chiếu với nguồn chính thức (trong game / Riot) hay chưa. */
  verified: boolean;
  /** Nguồn tham khảo (tùy chọn). */
  source?: string;
}

export interface Champion {
  id: string;
  name: string;
  /** Giá tướng; 0 = chưa rõ (dữ liệu sơ bộ). */
  cost: number;
  traits: string[];
  /** Vai trò (Đỡ Đòn Phép, Thuật Sư Vật Lý…), nếu có. */
  role?: string;
  /** Hàng đứng tính sẵn (lib/board-lines.mjs); chỉ có trong dữ liệu gọn gửi cho Web Worker xếp đội hình. */
  line?: "front" | "back";
  stats: ChampionStats;
  ability: {
    name: string;
    description: string;
    icon: string;
    /** Giá trị biến (@Tên@) trong mô tả theo chỉ số sao (index 1 = 1★, 2 = 2★, 3 = 3★). */
    variables: Record<string, (number | null)[]>;
  };
  icon: string;
  /** Ảnh ngang (splash) của tướng, nếu có. */
  splash?: string;
  /** Có = tướng phải mở khóa trong trận, không bán sẵn trong cửa hàng. */
  unlock?: ChampionUnlock;
}

export interface Item {
  id: string;
  name: string;
  components: string[];
  description: string;
  isUnique: boolean;
  icon: string;
  /** Giá trị biến (@Tên@) trong mô tả trang bị. */
  variables: Record<string, number | null>;
  /** Chỉ số cơ bản (gắn lúc đọc dữ liệu, xem lib/item-extra.ts). */
  stats?: ItemStats;
  /** apiName tướng hợp với trang bị (nguồn ngoài, dùng khi thiếu dữ liệu đội hình). */
  recommended?: string[];
}

/** Chỉ số cơ bản của trang bị. ad/as/crit/ov/dr tính theo %, còn lại là số cộng thẳng. */
export interface ItemStats {
  ad?: number;
  ap?: number;
  as?: number;
  crit?: number;
  hp?: number;
  ar?: number;
  mr?: number;
  mana?: number;
  manaRegen?: number;
  ov?: number;
  dr?: number;
}

export interface SetData {
  /** Số mùa, mùa giữa kỳ dùng số thập phân (3.5, 4.5…). File tương ứng: data/sets/set-<setId>.json */
  setId: number;
  name: string;
  nameEn: string | null;
  /** Mùa giữa kỳ (.5). */
  isMidSet: boolean;
  releaseDate: string | null;
  boardSize: { rows: number; cols: number };
  mechanic: string;
  /** Bản vá & ngôn ngữ CommunityDragon đã dùng để sinh dữ liệu. */
  source: { patch: string; lang: "vi_vn" | "en_us" };
  /** Dữ liệu sơ bộ (nhập tay, chưa có trên CommunityDragon): thiếu giá, chỉ số, kỹ năng. */
  preview?: boolean;
  traits: Trait[];
  champions: Champion[];
  items: Item[];
  /** Lõi Nâng Cấp (hiện chỉ có Mùa 19, lấy từ Data Dragon). */
  augments?: Augment[];
}

/**
 * Lõi Nâng Cấp.
 * - group "trait": gắn với một Tộc/Hệ (Vòng Tròn / Vương Miện cho 1 Ấn của Tộc/Hệ đó)
 * - group "emblem": Lõi chung cho Ấn ngẫu nhiên, `emblems` = số Ấn
 * - group "hero": Lõi riêng của một tướng
 */
export interface Augment {
  id: string;
  name: string;
  /** Mô tả đã bỏ thẻ định dạng, giữ xuống dòng. */
  description: string;
  icon: string;
  group: "trait" | "emblem" | "hero" | "other";
  trait?: string;
  tier?: "circlet" | "crown" | "prismatic";
  emblems?: number;
  /** Bậc Lõi: 1 Bạc, 2 Vàng, 3 Kim Cương (không có = chưa rõ). */
  rarity?: 1 | 2 | 3;
}

/** Một mục trong data/sets/index.json (theo thứ tự thời gian). */
export interface SetIndexEntry {
  id: string;
  name: string;
  nameEn: string | null;
  releaseDate: string | null;
  isMidSet: boolean;
  /** Mùa chưa ra mắt, đang dùng dữ liệu sơ bộ. */
  preview?: boolean;
}
