/** Kiểu dữ liệu đội hình và cách dựng dữ liệu hiển thị. Không phụ thuộc Node, dùng được cả ở client. */
import { encodeBoard, type Unit } from "./builder";
import type { SetData, TraitStyle } from "./types";
import { thumb } from "./ui";

/** Dữ liệu sinh bởi scripts/build-comps.mjs (data/comps/set-<id>.json). */
export interface CompEmblem {
  trait: string;
  holder: string;
  item: string | null;
}
export interface CompBase {
  id: string;
  level: number;
  augments: string[];
  units: string[];
  emblems: CompEmblem[];
  traits: { trait: string; count: number; tier: number }[];
  activeNonUnique: number;
  totalCost: number;
  carry: string | null;
  tank: string | null;
  early: string[];
  flex: string[];
  positions: Record<string, number>;
}
export interface TraitComp extends CompBase {
  trait: string;
  augment: string;
  rarity: 1 | 2 | 3 | null;
  given: string[];
  target: number | null;
  breakpoints: number[];
  quest: { target: number; done: boolean } | null;
}
/** Một bước trong lộ trình (theo cấp hoặc theo mốc mở khóa tướng). */
export type PathStep = {
  level: number;
  /** Nhãn của bước (lộ trình mở khóa), vd "Mở khóa", "Có Smeech". */
  label?: string;
  /** Chữ ngắn trên thanh cấp khi bước không có nhãn, vd "6/9" Tộc/Hệ cần cho Smeech. */
  badge?: string;
  note?: string;
  /** Ô linh hoạt (Sona: thay bằng tướng Collab của trận). */
  flexSlots?: string[];
  flexLabel?: string;
  units: string[];
  add: string[];
  remove: string[];
  milestones: number[];
  active: string[];
  viaEmblem: string[];
  emblemHolder: string | null;
  alternatives: Record<string, string[]>;
} & Omit<CompBase, "units" | "level" | "id" | "augments">;
export interface SmeechComp extends CompBase {
  emblemCount: number;
  trait?: string;
  unlocks: boolean;
  /** Mở khóa → có Smeech ở cấp 9 → cấp 10. */
  path?: PathStep[];
}
/** Đội hình mở khóa và dùng tướng đặc biệt (Rakan, Baron Nashor, Sona). */
export interface UnlockComp extends CompBase {
  target: string;
  focus: string | null;
  path: PathStep[];
}
/** Collab → Sona + Smeech: một lộ trình cho mỗi nhóm tướng Collab của trận (cấp 7 thủ → Smeech → Sona). */
export interface CollabComp extends UnlockComp {
  groupIndex: number;
  /** Các tướng mang Collab trong trận (5–6 tướng). */
  group: string[];
  /** Ban nhạc đề xuất cho Sona (Nhà Sản Xuất). */
  sonaBand: string;
  /** Hướng đồ đầu trận: đồ phép (ap), đồ vật lý đánh xa (ad), đồ đấu sĩ vật lý (bruiser). */
  dmg?: "ap" | "ad" | "bruiser" | null;
  /** Tướng Collab 4–5 vàng làm chủ lực ở cấp 8–9 (hướng riêng của nhóm). */
  carryUnit?: string | null;
  /** Lõi 8 tướng mở khóa Smeech. */
  core: string[];
}
export interface LadderComp extends CompBase {
  trait: string;
  emblemCount: number;
  augment: string;
  rarity: 1 | 2 | 3 | null;
  milestones: number[];
  reached: number | null;
  /** high: đạt mốc cao nhất; jazz: có Jazz, tối ưu chỉ số Jazz */
  mode?: "high" | "jazz";
  jazz?: { count: number; traits: number; hp: number; amp: number } | null;
  /** Lộ trình kích mốc: tướng thêm vào ở mỗi bước và Tộc/Hệ đang kích hoạt. */
  path?: PathStep[];
}
/** Đội hình meta lấy hằng tuần (scripts/fetch-meta.mjs → data/meta/set-<id>.json). */
export interface MetaComp extends CompBase {
  title: string;
  tier: string;
  style: string | null;
  difficulty: string | null;
  /** Bàn cờ đầy đủ (có thể lặp tướng), trang bị từng ô. */
  board: { id: string; pos: number; stars: number; items: string[] }[];
  updated: string | null;
  displayIndex?: number | null;
  earlyBoard?: { id: string; stars: number; items: string[] }[];
  /** tướng thay vào khi lên cấp (level: ô mới ở cấp đó) và khi bàn tối đa */
  levelUp?: { id: string; replaces: string[]; level: string | null }[];
  maxCap?: { id: string; replaces: string[]; level: string | null }[];
  itemPriority?: string[];
  altBuilds?: { id: string; stars: number; items: string[] }[];
  augmentTypes?: string[];
}
export interface MetaData {
  setId: string;
  count: number;
  comps: MetaComp[];
}

export interface CompsData {
  setId: string;
  assumptions: {
    stars: number;
    excludesUnlockables: boolean;
    smeech: string | null;
    smeechNeed: number;
  };
  traitComps: TraitComp[];
  smeechComps: SmeechComp[];
  smeechByTrait: SmeechComp[];
  ladderComps?: LadderComp[];
  unlockComps?: UnlockComp[];
  collabComps?: CollabComp[];
}

// ---------------------------------------------------------------------------
// Dữ liệu hiển thị (truyền xuống client)

export interface ChampMini {
  id: string;
  name: string;
  icon: string;
  cost: number;
  locked: boolean;
}
/** Đội hình đề xuất ở một cấp trong lộ trình Thứ Hạng Tộc Hệ. */
export interface LadderStage {
  level: number;
  /** Mốc đạt thêm ở cấp này; reached = mốc cao nhất đang giữ. */
  milestones: number[];
  reached: number | null;
  add: (ChampMini & { alternatives: ChampMini[] })[];
  remove: ChampMini[];
  emblemHolder: string | null;
  label?: string;
  badge?: string;
  note?: string;
  /** Ô linh hoạt cho tướng Collab của trận (Sona). */
  flex?: ChampMini[];
  flexLabel?: string;
  /** Phần đội hình thay đổi theo cấp, ghi đè lên CompView khi hiển thị. */
  view: Pick<
    CompView,
    | "level"
    | "units"
    | "traits"
    | "emblems"
    | "core"
    | "board"
    | "early"
    | "flex"
    | "href"
    | "subtitle"
    | "quest"
    | "status"
  >;
}
type IconRef = { icon: string; name: string };
type MetaUnit = ChampMini & { items: IconRef[]; stars?: number };
type MetaSwap = { unit: ChampMini; replaces: ChampMini[]; level: string | null };
/** Một đội hình trên tier list Meta. */
export interface MetaCard {
  id: string;
  tier: string;
  title: string;
  style: string | null;
  difficulty: string | null;
  lead: ChampMini | null;
  /** Tộc/Hệ chính (bậc cao nhất), hiện ở chân chân dung */
  badge: IconRef | null;
  view: CompView;
  early: MetaUnit[];
  levelUp: MetaSwap[];
  maxCap: MetaSwap[];
  itemPriority: IconRef[];
  altBuilds: MetaUnit[];
  augmentTypes: string[];
}
export interface CompView {
  id: string;
  kind: "trait" | "smeech" | "ladder" | "unlock" | "meta";
  title: string;
  subtitle: string;
  rarity: 1 | 2 | 3 | null;
  traitId: string | null;
  level: number;
  /** Nhãn nhóm để lọc (tên Tộc/Hệ hoặc số Ấn). */
  filterKey: string;
  units: (ChampMini & {
    items: { icon: string; name: string }[];
    carry: boolean;
    given: boolean;
  })[];
  traits: {
    id: string;
    name: string;
    icon: string;
    count: number;
    style: TraitStyle;
    highlight: boolean;
  }[];
  augments: {
    id: string;
    name: string;
    icon: string;
    description: string;
    rarity: 1 | 2 | 3 | null;
    /** Lý do gợi ý (đường Collab). */
    reason?: string;
  }[];
  emblems: {
    name: string;
    icon: string;
    holder: string;
    holderId: string;
    /** ghi chú khi không ghép được bằng mảnh, hoặc nguồn Ấn */
    recipe: string;
    /** các mảnh ghép (icon); `anyComponent`: cần thêm 1 mảnh bất kỳ */
    parts: { name: string; icon: string }[];
    anyComponent?: boolean;
  }[];
  /** 3–4 tướng chủ lực cần đề xuất trang bị: chủ lực chính, 2 tướng gây sát thương phụ, đỡ đòn chính. */
  core: string[];
  early: ChampMini[];
  flex: ChampMini[];
  board: {
    rows: number;
    cols: number;
    units: {
      pos: number;
      id: string;
      name: string;
      icon: string;
      cost: number;
      items: { icon: string; name: string }[];
      highlight: boolean;
    }[];
  };
  quest: { text: string; done: boolean } | null;
  /** Tiến trình nhận thưởng theo mốc (Lõi Thứ Hạng Tộc Hệ). */
  milestones?: { value: number; reached: boolean; next: boolean }[];
  /** Lộ trình theo cấp (Lõi Thứ Hạng Tộc Hệ): chọn cấp nào thì hiển thị đội hình cấp đó. */
  path?: LadderStage[];
  /** Bước hiển thị mặc định trong lộ trình. */
  defaultStage?: number;
  /** Tướng mang Collab trong trận (tab Collab). */
  collab?: string[];
  collabIcon?: string;
  /** Ảnh tướng cần mở khóa (tab Tướng mở khóa). */
  targetIcon?: string;
  /** Chân dung chủ lực chính thay cho icon Lõi ở đầu thẻ (đội hình meta). */
  lead?: { id: string; name: string; icon: string; cost: number };
  status: { text: string; ok: boolean } | null;
  href: string;
}

const SPATULA = "DA_Component_Spatula";
const PAN = "DA_Component_FryingPan";

/** Bộ dựng dữ liệu hiển thị dùng chung cho server (dữ liệu tĩnh) và client (đội hình tính theo tổ hợp Ấn). */
export function compViewKit(set: SetData, assumptions: CompsData["assumptions"]) {
  const champ = new Map(set.champions.map((c) => [c.id, c]));
  const trait = new Map(set.traits.map((t) => [t.id, t]));
  const item = new Map(set.items.map((i) => [i.id, i]));
  const aug = new Map((set.augments ?? []).map((a) => [a.id, a]));

  const mini = (id: string): ChampMini => {
    const c = champ.get(id)!;
    return {
      id,
      name: c.name,
      icon: thumb(c.icon),
      cost: c.cost,
      locked: !!c.unlock,
    };
  };
  const recipeOf = (itemId: string | null, traitId: string) => {
    const it = itemId ? item.get(itemId) : undefined;
    const part = (id: string) => ({
      name: item.get(id)?.name ?? id,
      icon: item.get(id)?.icon ?? "",
    });
    if (it?.components.length === 2) return { recipe: "", parts: it.components.map(part) };
    if (it)
      return {
        recipe: "Không ghép được, chỉ nhận qua Lõi Nâng Cấp",
        parts: [],
      };
    const kind = trait.get(traitId)?.kind;
    const tool = kind === "origin" ? SPATULA : kind === "class" ? PAN : null;
    return tool && item.has(tool)
      ? { recipe: "", parts: [part(tool)], anyComponent: true }
      : { recipe: "Nhận từ Lõi Nâng Cấp", parts: [] };
  };

  const base = (c: CompBase, highlightTrait: string | null, given: string[] = []) => {
    const itemsOf = (id: string) =>
      c.emblems
        .filter((e) => e.holder === id && e.item)
        .map((e) => ({
          icon: item.get(e.item!)!.icon,
          name: item.get(e.item!)!.name,
        }));
    const units = c.units
      .map((id) => ({
        ...mini(id),
        items: itemsOf(id),
        carry: id === c.carry,
        given: given.includes(id),
      }))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));
    return {
      level: c.level,
      units,
      traits: c.traits.map((t) => {
        const tr = trait.get(t.trait)!;
        return {
          id: t.trait,
          name: tr.name,
          icon: tr.icon,
          count: t.count,
          style: (tr.breakpoints[t.tier - 1]?.style ?? "bronze") as TraitStyle,
          highlight: t.trait === highlightTrait,
        };
      }),
      augments: c.augments
        .map((id) => aug.get(id))
        .filter((a) => !!a)
        .map((a) => ({
          id: a.id,
          name: a.name,
          icon: a.icon,
          description: a.description,
          rarity: a.rarity ?? null,
        })),
      emblems: c.emblems.map((e) => ({
        name: e.item ? (item.get(e.item)?.name ?? `Ấn ${trait.get(e.trait)?.name}`) : `Ấn ${trait.get(e.trait)?.name}`,
        icon: e.item ? (item.get(e.item)?.icon ?? trait.get(e.trait)!.icon) : trait.get(e.trait)!.icon,
        holder: champ.get(e.holder)?.name ?? e.holder,
        holderId: e.holder,
        ...recipeOf(e.item, e.trait),
      })),
      core: [
        ...[...c.units]
          .filter((id) => id !== c.tank)
          .sort(
            (a, b) =>
              Number(b === c.carry) - Number(a === c.carry) ||
              Math.min(champ.get(b)!.cost, 6) - Math.min(champ.get(a)!.cost, 6) ||
              a.localeCompare(b),
          )
          .slice(0, 3),
        ...(c.tank && c.units.includes(c.tank) ? [c.tank] : []),
      ],
      early: c.early.map(mini),
      flex: c.flex.map(mini),
      board: {
        rows: set.boardSize.rows,
        cols: set.boardSize.cols,
        units: Object.entries(c.positions).map(([id, pos]) => ({
          pos,
          id,
          name: champ.get(id)!.name,
          icon: champ.get(id)!.icon,
          cost: champ.get(id)!.cost,
          items: itemsOf(id),
          highlight: id === c.carry,
        })),
      },
      href: builderHref(set, c),
    };
  };

  const need = assumptions.smeechNeed;
  const unlockStage = (c: CompBase, st: PathStep, highlight: string | null): LadderStage => {
    const b = base({ ...c, ...st, level: st.level }, highlight);
    return {
      level: st.level,
      label: st.label,
      badge: st.badge,
      note: st.note,
      milestones: [],
      reached: null,
      add: st.add.map((id) => ({
        ...mini(id),
        alternatives: (st.alternatives[id] ?? []).map(mini),
      })),
      remove: st.remove.map(mini),
      flex: st.flexSlots?.map(mini),
      flexLabel: st.flexLabel,
      emblemHolder: st.emblemHolder ? (champ.get(st.emblemHolder)?.name ?? null) : null,
      view: {
        level: st.level,
        units: b.units,
        traits: b.traits,
        emblems: b.emblems,
        board: b.board,
        core: b.core,
        early: b.early,
        flex: b.flex,
        href: b.href,
        subtitle: `Cấp ${st.level}: kích hoạt ${st.activeNonUnique} Tộc/Hệ không độc nhất`,
        quest: st.note ? { text: st.note, done: false } : null,
        status: {
          text: st.label ?? (st.badge ? `${st.badge} Tộc/Hệ` : `Cấp ${st.level}`),
          ok: true,
        },
      },
    };
  };
  const smeechView = (c: SmeechComp, title: string, subtitle: string): CompView => ({
    id: c.id,
    kind: "smeech",
    title,
    subtitle,
    rarity: null,
    traitId: c.trait ?? null,
    filterKey: c.trait ?? `emblem-${c.emblemCount}`,
    quest: null,
    status: { text: `${c.activeNonUnique}/${need} Tộc/Hệ`, ok: c.unlocks },
    ...base(c, c.trait ?? null),
    path: c.path?.map((st) => unlockStage(c, st, c.trait ?? null)),
    // mặc định mở ở bước mở khóa; các bước trước là đầu và giữa trận
    defaultStage: Math.max(0, c.path?.findIndex((st) => st.label === "Mở khóa") ?? 0),
    targetIcon: assumptions.smeech ? thumb(champ.get(assumptions.smeech)!.icon) : undefined,
  });
  const ladderRecipe = (e: CompView["emblems"][number]) => ({
    ...e,
    recipe: e.parts.length
      ? "Ấn ngẫu nhiên từ Lõi Thứ Hạng Tộc Hệ, hoặc ghép:"
      : "Ấn ngẫu nhiên từ Lõi Thứ Hạng Tộc Hệ",
  });
  const ladderText = (c: LadderComp, count: number) => {
    const reached = c.milestones.filter((m) => m <= count).pop() ?? null;
    const next = c.milestones.find((m) => m > count);
    return {
      reached,
      next,
      quest: {
        text: `${reached ? `Đạt mốc ${reached}` : "Chưa đạt mốc nào"}${next ? `, thiếu ${next - count} Tộc/Hệ để lên mốc ${next}` : " (mốc cao nhất)"}`,
        done: !next,
      },
      status: { text: `Mốc ${reached ?? "–"}`, ok: (reached ?? 0) >= 10 },
    };
  };
  const stage = (c: LadderComp, st: NonNullable<LadderComp["path"]>[number]): LadderStage => {
    const comp = { ...c, ...st, level: st.level };
    const b = base(comp, c.trait);
    const t = ladderText(c, st.activeNonUnique);
    return {
      level: st.level,
      milestones: st.milestones,
      reached: t.reached,
      add: st.add.map((id) => ({
        ...mini(id),
        alternatives: (st.alternatives[id] ?? []).map(mini),
      })),
      remove: st.remove.map(mini),
      emblemHolder: st.emblemHolder ? (champ.get(st.emblemHolder)?.name ?? null) : null,
      view: {
        level: st.level,
        units: b.units,
        traits: b.traits,
        emblems: b.emblems.map(ladderRecipe),
        board: b.board,
        core: b.core,
        early: b.early,
        flex: b.flex,
        href: b.href,
        subtitle: `Cấp ${st.level}: kích hoạt ${st.activeNonUnique} Tộc/Hệ không độc nhất`,
        quest: t.quest,
        status: t.status,
      },
    };
  };
  const fmtNum = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
  const ladderView = (c: LadderComp): CompView => {
    const b = base(c, c.trait);
    const next = c.milestones.find((m) => m > c.activeNonUnique);
    return {
      id: c.id,
      kind: "ladder",
      title: `Ấn ${trait.get(c.trait)?.name ?? c.trait}: ${c.mode === "jazz" ? "tối ưu Jazz" : "mốc cao"}`,
      subtitle:
        `Cấp ${c.level}: kích hoạt ${c.activeNonUnique} Tộc/Hệ không độc nhất` +
        (c.jazz
          ? `, ${c.jazz.count} Jazz: cả đội +${fmtNum(c.jazz.hp)}% Máu, +${fmtNum(c.jazz.amp)}% Khuếch Đại Sát Thương`
          : ""),
      rarity: c.rarity,
      traitId: c.trait,
      filterKey: `ladder-${c.level}`,
      quest: {
        text: `Đạt mốc ${c.reached ?? "–"}${next ? `, thiếu ${next - c.activeNonUnique} Tộc/Hệ để lên mốc ${next} (cần thêm Ấn hoặc lên cấp)` : " (mốc cao nhất)"}`,
        done: !next,
      },
      status: { text: `Mốc ${c.reached ?? "–"}`, ok: (c.reached ?? 0) >= 10 },
      milestones: c.milestones.map((m) => ({
        value: m,
        reached: m <= c.activeNonUnique,
        next: m === next,
      })),
      path: (c.path ?? []).map((st) => stage(c, st)),
      ...b,
      emblems: b.emblems.map((e) => ({
        ...e,
        recipe: e.parts.length
          ? "Ấn ngẫu nhiên từ Lõi Thứ Hạng Tộc Hệ, hoặc ghép:"
          : "Ấn ngẫu nhiên từ Lõi Thứ Hạng Tộc Hệ",
      })),
    };
  };
  const DIFFICULTY: Record<string, string> = {
    EASY: "Dễ chơi",
    MEDIUM: "Trung bình",
    HARD: "Khó chơi",
  };
  const metaView = (m: MetaComp): CompView => {
    const b = base(m, null);
    const itemView = (ids: string[]) =>
      ids
        .map((i) => item.get(i))
        .filter((i) => !!i)
        .map((i) => ({ icon: i.icon, name: i.name.trim() }));
    const first = new Map<string, MetaComp["board"][number]>();
    for (const u of m.board) if (!first.has(u.id)) first.set(u.id, u);
    return {
      id: m.id,
      kind: "meta",
      title: m.title,
      subtitle: [m.style, m.difficulty ? DIFFICULTY[m.difficulty] : null, `${m.activeNonUnique} Tộc/Hệ`]
        .filter(Boolean)
        .join(" · "),
      rarity: null,
      traitId: null,
      filterKey: m.tier,
      quest: null,
      status: { text: `Hạng ${m.tier}`, ok: m.tier === "S" },
      ...b,
      units: b.units.map((u) => ({
        ...u,
        items: itemView(first.get(u.id)?.items ?? []),
      })),
      board: {
        ...b.board,
        units: m.board.map((u) => {
          const c = champ.get(u.id)!;
          return {
            pos: u.pos,
            id: u.id,
            name: c.name,
            icon: c.icon,
            cost: c.cost,
            items: itemView(u.items),
            highlight: u.id === m.carry,
          };
        }),
      },
      // trang bị đã có sẵn theo meta, không gắn thêm bộ đề xuất
      core: [],
      lead: m.carry && champ.has(m.carry) ? mini(m.carry) : undefined,
    };
  };
  /** Thẻ tier list cho trang Meta: CompView + phần chi tiết riêng (đầu trận, thay thế, trang bị ưu tiên...). */
  const metaCard = (m: MetaComp): MetaCard => {
    const view = metaView(m);
    const itemView = (ids: string[]) =>
      ids
        .map((i) => item.get(i))
        .filter((i) => !!i)
        .map((i) => ({ icon: i.icon, name: i.name.trim() }));
    const has = (id: string) => champ.has(id);
    const unit = (u: { id: string; stars: number; items: string[] }) => ({
      ...mini(u.id),
      stars: u.stars,
      items: itemView(u.items),
    });
    const swap = (s: { id: string; replaces: string[]; level: string | null }) => ({
      unit: mini(s.id),
      replaces: s.replaces.filter(has).map(mini),
      level: s.level,
    });
    // tộc/hệ chính: bậc kích hoạt cao nhất, không tính tộc độc nhất
    const main = [...m.traits]
      .filter((t) => (trait.get(t.trait)?.breakpoints.length ?? 0) > 1)
      .sort((a, b) => b.tier - a.tier || b.count - a.count)[0];
    const mt = main ? trait.get(main.trait) : undefined;
    return {
      id: m.id,
      tier: m.tier,
      title: m.title,
      style: m.style,
      difficulty: m.difficulty ? DIFFICULTY[m.difficulty] : null,
      lead: m.carry && has(m.carry) ? mini(m.carry) : null,
      badge: mt ? { icon: mt.icon, name: mt.name } : null,
      view,
      early: (m.earlyBoard ?? []).filter((u) => has(u.id)).map(unit),
      levelUp: (m.levelUp ?? []).filter((s) => has(s.id)).map(swap),
      maxCap: (m.maxCap ?? []).filter((s) => has(s.id)).map(swap),
      itemPriority: itemView(m.itemPriority ?? []),
      altBuilds: (m.altBuilds ?? []).filter((u) => has(u.id)).map(unit),
      augmentTypes: m.augmentTypes ?? [],
    };
  };
  /** Collab → Smeech → Sona: dựng trên trình duyệt khi người chơi chọn nhóm (dữ liệu hiển thị lớn). */
  /** Loại đồ theo vai trò: phép đánh xa, vật lý đánh xa, đấu sĩ vật lý (giống fitsDmg trong comp-engine). */
  const dmgOf = (role: string) =>
    role === "Đấu Sĩ Vật Lý"
      ? "bruiser"
      : /Hỗn Hợp/.test(role) || (role.endsWith("Phép") && !/Đấu Sĩ|Đỡ Đòn/.test(role))
        ? "ap"
        : role.endsWith("Vật Lý") && !/Đấu Sĩ|Đỡ Đòn/.test(role)
          ? "ad"
          : null;
  const KIND = { ap: "phép", ad: "vật lý đánh xa", bruiser: "đấu sĩ vật lý" } as const;
  /** Gợi ý chọn Lõi cho đường Collab: tướng giữ đồ, Ấn cho đủ 9 Tộc/Hệ, Jazz, Tộc/Hệ của chủ lực. */
  const collabAugments = (c: CollabComp, unlock: PathStep | undefined) => {
    const all = set.augments ?? [];
    const out: { id: string; reason: string }[] = [];
    const add = (id: string, reason: string) => !out.some((o) => o.id === id) && out.push({ id, reason });
    const dmg = c.dmg ?? null;
    const route = new Set(c.path.filter((st) => st.level <= 8).flatMap((st) => st.units));
    const c9 = unlock?.carry ? champ.get(unlock.carry) : undefined;
    // 1. Lõi tướng đổi vai trò thành đúng loại đồ của đường: tướng đó giữ đồ hộ chủ lực cấp 9
    if (dmg)
      for (const a of all.filter((a) => a.group === "hero")) {
        const role = /trở thành (?:một )?(.+?(?:Phép|Vật Lý))/.exec(a.description)?.[1] ?? "";
        const hid = a.id.replace(/_HeroAugment$/, "");
        const h = champ.get(hid);
        if (!h || dmgOf(role) !== dmg) continue;
        add(
          a.id,
          `${h.name} thành ${role}: giữ đồ ${KIND[dmg]} hộ${c9 && c9.id !== hid ? `, cấp 9 chuyển cho ${c9.name}` : ""}${
            route.has(hid) ? ` (${h.name} có sẵn trong lộ trình)` : ""
          }.`,
        );
      }
    // 2. Ấn ngẫu nhiên: thêm Tộc/Hệ, mở khóa Smeech (9 Tộc/Hệ) sớm hơn; Thứ Hạng Tộc Hệ hợp exodia
    const ladder = all.find((a) => /TraitLadder$/.test(a.id));
    if (ladder) add(ladder.id, "Đội hình nhiều Tộc/Hệ (exodia) kích mốc liên tục, kèm 1 Ấn để tiến tới 9 Tộc/Hệ.");
    for (const a of all
      .filter((a) => a.group === "emblem" && !/Plus$/.test(a.id))
      .sort((x, y) => (y.emblems ?? 0) - (x.emblems ?? 0) || (y.rarity ?? 0) - (x.rarity ?? 0))
      .slice(0, 3))
      add(a.id, `${a.emblems ?? 1} Ấn ngẫu nhiên: thêm Tộc/Hệ để đủ 9 Tộc/Hệ mở khóa Smeech sớm hơn.`);
    // 3. Jazz: lên mốc cao hơn, buff cả đội theo số Tộc/Hệ
    for (const a of all.filter((a) => a.trait === "DA_Jazz19"))
      add(
        a.id,
        a.tier
          ? "Thêm 1 Ấn Jazz: Jazz lên mốc cao hơn, cả đội nhận thêm Máu và Khuếch Đại Sát Thương theo số Tộc/Hệ."
          : "Tăng hiệu ứng Jazz của 2 tướng Jazz giữ từ đầu trận.",
      );
    // 4. Tộc/Hệ của chủ lực cấp 9 (Vòng Tròn, Vương Miện)
    const before = out.length;
    if (c9 && unlock)
      for (const t of c9.traits) {
        if (out.length - before >= 2) break;
        if (t === "DA_Jazz19" || t === "DA_Collab19" || !unlock.active.includes(t)) continue;
        for (const a of all.filter((a) => a.trait === t && (a.tier === "circlet" || a.tier === "crown")))
          add(a.id, `Tộc/Hệ ${trait.get(t)?.name ?? t} của ${c9.name}: đặt Ấn lên tướng khác để lên mốc cao hơn.`);
      }
    return out
      .map((o) => ({ o, a: aug.get(o.id)! }))
      .filter((x) => x.a)
      .map(({ o, a }) => ({
        id: a.id,
        name: a.name,
        icon: a.icon,
        description: a.description,
        rarity: a.rarity ?? null,
        reason: o.reason,
      }));
  };
  const collabView = (c: CollabComp): CompView => {
    const sona = champ.get(c.target);
    const b = base(c, c.focus);
    const names = c.group.map((id) => champ.get(id)?.name ?? id);
    return {
      id: c.id,
      kind: "unlock",
      title: `Nhóm ${c.groupIndex}${
        c.carryUnit
          ? `, chủ lực ${champ.get(c.carryUnit)?.name ?? c.carryUnit}`
          : c.dmg
            ? `, ${c.dmg === "ap" ? "đồ phép" : c.dmg === "bruiser" ? "đồ đấu sĩ vật lý" : "đồ vật lý đánh xa"}`
            : ""
      }: Smeech rồi Sona`,
      subtitle: `Collab: ${names.join(", ")}`,
      rarity: null,
      traitId: c.focus,
      filterKey: `collab-${c.groupIndex}`,
      quest: null,
      status: null,
      ...b,
      augments: collabAugments(
        c,
        c.path.find((st) => st.label === "Mở khóa"),
      ),
      // Sona luôn mang Collab
      collab: [...c.group, c.target],
      collabIcon: trait.get("DA_Collab19")?.icon,
      path: c.path.map((st) => unlockStage(c, st, c.focus)),
      // mặc định mở ở bàn cấp 7 (giai đoạn 1)
      defaultStage: Math.max(
        0,
        c.path.findIndex((st) => st.level === 7),
      ),
      targetIcon: sona ? thumb(sona.icon) : undefined,
    };
  };
  return {
    champ,
    trait,
    aug,
    mini,
    base,
    unlockStage,
    smeechView,
    ladderView,
    collabView,
    metaView,
    metaCard,
  };
}

export function buildCompViews(set: SetData, data: CompsData) {
  const { champ, trait, aug, mini, base, unlockStage, smeechView, ladderView } = compViewKit(set, data.assumptions);
  const traitViews: CompView[] = data.traitComps.map((c) => {
    const a = aug.get(c.augment)!;
    const tName = trait.get(c.trait)!.name;
    return {
      id: c.id,
      kind: "trait",
      title: a.name,
      subtitle: c.target
        ? `Đạt mốc ${c.target} ${tName} (các mốc ${c.breakpoints.join(", ")})`
        : `Chưa đạt mốc ${tName} (các mốc ${c.breakpoints.join(", ")})`,
      rarity: c.rarity,
      traitId: c.trait,
      filterKey: c.trait,
      quest: c.quest
        ? {
            text: `Nhiệm vụ: đạt ${c.quest.target} ${c.trait === "DA_KDA19" ? "cấp sao" : ""} ${tName}`.replace(
              /\s+/g,
              " ",
            ),
            done: c.quest.done,
          }
        : null,
      status: null,
      ...base(c, c.trait, c.given),
    };
  });

  const smeechViews = data.smeechComps.map((c) =>
    smeechView(
      c,
      c.emblemCount === 0 ? "Không cần Ấn" : `Với ${c.emblemCount} Ấn`,
      c.emblemCount === 0 ? "Dùng được với mọi Lõi" : `Lõi cho ${c.emblemCount} Ấn ngẫu nhiên`,
    ),
  );
  const smeechTraitViews = data.smeechByTrait.map((c) =>
    smeechView(c, `Ấn ${trait.get(c.trait!)!.name}`, "1 Ấn từ Lõi Tộc/Hệ, Lõi Ấn ngẫu nhiên hoặc ghép"),
  );
  const ladderViews: CompView[] = (data.ladderComps ?? []).map(ladderView);
  const unlockViews: CompView[] = (data.unlockComps ?? []).map((c) => {
    const t = champ.get(c.target)!;
    const b = base(c, c.focus);
    return {
      id: c.id,
      kind: "unlock",
      title: c.focus ? `${t.name}: ${trait.get(c.focus)?.name ?? c.focus}` : `${t.name}: bàn mạnh nhất`,
      subtitle: t.unlock?.condition ?? "",
      rarity: null,
      traitId: c.focus,
      filterKey: c.target,
      quest: null,
      status: null,
      ...b,
      path: c.path.map((st) => unlockStage(c, st, c.focus)),
      defaultStage: c.path.length - 1,
      targetIcon: thumb(t.icon),
    };
  });
  // mỗi nhóm có thể có hai đội hình (đồ phép, đồ vật lý): chỉ lấy một dòng cho bộ chọn nhóm
  const collabGroups = (data.collabComps ?? [])
    .filter((c, i, all) => all.findIndex((x) => x.groupIndex === c.groupIndex) === i)
    .map((c) => ({
      index: c.groupIndex,
      id: `collab-${c.groupIndex}`,
      // tướng Collab 4–5 vàng có hướng chủ lực riêng
      carries: (data.collabComps ?? [])
        .filter((x) => x.groupIndex === c.groupIndex && x.carryUnit)
        .map((x) => mini(x.carryUnit!)),
      champions: c.group.map(mini).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi")),
    }));
  return {
    traitViews,
    smeechViews,
    smeechTraitViews,
    ladderViews,
    unlockViews,
    collabGroups,
  };
}

/** Liên kết mở đội hình trong Xếp đội hình, giữ vị trí bàn cờ mẫu và Ấn đã gắn. */
export function builderHref(set: SetData, comp: CompBase): string {
  const units: Unit[] = comp.units.map((id) => ({
    champion: id,
    pos: comp.positions[id],
    stars: 2,
    items: comp.emblems.filter((e) => e.holder === id && e.item).map((e) => e.item!),
  }));
  return `/builder?set=${set.setId}&code=${encodeBoard(units)}`;
}
