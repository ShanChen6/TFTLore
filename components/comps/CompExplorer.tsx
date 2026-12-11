"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createEngine, withCollab } from "@/lib/comp-engine.mjs";
import { usePlan, usePrewarm, type PlanInput } from "./usePlan";
import {
  compViewKit,
  type ChampMini,
  type CompsData,
  type CompView,
  type CollabComp,
  type LadderComp,
  type LadderStage,
  type SmeechComp,
} from "@/lib/comp-views";
import type { SetData } from "@/lib/types";
import { RARITY, TRAIT_STYLE } from "@/lib/ui";
import Chip from "../ui/Chip";
import HexPortrait from "../ui/HexPortrait";
import RarityBadge from "../ui/RarityBadge";
import SearchInput from "../ui/SearchInput";
import MiniBoard from "../ui/MiniBoard";
import type { ChampInfo } from "@/lib/champ-info";
import { ChampHover, ChampHoverProvider, useChampInfo } from "./ChampHover";
import Pagination from "../ui/Pagination";
import Segmented from "../ui/Segmented";
import { FilterPanel } from "../ui/FilterPanel";
import MultiSelect, { type MultiSelectProps } from "../ui/MultiSelect";
import Select from "../ui/Select";
import {
  IconArrowRight,
  IconAugEmblem,
  IconBuilder,
  IconChevronDown,
  IconClose,
  IconComps,
  IconLock,
} from "../ui/icons";

type Tab = "trait" | "ladder" | "smeech" | "collab";
type RarityFilter = "all" | "1" | "2" | "3";
const PER_PAGE = 10;
export interface LazyComps {
  /** Đường dẫn gốc, vd. /api/sets/19/comps */
  base: string;
  counts: { ladder: number; smeechTrait: number; collab: number };
  /** Ấn có đội hình (id Tộc/Hệ → icon Ấn) cho nút chọn Ấn ban đầu. */
  emblems: { ladder: Record<string, string>; smeech: Record<string, string> };
  /** Collab có các hướng đồ (phép / vật lý / đấu sĩ). */
  collabDmg: boolean;
}

// Mỗi phần chỉ tải một lần cho cả trang (đổi tab qua lại không tải lại).
const partCache = new Map<string, Promise<unknown[]>>();
function useLazyPart<T>(base: string, part: string, need: boolean): T[] {
  const url = `${base}/${part}`;
  const [data, setData] = useState<{ url: string; list: T[] } | null>(null);
  const [want, setWant] = useState(false);
  if (need && !want) setWant(true);
  useEffect(() => {
    if (!want) return;
    let live = true;
    let p = partCache.get(url);
    if (!p) {
      p = fetch(url).then((r) => (r.ok ? r.json() : []));
      p.catch(() => partCache.delete(url));
      partCache.set(url, p);
    }
    p.then((list) => live && setData({ url, list: list as T[] })).catch(() => {});
    return () => {
      live = false;
    };
  }, [url, want]);
  return data?.url === url ? data.list : EMPTY;
}
const EMPTY: never[] = [];

/** Số Ấn tối đa chọn cùng lúc (Lõi cho tối đa 3 Ấn ngẫu nhiên). */
const MAX_EMBLEMS = 3;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function CompExplorer({
  traitViews,
  smeechViews,
  lazy,
  unlockViews,
  unlockTargets,
  collabGroups = [],
  traitFilters,
  smeechIcon,
  planner,
  champInfo = {},
}: {
  traitViews: CompView[];
  smeechViews: CompView[];
  /**
   * Ba phần nặng (Thứ Hạng Tộc Hệ, Smeech theo Ấn, Collab → Smeech → Sona; vài MB) tải riêng từ `base`/<phần>
   * khi mở đúng tab. Trang chỉ mang số lượng và danh sách Ấn để dựng nút chọn ngay.
   */
  lazy: LazyComps;
  unlockViews: CompView[];
  collabGroups?: { index: number; id: string; champions: ChampMini[]; carries?: ChampMini[] }[];
  unlockTargets: {
    id: string;
    name: string;
    icon: string;
    condition: string;
  }[];
  traitFilters: { id: string; name: string; icon: string }[];
  smeechIcon: string | null;
  /** Dữ liệu để tự tính đội hình cho tổ hợp nhiều Ấn trên trình duyệt. */
  planner?: { set: SetData; assumptions: CompsData["assumptions"] } | null;
  /** Thông tin tướng cho thẻ hover và đề xuất trang bị. */
  champInfo?: Record<string, ChampInfo>;
}) {
  const [tab, setTab] = useState<Tab>("trait");
  const ladderViews = useLazyPart<CompView>(lazy.base, "ladder", tab === "ladder");
  const smeechTraitViews = useLazyPart<CompView>(lazy.base, "smeech-trait", tab === "smeech");
  const collabComps = useLazyPart<CollabComp>(lazy.base, "collab", tab === "collab");
  const [rarity, setRarity] = useState<RarityFilter>("all");
  const [trait, setTrait] = useState<string>("all");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<"10" | "9">("10");
  const [target, setTarget] = useState<string>(unlockTargets[0]?.id ?? "");
  const isSmeech = target === unlockTargets[0]?.id && smeechViews.length > 0;
  const targetInfo = unlockTargets.find((t) => t.id === target);
  // trang hiện tại gắn với bộ lọc: đổi bộ lọc thì tự về trang 1
  const [collabSel, setCollabSelState] = useState<string | null>(null);
  // ghi nhớ nhóm Collab của trận (mỗi trận một nhóm): mở lại trang giữa trận vẫn còn, hết hạn sau 2 giờ
  const COLLAB_KEY = "tftlore-collab-group";
  const setCollabSel = (id: string | null) => {
    setCollabSelState(id);
    try {
      if (id) localStorage.setItem(COLLAB_KEY, JSON.stringify({ id, at: Date.now() }));
      else localStorage.removeItem(COLLAB_KEY);
    } catch {}
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLLAB_KEY) ?? "null") as { id: string; at: number } | null;
      if (saved && Date.now() - saved.at < 2 * 3600_000 && collabGroups.some((g) => g.id === saved.id))
        setCollabSelState(saved.id);
    } catch {}
    // chỉ đọc một lần khi mở trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // hướng: "ap" | "ad" | "carry-<id tướng>"
  const [collabDmg, setCollabDmg] = useState<string>("ap");
  // tướng chủ lực Collab của nhóm đang chọn; đổi sang nhóm không có tướng đó thì hiển thị hướng đồ phép
  const groupCarries = collabGroups.find((g) => g.id === collabSel)?.carries ?? [];
  const collabMode =
    collabDmg.startsWith("carry-") && !groupCarries.some((c) => `carry-${c.id}` === collabDmg) ? "ap" : collabDmg;
  const filterKey = [tab, rarity, trait, q, level, target].join("|");
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const top = useRef<HTMLParagraphElement>(null);
  const setPage = (p: number) => {
    setPageState({ key: filterKey, page: p });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const [open, setOpen] = useState<string | null>(traitViews[0]?.id ?? null);
  // Lõi cho Ấn ngẫu nhiên (Thứ Hạng Tộc Hệ, Smeech): chọn Ấn ban đầu (một hoặc nhiều) rồi xem đội hình theo lộ trình.
  // null = chưa chọn, [] = không có Ấn (chỉ Smeech).
  const [sel, setSel] = useState<string[] | null>(null);
  const [closed, setClosed] = useState<string | null>(null);
  const picker = tab === "ladder" || (tab === "smeech" && isSmeech);
  const emblemOptions = useMemo(() => {
    if (!picker && tab !== "collab") return [];
    const icons = tab === "ladder" ? lazy.emblems.ladder : lazy.emblems.smeech;
    return traitFilters
      .filter((t) => t.id in icons)
      .map((t) => ({ id: t.id, name: t.name, icon: icons[t.id] || t.icon }));
  }, [picker, tab, lazy.emblems, traitFilters]);
  // Collab: Ấn đang có (0–3 Ấn ngẫu nhiên), tính lộ trình trên trình duyệt
  const [collabEm, setCollabEm] = useState<string[]>([]);
  const collabBase = useMemo(
    () =>
      tab !== "collab" || !collabSel
        ? null
        : (collabComps.find((x) => x.id === `${collabSel}-${collabDmg}`) ??
          collabComps.find((x) => x.id === `${collabSel}-ap`) ??
          collabComps.find((x) => x.id === collabSel) ??
          null),
    [tab, collabSel, collabDmg, collabComps],
  );
  const allowNone = tab === "smeech" && smeechViews.some((v) => v.id === "smeech-0");
  const picked = useMemo(() => {
    if (!picker || sel === null) return null;
    if (!sel.length) return allowNone ? sel : null;
    const ok = sel.filter((id) => emblemOptions.some((o) => o.id === id));
    return ok.length ? ok : null;
  }, [picker, sel, allowNone, emblemOptions]);

  // Smeech: người chơi chọn tướng đang có (có hoặc không có Ấn), lõi mở khóa được dựng quanh các tướng đó (tính trên trình duyệt)
  const [keep, setKeep] = useState<string[]>([]);
  const keepOn = tab === "smeech" && isSmeech && picked !== null;
  const keepTraits = useMemo(() => (keepOn && picked ? [...picked].sort() : []), [keepOn, picked]);
  const keepKey = keepOn && keep.length ? `smeech|keep|${keepTraits.join("+")}|${[...keep].sort().join("+")}` : null;
  const keepInput = useMemo<PlanInput | null>(
    () => (keep.length ? { kind: "smeech", traits: keepTraits, level: 9, units: keep } : null),
    [keep, keepTraits],
  );

  // Tổ hợp từ 2 Ấn (Thứ Hạng, Smeech) và Collab có Ấn: tính trong Web Worker (lib/comp-engine.mjs).
  // usePlan: kết quả tìm nhanh hiện ngay, kết quả tìm kỹ thay vào sau và được lưu lại trong trình duyệt.
  const comboKey = !keepKey && picked && picked.length > 1 ? `${tab}|${level}|${[...picked].sort().join("+")}` : null;
  const kit = useMemo(() => (planner ? compViewKit(planner.set, planner.assumptions) : null), [planner]);
  const comboTraits = useMemo(() => (comboKey && picked ? [...picked].sort() : null), [comboKey, picked]);
  const comboInput = useMemo<PlanInput | null>(
    () =>
      comboTraits ? { kind: tab === "ladder" ? "ladder" : "smeech", traits: comboTraits, level: Number(level) } : null,
    [comboTraits, tab, level],
  );
  const combo = usePlan(comboKey, comboInput, planner?.set ?? null);
  const comboViews = useMemo(() => {
    if (!combo.comps || !comboTraits || !kit || !planner) return null;
    const traits = comboTraits;
    const names = traits.map((id) => emblemOptions.find((o) => o.id === id)?.name ?? id);
    const id = `combo-${comboKey}`;
    if (comboInput?.kind === "smeech") {
      const augments = (planner.set.augments ?? [])
        .filter((a) => a.group === "emblem" && a.emblems === traits.length)
        .map((a) => a.id);
      return [
        kit.smeechView(
          { ...(combo.comps[0] as unknown as SmeechComp), id, augments },
          `Ấn ${names.join(" + ")}`,
          `${traits.length} Ấn từ Lõi Ấn ngẫu nhiên, Lõi Tộc/Hệ hoặc ghép`,
        ),
      ];
    }
    const ladder = (planner.set.augments ?? []).find((a) => /TraitLadder$/.test(a.id));
    return combo.comps.map((raw, i) => {
      const c = raw as unknown as LadderComp;
      return {
        ...kit.ladderView({
          ...c,
          id: `${id}-${i}`,
          augment: ladder?.id ?? "",
          augments: ladder ? [ladder.id] : [],
          rarity: ladder?.rarity ?? null,
        }),
        title: `Ấn ${names.join(" + ")}: ${c.mode === "jazz" ? "tối ưu Jazz" : "mốc cao"}`,
      };
    });
  }, [combo.comps, comboTraits, comboInput, comboKey, kit, planner, emblemOptions]);

  const keepPlan = usePlan(keepKey, keepKey ? keepInput : null, planner?.set ?? null);
  const keepNames = keep
    .map((id) => planner?.set.champions.find((c) => c.id === id)?.name)
    .filter(Boolean)
    .join(", ");
  const keepView = useMemo(() => {
    if (!keepKey || !keepPlan.comps || !kit || !keepNames) return null;
    const em = keepTraits.map((id) => emblemOptions.find((o) => o.id === id)?.name ?? id);
    const one = keepTraits.length === 1 ? keepTraits[0] : undefined;
    const augments =
      em.length > 1
        ? (planner?.set.augments ?? []).filter((a) => a.group === "emblem" && a.emblems === em.length).map((a) => a.id)
        : [];
    const v = kit.smeechView(
      {
        ...(keepPlan.comps[0] as unknown as SmeechComp),
        id: `keep-${keepTraits.join("+")}-${keep.join("+")}`,
        trait: one,
        augments,
      },
      em.length ? `Ấn ${em.join(" + ")}: dựng quanh ${keepNames}` : `Không cần Ấn: dựng quanh ${keepNames}`,
      `Lõi mở khóa giữ các tướng bạn đang có: ${keepNames}`,
    );
    // 1 Ấn: Lõi Tộc/Hệ của đúng Ấn đó, lấy từ đội hình có sẵn (dữ liệu Lõi Tộc/Hệ không có trong bộ tính trên trình duyệt)
    const base = one ? smeechTraitViews.find((x) => x.traitId === one) : undefined;
    return base ? { ...v, augments: base.augments } : v;
  }, [keepKey, keepPlan.comps, kit, keepNames, keep, keepTraits, emblemOptions, planner, smeechTraitViews]);

  const collabTraits = useMemo(() => [...collabEm].sort(), [collabEm]);
  const collabKey = collabBase && collabTraits.length ? `collab|${collabBase.id}|${collabTraits.join("+")}` : null;
  const collabInput = useMemo<PlanInput | null>(
    () =>
      collabBase && collabTraits.length
        ? {
            kind: "collab",
            traits: collabTraits,
            level: 10,
            group: collabBase.group,
            dmg: collabBase.dmg ?? null,
            carry: collabBase.carryUnit ?? null,
          }
        : null,
    [collabBase, collabTraits],
  );
  const collabPlan = usePlan(collabKey, collabInput, planner?.set ?? null);
  const collabEmView = useMemo(() => {
    if (!collabPlan.comps || !collabBase || !kit) return null;
    const names = collabTraits.map((id) => emblemOptions.find((o) => o.id === id)?.name ?? id);
    const raw = collabPlan.comps[0] as unknown as CollabComp;
    const v = kit.collabView({
      ...raw,
      id: `${collabBase.id}-e-${collabTraits.join("+")}`,
      groupIndex: collabBase.groupIndex,
      target: collabBase.target,
      focus: collabBase.focus,
      // Lõi gợi ý theo đội hình của lộ trình gốc (cùng nhóm, cùng hướng đồ)
      augments: collabBase.augments,
      augmentTips: collabBase.augmentTips,
    });
    return { ...v, title: `${v.title}, có Ấn ${names.join(" + ")}` };
  }, [collabPlan.comps, collabBase, collabTraits, kit, emblemOptions]);
  // Xem trước tức thì trong lúc tìm: đeo Ấn lên lộ trình có sẵn (không tìm kiếm, vài mili giây)
  const collabPreview = useMemo(() => {
    if (!collabKey || collabPlan.comps || !collabBase || !kit || !planner) return null;
    const engine = createEngine(withCollab(planner.set, collabBase.group));
    const c = engine.previewEmblems(collabBase, collabTraits) as unknown as CollabComp;
    const v = kit.collabView({ ...collabBase, ...c, id: `${collabBase.id}-preview` });
    const names = collabTraits.map((id) => emblemOptions.find((o) => o.id === id)?.name ?? id);
    return { ...v, title: `${v.title}, có Ấn ${names.join(" + ")}` };
  }, [collabKey, collabPlan.comps, collabBase, collabTraits, kit, planner, emblemOptions]);
  usePrewarm(planner?.set ?? null, picker || tab === "collab", tab === "collab" ? collabBase?.group : undefined);
  const pending = tab === "collab" ? !!collabPreview : keepKey ? !keepView : !!comboKey && !comboViews;
  const refining = tab === "collab" ? collabPlan.refining : keepKey ? keepPlan.refining : combo.refining;

  const list = useMemo(() => {
    if (tab === "collab") {
      if (collabKey) return collabEmView ? [collabEmView] : collabPreview ? [collabPreview] : [];
      // nhóm mới không có tướng chủ lực đang chọn → quay về hướng đồ phép
      const c =
        collabComps.find((x) => x.id === `${collabSel}-${collabDmg}`) ??
        collabComps.find((x) => x.id === `${collabSel}-ap`) ??
        collabComps.find((x) => x.id === collabSel);
      return c && kit ? [kit.collabView(c)] : [];
    }
    if (picker) {
      if (!picked) return [];
      // đang tính tổ hợp: tạm hiện đội hình có sẵn của Ấn đầu tiên (mờ đi, có dòng trạng thái)
      if (comboKey && comboViews) return comboViews;
      // có Ấn + tướng đang có: chỉ hiện lõi dựng quanh các tướng đó
      if (picked.length && keepKey) return keepView ? [keepView] : [];
      if (tab === "ladder") return ladderViews.filter((v) => v.level === Number(level) && v.traitId === picked[0]);
      // đang dựng lõi quanh tướng đã chọn: giữ nguyên đội hình đang xem (xem `shown`) tới khi có kết quả
      if (!picked.length && keepKey && !keepView) return [];
      return !picked.length
        ? [
            ...(keepKey && keepView ? [keepView] : []),
            ...smeechViews.filter(
              (v) =>
                (v.id === "smeech-0" || v.id.startsWith("smeech-0-alt")) &&
                (!keepKey || keep.every((id) => v.units.some((u) => u.id === id))),
            ),
          ]
        : smeechTraitViews.filter((v) => v.traitId === picked[0]);
    }
    const nq = norm(q.trim());
    const match = (v: CompView) =>
      (trait === "all" || v.traitId === trait) &&
      (!nq ||
        norm([v.title, v.subtitle, ...v.units.map((u) => u.name), ...v.traits.map((t) => t.name)].join(" ")).includes(
          nq,
        ));
    if (tab === "trait") return traitViews.filter((v) => (rarity === "all" || String(v.rarity) === rarity) && match(v));
    return unlockViews.filter((v) => v.filterKey === target && match(v));
  }, [
    picker,
    picked,
    comboKey,
    comboViews,
    collabEmView,
    collabPreview,
    tab,
    rarity,
    trait,
    q,
    level,
    traitViews,
    smeechViews,
    smeechTraitViews,
    ladderViews,
    unlockViews,
    target,
    collabComps,
    collabSel,
    collabDmg,
    collabKey,
    kit,
    keep,
    keepKey,
    keepView,
  ]);

  // ---- Bộ chọn nằm ngay trong khung đề xuất (Thứ Hạng Tộc Hệ, Smeech, Collab): đổi Ấn, cấp, nhóm không cần cuộn lên
  const [emblemOpen, setEmblemOpen] = useState(false);
  const [champOpen, setChampOpen] = useState(false);
  const [showAllGroups, setShowAllGroups] = useState(false);
  // tướng mang Collab đang thấy trong shop: lọc dần 40 nhóm, còn 1 nhóm thì tự chọn
  const [collabChamps, setCollabChamps] = useState<string[]>([]);
  const collabAll = useMemo(() => {
    const m = new Map<string, ChampMini>();
    for (const g of collabGroups) for (const c of g.champions) m.set(c.id, c);
    return [...m.values()].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));
  }, [collabGroups]);
  const groupHas = (g: (typeof collabGroups)[number], ids: string[]) =>
    ids.every((id) => g.champions.some((c) => c.id === id));
  const collabMatches = collabGroups.filter((g) => groupHas(g, collabChamps));
  const collabPossible = new Set(collabMatches.flatMap((g) => g.champions.map((c) => c.id)));
  const onCollabChamps = (ids: string[]) => {
    setCollabChamps(ids);
    const left = collabGroups.filter((g) => groupHas(g, ids));
    if (ids.length && left.length === 1) {
      setCollabSel(left[0].id);
      setChampOpen(false);
    }
  };
  const chosenGroup = collabGroups.find((g) => g.id === collabSel);
  const groupLabel = (g: (typeof collabGroups)[number]) =>
    `Nhóm ${g.index}: ${g.champions.map((c) => c.name).join(", ")}`;

  const emblemSelect = (value: string[], onChange: (ids: string[]) => void, extra?: Partial<MultiSelectProps>) => (
    <MultiSelect
      label={tab === "collab" ? "Ấn đang có" : "Ấn ban đầu"}
      prefix="Ấn"
      placeholder={tab === "collab" ? "Chưa có" : "Chưa chọn"}
      options={emblemOptions.map((o) => ({ value: o.id, label: o.name, icon: o.icon }))}
      value={value}
      onChange={onChange}
      max={MAX_EMBLEMS}
      search
      deferred
      chips
      chipNoun="Ấn"
      className="w-full sm:w-auto sm:min-w-52"
      {...extra}
    />
  );

  // Đang tính mà chưa có gì để hiện: giữ đội hình đang xem (mờ đi) thay vì thay bằng khung trống, tránh nhảy giao diện
  const stale = useRef<CompView[]>([]);
  const waiting = list.length === 0 && pending && stale.current.length > 0;
  const shown = waiting ? stale.current : list;
  useEffect(() => {
    if (list.length) stale.current = list;
  }, [list]);

  const status =
    (pending || refining) && (list.length > 0 || (keepKey && !keepView))
      ? pending
        ? tab === "collab"
          ? "Bản xem trước: Ấn được đeo lên lộ trình có sẵn. Đang tìm đội hình tối ưu cho Ấn đã chọn…"
          : keepKey
            ? `Đang dựng lõi mở khóa quanh ${keepNames || "tướng đã chọn"}…`
            : `Đang hiện đội hình có sẵn của Ấn đầu tiên. Đang tính đội hình cho ${picked?.length ?? 0} Ấn đã chọn…`
        : "Kết quả tìm nhanh. Đang tìm kỹ hơn, có đội hình tốt hơn sẽ tự thay vào."
      : undefined;
  const toolbar =
    tab === "collab" ? (
      <CompToolbar status={status}>
        <MultiSelect
          label="Tướng mang Collab trong shop"
          prefix="Tướng"
          placeholder="đang có Collab trong shop"
          options={collabAll.map((c) => ({
            value: c.id,
            label: c.name,
            group: `${c.cost} vàng`,
            disabled: !collabPossible.has(c.id),
            visual: <HexPortrait name={c.name} icon={c.icon} cost={c.cost} size={34} />,
          }))}
          value={collabChamps}
          onChange={onCollabChamps}
          search
          hint="Bấm tướng đang mang Collab trong shop. Thường 1–2 tướng là đủ để tìm ra nhóm của trận, còn 1 nhóm thì tự chọn."
          open={champOpen}
          onOpenChange={setChampOpen}
          className="w-full sm:w-auto sm:min-w-56"
        />
        <Select
          align="left"
          prefix="Nhóm"
          label="Nhóm Collab"
          className="w-full sm:w-auto sm:min-w-60"
          value={collabSel ?? ""}
          onChange={(id) => setCollabSel(id || null)}
          options={[
            { value: "", label: collabChamps.length ? `Còn ${collabMatches.length} nhóm` : "Chưa chọn" },
            ...(collabChamps.length ? collabMatches : collabGroups)
              .concat(chosenGroup && !collabMatches.includes(chosenGroup) ? [chosenGroup] : [])
              .map((g) => ({
                value: g.id,
                label: groupLabel(g),
                render: (
                  <>
                    <span className="w-6 shrink-0 text-xs font-bold text-white/55 tabular-nums">{g.index}</span>
                    <span className="flex gap-0.5">
                      {g.champions.map((c) => (
                        <HexPortrait key={c.id} name={c.name} icon={c.icon} cost={c.cost} size={22} />
                      ))}
                    </span>
                  </>
                ),
              })),
          ]}
        />
        {collabSel && lazy.collabDmg && (
          <Select
            align="left"
            prefix="Đồ"
            label="Hướng đồ đầu trận"
            className="w-full sm:w-auto sm:min-w-52"
            value={collabMode}
            onChange={setCollabDmg}
            options={[
              { value: "ap", label: "Đồ phép" },
              { value: "ad", label: "Vật lý đánh xa" },
              { value: "bruiser", label: "Đấu sĩ vật lý" },
              // tướng Collab 4–5 vàng của nhóm đang chọn làm chủ lực cấp 8–9
              ...groupCarries.map((c) => ({ value: `carry-${c.id}`, label: `Chủ lực ${c.name}`, icon: c.icon })),
            ]}
          />
        )}
        {collabSel &&
          emblemSelect(collabEm, (ids) => setCollabEm(ids), {
            hint: "Có Ấn từ Lõi hoặc ghép thì chọn Ấn đó, lộ trình tính lại để dùng Ấn mở khóa Smeech sớm hơn và giữ thêm Jazz.",
          })}
        {(collabSel || collabChamps.length > 0) && (
          <ClearButton
            onClick={() => {
              setCollabChamps([]);
              setCollabEm([]);
              setCollabSel(null);
            }}
          >
            Đổi nhóm
          </ClearButton>
        )}
      </CompToolbar>
    ) : picker ? (
      <CompToolbar
        status={status}
        hint={
          tab === "ladder" ? "Lõi tặng 1 Ấn ngẫu nhiên. Mốc thưởng 2 đến 10, rồi 13 Tộc/Hệ không độc nhất." : undefined
        }
      >
        {emblemSelect(
          picked ?? [],
          (ids) => {
            setSel(ids.length ? ids : null);
            setClosed(null);
          },
          {
            open: emblemOpen,
            onOpenChange: setEmblemOpen,
            hint: `Chọn 1 đến ${MAX_EMBLEMS} Ấn. Từ 2 Ấn, đội hình được tính ngay trên trình duyệt.`,
            special: allowNone
              ? {
                  label: "Không có Ấn",
                  active: picked?.length === 0,
                  onSelect: () => {
                    setSel([]);
                    setClosed(null);
                  },
                }
              : undefined,
          },
        )}
        {tab === "ladder" && (
          <Select
            align="left"
            prefix="Cấp"
            label="Cấp độ"
            className="w-full sm:w-32"
            value={level}
            onChange={setLevel}
            options={[
              { value: "10" as const, label: "10" },
              { value: "9" as const, label: "9" },
            ]}
          />
        )}
        {keepOn && planner && (
          <MultiSelect
            label="Tướng đang có"
            prefix="Giữ"
            placeholder="Tướng đang có"
            // cả tướng phải mở khóa (người chơi đã mở được), trừ chính Smeech
            options={planner.set.champions
              .filter((c) => c.cost > 0 && !/smeech/i.test(c.id))
              .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"))
              .map((c) => ({
                value: c.id,
                label: c.name,
                group: `${c.cost} vàng`,
                visual: <HexPortrait name={c.name} icon={c.icon} cost={c.cost} size={34} locked={!!c.unlock} />,
              }))}
            value={keep}
            onChange={(ids) => {
              setKeep(ids);
              setOpen("");
            }}
            max={KEEP_MAX}
            search
            deferred
            chips
            hint={`Chọn tối đa ${KEEP_MAX} tướng bạn đang có (đã lên 2 sao, ra nhiều trong shop, tướng đã mở khóa…) rồi bấm Xong. Lõi mở khóa giữ các tướng này, các ô còn lại tự đề xuất.`}
            className="w-full sm:w-auto sm:min-w-52"
          />
        )}
        {sel !== null && (
          <ClearButton
            onClick={() => {
              setSel(null);
              setClosed(null);
              setKeep([]);
            }}
          >
            Bỏ chọn
          </ClearButton>
        )}
      </CompToolbar>
    ) : null;

  // Khung đề xuất khi chưa có đội hình để hiện (chưa chọn Ấn / nhóm, đang tải, đang tính)
  let emptyBody: React.ReactNode = null;
  if (tab === "collab") {
    if (!collabSel)
      emptyBody =
        collabChamps.length > 0 || showAllGroups ? (
          <div className="space-y-3 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
              {collabChamps.length ? (
                <span>
                  Còn <b className="font-semibold text-white">{collabMatches.length}</b>/{collabGroups.length} nhóm có{" "}
                  {collabChamps.map((id) => collabAll.find((c) => c.id === id)?.name).join(", ")}. Chọn thêm tướng hoặc
                  bấm vào nhóm của trận.
                </span>
              ) : (
                <span>Cả {collabGroups.length} nhóm Collab. Bấm vào nhóm của trận.</span>
              )}
              {!collabChamps.length && (
                <button
                  type="button"
                  onClick={() => setShowAllGroups(false)}
                  className="rounded-sm border border-white/15 px-2 py-1 text-white/70 transition hover:border-white/30 hover:text-white"
                >
                  Ẩn danh sách
                </button>
              )}
            </div>
            <GroupCards
              groups={collabChamps.length ? collabMatches : collabGroups}
              marked={collabChamps}
              onPick={setCollabSel}
            />
          </div>
        ) : (
          <GhostComp
            title="Tìm nhóm Collab của trận"
            text={
              <>
                Mỗi trận có 1 trong {collabGroups.length} nhóm tướng mang Collab, mọi người chơi thấy chung. Chọn tướng
                đang mang Collab trong shop để tìm nhóm. Lộ trình: <b className="text-white/80">cấp 7</b> bàn thủ chắc,
                tích lượt truyền cảm hứng cho Sona; <b className="text-white/80">cấp 8–9</b> mở khóa Smeech;{" "}
                <b className="text-white/80">cấp 10</b> mở khóa Sona rồi chơi exodia + Jazz.
              </>
            }
            actions={
              <>
                <button type="button" onClick={() => setChampOpen(true)} className={CTA}>
                  Chọn tướng Collab
                </button>
                <button type="button" onClick={() => setShowAllGroups(true)} className={CTA_GHOST}>
                  Xem cả {collabGroups.length} nhóm
                </button>
              </>
            }
          />
        );
    else if (!collabComps.length) emptyBody = <LoadingBody>Đang tải đội hình…</LoadingBody>;
    else if (collabKey && !collabEmView && !collabPreview)
      emptyBody = <LoadingBody>Đang tính lộ trình với {collabEm.length} Ấn đã chọn…</LoadingBody>;
    else if (!shown.length) emptyBody = <EmptyText>Chưa có đội hình cho nhóm này.</EmptyText>;
  } else if (picker) {
    if (!picked)
      emptyBody = (
        <GhostComp
          title={tab === "ladder" ? "Bạn nhận được Ấn nào?" : "Bạn đang có Ấn nào?"}
          text={
            tab === "ladder"
              ? "Lõi Thứ Hạng Tộc Hệ tặng 1 Ấn ngẫu nhiên. Chọn Ấn đó (thêm tối đa 2 Ấn nếu có) để xem lộ trình đầu, giữa và cuối trận cùng các mốc thưởng."
              : "Chọn Ấn để xem đội hình mở khóa Smeech theo từng cấp. Chưa có Ấn thì chọn Không có Ấn, có thể giữ lại các tướng bạn đang có."
          }
          actions={
            <>
              <button type="button" onClick={() => setEmblemOpen(true)} className={CTA}>
                Chọn Ấn
              </button>
              {allowNone && (
                <button
                  type="button"
                  onClick={() => {
                    setSel([]);
                    setClosed(null);
                  }}
                  className={CTA_GHOST}
                >
                  Không có Ấn
                </button>
              )}
            </>
          }
        />
      );
    else if (comboKey && !comboViews && shown.length === 0)
      emptyBody = <LoadingBody>Đang tính đội hình cho {picked.length} Ấn đã chọn…</LoadingBody>;
    else if (shown.length === 0)
      emptyBody =
        tab === "ladder" ? (
          !ladderViews.length ? (
            <LoadingBody>Đang tải đội hình…</LoadingBody>
          ) : (
            <EmptyText>Chưa có đội hình cho Ấn này ở cấp {level}.</EmptyText>
          )
        ) : picked.length > 0 && !smeechTraitViews.length ? (
          <LoadingBody>Đang tải đội hình…</LoadingBody>
        ) : (
          <EmptyText>Chưa có đội hình cho lựa chọn này.</EmptyText>
        );
  }

  const rarityCount = (r: string) => traitViews.filter((v) => (r === "all" ? true : String(v.rarity) === r)).length;

  return (
    <ChampHoverProvider info={champInfo}>
      <div>
        <div className="flex flex-col gap-3">
          <Segmented
            label="Loại đội hình"
            value={tab}
            onChange={(v) => {
              setTab(v);
              setTrait("all");
            }}
            options={[
              {
                value: "trait" as Tab,
                label: "Theo Lõi Tộc/Hệ",
                count: traitViews.length,
              },
              ...(lazy.counts.ladder
                ? [
                    {
                      value: "ladder" as Tab,
                      label: "Thứ Hạng Tộc Hệ",
                      count: lazy.counts.ladder,
                    },
                  ]
                : []),
              ...(lazy.counts.collab && planner
                ? [
                    {
                      value: "collab" as Tab,
                      label: "Collab: Smeech + Sona",
                      count: collabGroups.length,
                    },
                  ]
                : []),
              {
                value: "smeech" as Tab,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    {smeechIcon && (
                      <Image src={smeechIcon} alt="" width={20} height={20} className="h-5 w-5 rounded-full" />
                    )}
                    Tướng mở khóa
                  </span>
                ),
                count: smeechViews.length + lazy.counts.smeechTrait + unlockViews.length,
              },
            ]}
          />
          {tab === "trait" && (
            <FilterPanel
              search={
                <SearchInput
                  label="Tìm đội hình"
                  value={q}
                  onChange={setQ}
                  placeholder="Tìm theo Lõi, tướng, Tộc/Hệ…"
                />
              }
              selects={
                <>
                  <Select
                    align="left"
                    prefix="Bậc"
                    label="Bậc Lõi"
                    className="sm:w-48"
                    value={rarity}
                    onChange={setRarity}
                    options={[
                      { value: "all" as RarityFilter, label: "Mọi bậc", count: rarityCount("all") },
                      ...([1, 2, 3] as const)
                        .filter((r) => rarityCount(String(r)) > 0)
                        .map((r) => ({
                          value: String(r) as RarityFilter,
                          label: RARITY[r].label,
                          count: rarityCount(String(r)),
                        })),
                    ]}
                  />
                  <Select
                    align="left"
                    prefix="Tộc/Hệ"
                    label="Lọc theo Tộc/Hệ"
                    className="sm:w-56"
                    value={trait}
                    onChange={setTrait}
                    options={[
                      { value: "all", label: "Tất cả" },
                      ...traitFilters
                        .filter((t) => traitViews.some((v) => v.traitId === t.id))
                        .map((t) => ({
                          value: t.id,
                          label: t.name,
                          icon: t.icon,
                          count: traitViews.filter(
                            (v) => v.traitId === t.id && (rarity === "all" || String(v.rarity) === rarity),
                          ).length,
                        })),
                    ]}
                  />
                </>
              }
              count={
                <>
                  <b className="font-semibold text-white">{list.length}</b> đội hình
                </>
              }
              onReset={
                rarity !== "all" || trait !== "all" || q
                  ? () => {
                      setRarity("all");
                      setTrait("all");
                      setQ("");
                    }
                  : undefined
              }
            />
          )}
          {tab === "smeech" && (
            <FilterPanel
              search={
                !isSmeech ? (
                  <SearchInput
                    label="Tìm đội hình"
                    value={q}
                    onChange={setQ}
                    placeholder="Tìm theo Lõi, tướng, Tộc/Hệ…"
                  />
                ) : undefined
              }
              selects={
                <Select
                  align="left"
                  prefix="Tướng"
                  label="Tướng mở khóa"
                  className="col-span-2 sm:w-60"
                  value={target}
                  onChange={(t) => {
                    setTarget(t);
                    setTrait("all");
                  }}
                  options={unlockTargets.map((t) => ({
                    value: t.id,
                    label: t.name,
                    icon: t.icon,
                    count:
                      t.id === unlockTargets[0]?.id && smeechViews.length
                        ? smeechViews.length + lazy.counts.smeechTrait
                        : unlockViews.filter((v) => v.filterKey === t.id).length,
                  }))}
                />
              }
              count={
                isSmeech ? undefined : (
                  <>
                    <b className="font-semibold text-white">{list.length}</b> đội hình
                  </>
                )
              }
              onReset={
                !isSmeech && (trait !== "all" || q)
                  ? () => {
                      setTrait("all");
                      setQ("");
                    }
                  : undefined
              }
            >
              {targetInfo?.condition && (
                <p className="px-3 py-2.5 text-xs leading-relaxed text-white/55">
                  <span className="text-white/75">Điều kiện mở khóa:</span> {targetInfo.condition}{" "}
                  {isSmeech
                    ? "Chọn Ấn bạn đang có ngay trong khung đề xuất bên dưới để xem đội hình đầu, giữa trận, trước và sau khi mở khóa."
                    : "Chọn bước trên thanh để xem đội hình trước và sau khi mở khóa."}
                </p>
              )}
            </FilterPanel>
          )}
        </div>

        {picker || tab === "collab" ? (
          <div className="mt-4 space-y-3">
            {emptyBody ? (
              <EmptyCompCard toolbar={toolbar}>{emptyBody}</EmptyCompCard>
            ) : (
              <ul className="space-y-3">
                {shown.map((v, i) => (
                  <li key={v.id}>
                    {shown.length > 1 && tab !== "collab" ? (
                      // nhiều phương án (Smeech không cần Ấn): mở sẵn phương án đầu, bấm để xem phương án khác
                      <CompRow
                        view={v}
                        toolbar={i === 0 ? toolbar : undefined}
                        dim={waiting}
                        open={(open === "-" ? null : shown.some((x) => x.id === open) ? open : shown[0].id) === v.id}
                        onToggle={() =>
                          setOpen(
                            open === v.id || (!shown.some((x) => x.id === open) && open !== "-" && v.id === shown[0].id)
                              ? "-"
                              : v.id,
                          )
                        }
                      />
                    ) : (
                      <CompRow
                        key={v.id}
                        view={v}
                        toolbar={i === 0 ? toolbar : undefined}
                        dim={waiting}
                        open={closed !== v.id}
                        onToggle={() => setClosed(closed === v.id ? null : v.id)}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <p ref={top} aria-hidden className="mt-4 scroll-mt-24" />
        )}
        {picker || tab === "collab" ? null : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">
            Không có đội hình nào khớp bộ lọc.
          </p>
        ) : (
          <ul className="space-y-3">
            {list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((v) => (
              <li key={v.id}>
                <CompRow view={v} open={open === v.id} onToggle={() => setOpen(open === v.id ? null : v.id)} />
              </li>
            ))}
          </ul>
        )}
        <Pagination
          page={picker || tab === "collab" ? 1 : page}
          total={picker || tab === "collab" ? 0 : Math.ceil(list.length / PER_PAGE)}
          onChange={setPage}
          label="Phân trang đội hình"
          className="mt-6"
        />
      </div>
    </ChampHoverProvider>
  );
}

const CTA =
  "inline-flex min-h-10 items-center gap-1.5 rounded-sm bg-amber-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-amber-200";
const CTA_GHOST =
  "inline-flex min-h-10 items-center gap-1.5 rounded-sm border border-white/15 px-4 text-sm text-white/80 transition hover:border-white/35 hover:text-white";

/** Thanh chọn đầu khung đề xuất: Ấn, cấp, nhóm Collab… luôn nằm ngay trên đội hình đang xem. */
function CompToolbar({
  children,
  hint,
  status,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
  /** Trạng thái tính đội hình: thay chỗ dòng gợi ý, không chen thêm dòng mới làm nhảy giao diện */
  status?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-t-[inherit] border-b border-white/[0.07] bg-black/25 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
      <div className="flex flex-wrap items-center gap-2 max-sm:[&>*]:w-full">{children}</div>
      {(status || hint) && (
        <div
          role={status ? "status" : undefined}
          className={`line-clamp-3 text-xs leading-relaxed sm:ml-auto sm:max-w-md sm:text-right ${status ? "text-amber-100/80" : "text-white/50"}`}
        >
          {status ? (
            <span className="inline-flex items-start gap-1.5 sm:justify-end">
              <span className="mt-0.5">
                <Spinner small />
              </span>
              <span>{status}</span>
            </span>
          ) : (
            hint
          )}
        </div>
      )}
    </div>
  );
}

function ClearButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-10 items-center justify-center gap-1 rounded-sm px-2.5 text-[13px] text-amber-200/90 transition hover:bg-amber-300/10 hover:text-amber-100"
    >
      <IconClose aria-hidden className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}

/** Khung đề xuất chưa có đội hình: vẫn giữ thanh chọn ở đầu, thân khung là lời nhắc, trạng thái tải… */
function EmptyCompCard({ toolbar, children }: { toolbar: React.ReactNode; children: React.ReactNode }) {
  return (
    <article className="surface overflow-visible">
      {toolbar}
      {children}
    </article>
  );
}

function Spinner({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`shrink-0 animate-spin rounded-full border-2 border-amber-300/30 border-t-amber-300 ${small ? "h-3 w-3" : "h-4 w-4"}`}
    />
  );
}

function LoadingBody({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex min-h-40 items-center justify-center gap-2 p-8 text-center text-sm text-white/60">
      <Spinner />
      {children}
    </p>
  );
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="flex min-h-40 items-center justify-center p-8 text-center text-sm text-white/60">{children}</p>;
}

/**
 * Trạng thái chờ của khung đề xuất: bóng mờ của một đội hình (ô Lõi, dòng Tộc/Hệ, chân dung, thanh cấp, bàn cờ) để
 * người chơi thấy trước chỗ đội hình sẽ hiện, đè lên là lời nhắc và nút mở bộ chọn.
 */
function GhostComp({ title, text, actions }: { title: string; text: React.ReactNode; actions: React.ReactNode }) {
  const hex = (size: number, k: number) => (
    <span
      key={k}
      className="hex-v block shrink-0 bg-white/[0.07]"
      style={{ width: size, height: Math.round(size * 1.15) }}
    />
  );
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none space-y-4 p-4 select-none [mask-image:linear-gradient(to_bottom,black_10%,transparent_95%)] sm:p-5"
      >
        <div className="flex items-center gap-4">
          <span className="h-14 w-14 shrink-0 rounded-xl bg-white/[0.06] sm:h-16 sm:w-16" />
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-4 w-56 max-w-full rounded-sm bg-white/[0.08]" />
            <span className="block h-3 w-80 max-w-full rounded-sm bg-white/[0.05]" />
            <span className="flex gap-1">
              {Array.from({ length: 8 }, (_, k) => (
                <span key={k} className="h-5 w-9 rounded-md bg-white/[0.06]" />
              ))}
            </span>
          </span>
          <span className="hidden gap-1 xl:flex">{Array.from({ length: 9 }, (_, k) => hex(46, k))}</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 8 }, (_, k) => (
            <span key={k} className="h-12 flex-1 rounded-md border border-white/[0.06] bg-white/[0.03]" />
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <span className="hidden h-48 rounded-xl bg-white/[0.03] lg:block" />
          <span className="flex flex-col items-center gap-1 rounded-xl bg-white/[0.03] p-3">
            {[0, 1, 2].map((r) => (
              <span key={r} className="flex gap-1" style={{ marginLeft: r % 2 ? 24 : 0, marginTop: r ? -10 : 0 }}>
                {Array.from({ length: 7 }, (_, k) => hex(44, k))}
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_center,rgb(7_8_15/0.92)_25%,transparent_70%)] px-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/40 bg-amber-300/10">
          <IconAugEmblemSmall />
        </span>
        <p className="font-display text-lg font-bold">{title}</p>
        <p className="max-w-xl text-sm leading-relaxed text-white/65">{text}</p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">{actions}</div>
      </div>
    </div>
  );
}

function IconAugEmblemSmall() {
  return <IconAugEmblem aria-hidden className="h-6 w-6 text-amber-300" />;
}

/** Thẻ nhóm Collab (số nhóm + chân dung): bấm để chọn nhóm của trận. */
function GroupCards({
  groups,
  marked,
  onPick,
}: {
  groups: { index: number; id: string; champions: ChampMini[] }[];
  marked: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div role="list" aria-label="Nhóm Collab" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
      {groups.map((g) => (
        <button
          key={g.id}
          type="button"
          role="listitem"
          onClick={() => onPick(g.id)}
          className="flex min-h-11 items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-left transition hover:border-amber-300/50 hover:bg-amber-300/[0.06]"
        >
          <span className="w-7 shrink-0 text-center text-xs font-bold text-white/50 tabular-nums">{g.index}</span>
          <span className="flex flex-wrap gap-0.5">
            {g.champions.map((c) => (
              <HexPortrait
                key={c.id}
                name={c.name}
                icon={c.icon}
                cost={c.cost}
                size={30}
                highlight={marked.includes(c.id)}
              />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}

export function CompRow({
  view,
  open,
  onToggle,
  toolbar,
  dim = false,
}: {
  view: CompView;
  open: boolean;
  onToggle: () => void;
  /** Đang tính đội hình mới: làm mờ đội hình cũ (thanh chọn vẫn dùng được) */
  dim?: boolean;
  /** Thanh chọn (Ấn, cấp, nhóm…) đặt ở đầu khung */
  toolbar?: React.ReactNode;
}) {
  const [si, setSi] = useState(view.defaultStage ?? (view.path ? view.path.length - 1 : 0));
  const stage = view.path?.[si];
  // Thứ Hạng Tộc Hệ: chọn cấp nào thì hiển thị đội hình đề xuất của cấp đó
  const info = useChampInfo();
  const collab = new Set(view.collab ?? []);
  const v: CompView = withCoreItems(stage ? { ...view, ...stage.view } : view, info);
  // Lõi gợi ý (Collab) không phải Lõi của đội hình: ô đầu thẻ dùng ảnh tướng mở khóa
  const main = v.augments.some((a) => a.reason) ? undefined : v.augments[0];
  const r = v.rarity;
  return (
    <article className={`surface ${toolbar ? "" : "overflow-clip"} ${open ? "border-amber-300/30" : ""}`}>
      {toolbar}
      <div className={`transition-opacity ${dim ? "pointer-events-none opacity-50" : ""}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 p-3 text-left hover:bg-white/[0.03] sm:gap-4 sm:p-4 xl:grid-cols-[auto_minmax(14rem,1fr)_auto_auto]"
        >
          {/* Ô bậc + icon Lõi (đội hình meta: chân dung chủ lực chính) */}
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl sm:h-16 sm:w-16 ${
              r === 3
                ? "bg-gradient-to-br from-cyan-300/30 via-fuchsia-400/30 to-amber-300/30"
                : r === 2
                  ? "bg-amber-400/20"
                  : r === 1
                    ? "bg-slate-300/15"
                    : "bg-white/[0.06]"
            }`}
          >
            {v.lead ? (
              <ChampHover id={v.lead.id}>
                <HexPortrait name={v.lead.name} icon={v.lead.icon} cost={v.lead.cost} size={48} highlight />
              </ChampHover>
            ) : main ? (
              <Image
                src={main.icon}
                alt=""
                width={44}
                height={44}
                className={`h-10 w-10 rounded-lg sm:h-11 sm:w-11 ${r ? RARITY[r].frame : ""}`}
              />
            ) : v.targetIcon ? (
              <Image
                src={v.targetIcon}
                alt=""
                width={44}
                height={44}
                className="h-10 w-10 rounded-lg sm:h-11 sm:w-11"
              />
            ) : v.kind === "smeech" ? (
              <IconComps aria-hidden className="h-7 w-7 text-rose-300" />
            ) : null}
          </span>

          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-display text-base font-bold sm:text-lg">{v.title}</span>
              {r && <RarityBadge rarity={r} className="py-0 text-[11px]" />}
              {v.status && (
                <Chip
                  className={`py-0 text-[11px] ${v.status.ok ? "border-emerald-300/40 text-emerald-200" : "border-rose-300/40 text-rose-200"}`}
                >
                  {v.status.text}
                </Chip>
              )}
            </span>
            <span className="mt-0.5 block truncate text-sm text-white/60">{v.subtitle}</span>
            <span className="mt-2 flex flex-wrap gap-1">
              {/* chỉ icon + mốc (như trang Meta); rê chuột vào icon để xem Tộc/Hệ */}
              {v.traits.slice(0, 14).map((t) => (
                <TraitBadge key={t.id} t={t} compact />
              ))}
            </span>
            {v.milestones && !view.path?.length && (
              <MilestoneTrack milestones={v.milestones} compact className="mt-2" />
            )}
          </span>

          {/* Chân dung lục giác (màn hình rộng) */}
          <span className="hidden flex-wrap justify-end gap-1 xl:flex xl:max-w-[38rem]">
            {v.units.map((u) => (
              <ChampHover key={u.id} id={u.id}>
                <CollabMark on={collab.has(u.id)} icon={view.collabIcon}>
                  <HexPortrait
                    name={u.name}
                    icon={u.icon}
                    cost={u.cost}
                    size={46}
                    locked={u.locked}
                    highlight={u.carry}
                    items={u.items}
                  />
                </CollabMark>
              </ChampHover>
            ))}
          </span>

          <IconChevronDown
            aria-hidden
            className={`h-5 w-5 shrink-0 text-white/50 transition ${open ? "rotate-180" : ""}`}
          />

          {/* Chân dung (điện thoại / máy tính bảng) */}
          <span className="col-span-3 flex flex-wrap gap-1 xl:hidden">
            {v.units.map((u) => (
              <ChampHover key={u.id} id={u.id}>
                <CollabMark on={collab.has(u.id)} icon={view.collabIcon}>
                  <HexPortrait
                    name={u.name}
                    icon={u.icon}
                    cost={u.cost}
                    size={40}
                    locked={u.locked}
                    highlight={u.carry}
                    items={u.items}
                  />
                </CollabMark>
              </ChampHover>
            ))}
          </span>
        </button>

        {view.path && view.path.length > 0 && (
          <LevelBar stages={view.path} value={si} onChange={setSi} className="px-3 pb-3 sm:px-4 sm:pb-4" />
        )}
        {open && <CompDetail v={v} stage={stage} />}
      </div>
    </article>
  );
}

/** Dấu Collab ở góc chân dung: tướng mang Collab trong trận (tab Collab). */
function CollabMark({ on, icon, children }: { on: boolean; icon?: string; children: React.ReactNode }) {
  if (!on || !icon) return <>{children}</>;
  return (
    <span className="relative inline-block" title="Mang Collab trong trận này">
      {children}
      <Image
        src={icon}
        alt="Collab"
        width={16}
        height={16}
        className="absolute -top-0.5 -left-0.5 h-4 w-4 rounded-sm bg-fuchsia-950 p-px ring-1 ring-fuchsia-300/70"
      />
    </span>
  );
}

/** Tiến trình nhận thưởng theo mốc: ô sáng = đã nhận, ô viền = mốc kế tiếp. */
function MilestoneTrack({
  milestones,
  compact = false,
  className = "",
}: {
  milestones: NonNullable<CompView["milestones"]>;
  compact?: boolean;
  className?: string;
}) {
  const reached = milestones.filter((m) => m.reached).length;
  return (
    <span className={`block ${className}`}>
      {!compact && (
        <span className="mb-1.5 flex items-baseline justify-between text-xs text-white/60">
          <span className="font-semibold text-white/80">Tiến trình nhận thưởng</span>
          <span>
            {reached}/{milestones.length} phần thưởng
          </span>
        </span>
      )}
      <span role="list" className="flex gap-1" aria-label={`Đã nhận ${reached} trên ${milestones.length} phần thưởng`}>
        {milestones.map((m) => (
          <span
            role="listitem"
            key={m.value}
            className={`flex flex-1 items-center justify-center rounded-sm font-semibold tabular-nums ${
              compact ? "h-5 min-w-6 text-[10px]" : "h-7 min-w-7 text-xs"
            } ${
              m.reached
                ? "bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950"
                : m.next
                  ? "border border-dashed border-amber-300/70 text-amber-200"
                  : "bg-white/[0.06] text-white/45"
            }`}
            title={m.reached ? `Đã đạt mốc ${m.value}` : m.next ? `Mốc kế tiếp: ${m.value}` : `Mốc ${m.value}`}
          >
            {m.value}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Giai đoạn trận theo cấp: cấp 3–4 đầu trận, 5–7 giữa trận, từ 8 trở đi cuối trận. */
const phaseOf = (level: number) => (level <= 4 ? "Đầu trận" : level <= 7 ? "Giữa trận" : "Cuối trận");

/** Thanh chọn cấp: mỗi ô là một cấp trong lộ trình, gom theo giai đoạn đầu, giữa và cuối trận. */
function LevelBar({
  stages,
  value,
  onChange,
  className = "",
}: {
  stages: LadderStage[];
  value: number;
  onChange: (lv: number) => void;
  className?: string;
}) {
  const groups: { phase: string; items: { s: LadderStage; i: number }[] }[] = [];
  stages.forEach((s, i) => {
    const phase = phaseOf(s.level);
    if (groups.at(-1)?.phase !== phase) groups.push({ phase, items: [] });
    groups.at(-1)!.items.push({ s, i });
  });
  const showPhases = groups.length > 1;
  return (
    <div className={`overflow-x-auto ${className}`}>
      {/* nhiều bước: trên điện thoại cuộn ngang thay vì bóp nhỏ nhãn */}
      <div
        role="radiogroup"
        aria-label="Chọn cấp"
        className={`flex gap-2 ${stages.length > 7 ? "min-w-max sm:min-w-0" : ""}`}
      >
        {groups.map((g) => (
          <div key={g.phase} className="flex min-w-0 flex-col gap-1" style={{ flex: g.items.length }}>
            {showPhases && (
              <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-white/50 uppercase">
                <span className="truncate">{g.phase}</span>
                <span aria-hidden className="h-px flex-1 bg-white/10" />
              </span>
            )}
            <div className="flex gap-1">
              {g.items.map(({ s, i }) => {
                const active = i === value;
                const badge = s.label ?? s.badge;
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange(i)}
                    title={
                      s.milestones.length
                        ? `Cấp ${s.level}: đạt mốc ${s.milestones.join(", ")}`
                        : `${g.phase}, cấp ${s.level}${s.label ? `: ${s.label}` : s.badge ? `: ${s.badge} Tộc/Hệ` : ""}`
                    }
                    className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-md border px-0.5 py-1 transition sm:min-h-12 ${
                      stages.length > 7 ? "min-w-16 sm:min-w-0" : "min-w-0"
                    } ${
                      active
                        ? "border-amber-300/70 bg-amber-300/15 text-amber-100"
                        : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="text-[10px] leading-none text-current/70 uppercase opacity-70">Cấp</span>
                    <span className="text-sm leading-tight font-bold tabular-nums">{s.level}</span>
                    <span
                      className={`mt-0.5 max-w-full truncate rounded-sm px-1 text-[10px] leading-4 font-semibold tabular-nums ${
                        s.milestones.length || s.label
                          ? "bg-amber-300 text-slate-950"
                          : s.badge
                            ? "bg-white/10 text-white/80"
                            : "text-white/40"
                      }`}
                    >
                      {badge ? (
                        badge
                      ) : s.reached ? (
                        <>
                          <span className="hidden sm:inline">Mốc </span>
                          {s.reached}
                        </>
                      ) : (
                        "–"
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const stageSize = (st: LadderStage) => st.view.units.length;

/** Dãy chân dung tướng nhỏ (rê chuột xem thẻ tướng), thay cho danh sách tên. */
function MiniChamps({
  list,
  dim,
}: {
  list: { id: string; name: string; icon: string; cost: number; locked?: boolean }[];
  dim?: boolean;
}) {
  return (
    <span className={`flex flex-wrap items-center gap-1 ${dim ? "opacity-60 grayscale" : ""}`}>
      {list.map((a) => (
        <ChampHover key={a.id} id={a.id}>
          <HexPortrait name={a.name} icon={a.icon} cost={a.cost} size={28} locked={a.locked} />
        </ChampHover>
      ))}
    </span>
  );
}

/** Việc cần làm khi lên cấp đã chọn: tướng thêm, tướng bán, người đeo Ấn và phương án thay thế. */
/** Công thức ghép bằng icon mảnh trang bị: [A] + [B] (hoặc [Xẻng] + 1 mảnh bất kỳ). */
function Recipe({ parts, any }: { parts: { name: string; icon: string }[]; any?: boolean }) {
  return (
    <span className="mt-1 flex items-center gap-1.5 text-sm text-white/50">
      {parts.map((p, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden>+</span>}
          <Image src={p.icon} alt={p.name} width={22} height={22} className="h-[22px] w-[22px] rounded" />
        </span>
      ))}
      {any && (
        <>
          <span aria-hidden>+</span>
          <span
            title="1 mảnh trang bị bất kỳ"
            className="flex h-[26px] w-[26px] items-center justify-center rounded border border-dashed border-white/30 text-[11px] text-white/60"
          >
            ?
          </span>
          <span>1 mảnh bất kỳ</span>
        </>
      )}
    </span>
  );
}

function StageDetail({ stage, emblem }: { stage: LadderStage; emblem?: CompView["emblems"][number] }) {
  return (
    <div className="space-y-2 text-xs">
      <p className="text-white/60">
        {stage.note ? (
          <>{stage.note}</>
        ) : stage.milestones.length ? (
          <>
            Đạt <b className="text-amber-200">mốc {stage.milestones.join(", ")}</b>.
          </>
        ) : stage.reached ? (
          <>Giữ mốc {stage.reached}, chuẩn bị tướng cho cấp sau.</>
        ) : (
          <>Chưa kích mốc, ưu tiên giữ tướng cho cấp sau.</>
        )}
        {!stage.label && " Chỉ dùng tướng có tỉ lệ ra trong shop ở cấp này."}
      </p>
      {stage.flex && stage.flex.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-fuchsia-400/10 px-2 py-1.5 text-fuchsia-100">
          <span>{stage.flexLabel ?? "Ô linh hoạt"}:</span>
          <MiniChamps list={stage.flex} />
        </div>
      )}
      {stage.add.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-emerald-300">
            {stage.remove.length === 0 && stage.add.length === stageSize(stage) ? "Đội hình" : "Thêm"}
          </span>
          {stage.add.map((c) => (
            <ChampHover key={c.id} id={c.id}>
              <HexPortrait name={c.name} icon={c.icon} cost={c.cost} size={32} locked={c.locked} />
            </ChampHover>
          ))}
          <span className="text-white/75">{stage.add.map((c) => c.name).join(", ")}</span>
        </div>
      )}
      {stage.remove.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-rose-200/80">
          <span className="font-semibold">Bán</span>
          <MiniChamps list={stage.remove} dim />
        </div>
      )}
      {stage.emblemHolder && emblem && (
        <p className="flex items-center gap-1.5 text-amber-200/90">
          <Image src={emblem.icon} alt="" width={16} height={16} className="h-4 w-4 rounded-sm" />
          Đeo {emblem.name} cho <b>{stage.emblemHolder}</b>
        </p>
      )}
      {stage.add.some((c) => c.alternatives.length) && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold tracking-wider text-white/45 uppercase">Tướng thay thế</p>
          <ul className="space-y-1.5">
            {stage.add
              .filter((c) => c.alternatives.length)
              .map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-1.5">
                  <ChampHover id={c.id}>
                    <HexPortrait name={c.name} icon={c.icon} cost={c.cost} size={28} locked={c.locked} />
                  </ChampHover>
                  <IconArrowRight aria-hidden className="h-3.5 w-3.5 text-white/40" />
                  <MiniChamps list={c.alternatives} />
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** compact: chỉ icon + số (như tftacademy), rê chuột vào icon để xem thẻ mô tả Tộc/Hệ. */
export function TraitBadge({ t, compact }: { t: CompView["traits"][number]; compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md py-0.5 pr-1.5 pl-0.5 text-xs font-semibold ${TRAIT_STYLE[t.style].className} ${
        t.highlight ? "ring-2 ring-amber-200 ring-offset-1 ring-offset-slate-950" : ""
      }`}
      title={compact ? undefined : t.name}
    >
      <Image
        src={t.icon}
        alt={compact ? t.name : ""}
        width={16}
        height={16}
        className="h-4 w-4 rounded-sm bg-slate-950/60 p-px"
      />
      {t.count} {!compact && <span className="hidden sm:inline">{t.name}</span>}
    </span>
  );
}

function CompDetail({ v, stage }: { v: CompView; stage?: LadderStage }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-white/[0.07] p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        {v.augments.length > 0 && (
          <Panel
            title={v.augments.some((a) => a.reason) ? "Gợi ý chọn Lõi" : "Lõi Nâng Cấp"}
            className="sm:col-span-2 lg:col-span-1 2xl:col-span-2"
          >
            {v.augments.some((a) => a.reason) ? (
              // Lõi gợi ý (Collab): chỉ hiện icon, rê chuột để xem thẻ mô tả Lõi (thẻ hover dùng chung)
              <ul className="flex flex-wrap justify-center gap-2">
                {v.augments.map((a) => (
                  <li key={a.id}>
                    <Image
                      src={a.icon}
                      alt={a.name}
                      width={44}
                      height={44}
                      className={`h-11 w-11 rounded-lg bg-black ${a.rarity ? RARITY[a.rarity].frame : ""}`}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-2.5">
                {v.augments.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <Image
                      src={a.icon}
                      alt=""
                      width={40}
                      height={40}
                      className={`h-10 w-10 shrink-0 rounded-lg bg-black ${a.rarity ? RARITY[a.rarity].frame : ""}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {a.name}
                        {a.rarity && (
                          <span className={`ml-2 text-xs ${RARITY[a.rarity].text}`}>{RARITY[a.rarity].label}</span>
                        )}
                      </p>
                      {a.reason && <p className="mt-0.5 text-xs leading-relaxed text-amber-200/90">{a.reason}</p>}
                      <p className="mt-0.5 text-xs leading-relaxed whitespace-pre-line text-white/65">
                        {a.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {v.milestones && !v.path?.length && <MilestoneTrack milestones={v.milestones} className="mt-3" />}
            {v.quest && (
              <p
                className={`mt-3 rounded-lg px-3 py-2 text-xs ${v.quest.done ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-300/10 text-amber-100"}`}
              >
                {v.quest.text}
                {v.kind === "ladder" || stage
                  ? ""
                  : v.quest.done
                    ? " (đội hình này đạt được)"
                    : " (cần nâng sao hoặc thêm Ấn để đạt)"}
              </p>
            )}
          </Panel>
        )}
        {stage && (
          <Panel
            title={stage.label ? `${stage.label}, cấp ${stage.level}` : `Lên cấp ${stage.level}`}
            className="sm:col-span-2 lg:col-span-1 2xl:col-span-2"
          >
            <StageDetail stage={stage} emblem={v.emblems[0]} />
          </Panel>
        )}
        {!stage && (
          <>
            <Panel title="Tướng đầu trận">
              <ChampRow list={v.early} />
            </Panel>
            <Panel title="Tướng thay thế">
              {v.flex.length ? <ChampRow list={v.flex} /> : <p className="text-xs text-white/50">Không có</p>}
            </Panel>
          </>
        )}
        {v.emblems.length > 0 && (
          <Panel title="Ấn & cách ghép" className="sm:col-span-2 lg:col-span-1 2xl:col-span-2">
            <ul className="space-y-2">
              {v.emblems.map((e, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm">
                  <Image src={e.icon} alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
                  <span className="min-w-0">
                    <span className="font-semibold">{e.name}</span>{" "}
                    <span className="text-white/60">cho {e.holder}</span>
                    {e.recipe && <span className="block text-xs text-white/50">{e.recipe}</span>}
                    {e.parts.length > 0 && <Recipe parts={e.parts} any={e.anyComponent} />}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      {/* máy tính: khung bàn cờ dính theo màn hình khi cột bên trái dài */}
      <Panel title="Bàn cờ mẫu" className="relative lg:sticky lg:top-[calc(var(--nav-h)+5rem)] lg:self-start">
        {/* nút mở Xếp đội hình ở góc để bàn cờ chiếm trọn khung */}
        <Link
          href={v.href}
          title="Mở trong Xếp đội hình"
          className="absolute top-2 right-2 inline-flex min-h-9 items-center gap-1.5 rounded-md border border-amber-300/40 bg-amber-300/10 px-2.5 text-xs font-semibold text-amber-100 transition hover:border-amber-300/70 hover:bg-amber-300/20"
        >
          <IconBuilder aria-hidden className="h-4 w-4" />
          <span className="hidden sm:inline">Xếp đội hình</span>
          <span className="sr-only sm:hidden">Mở trong Xếp đội hình</span>
        </Link>
        <MiniBoard
          rows={v.board.rows}
          cols={v.board.cols}
          units={v.board.units}
          fitHeight={FIT}
          wrap={(id, node) => (
            <ChampHover key={id} id={id}>
              {node}
            </ChampHover>
          )}
        />
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-white/45">
          <span>Hàng trên là hàng đầu. Ô sáng là tướng chủ lực.</span>
          {v.units.some((u) => u.locked) && (
            <span className="inline-flex items-center gap-1 text-amber-100/80">
              <IconLock aria-hidden className="h-3.5 w-3.5" /> Có tướng cần mở khóa trong trận
            </span>
          )}
        </p>
      </Panel>
    </div>
  );
}

/** Gắn bộ trang bị đề xuất lên 3–4 tướng chủ lực (giữ Ấn của đội hình, tối đa 3 món mỗi tướng). */
function withCoreItems(v: CompView, info: Record<string, ChampInfo>): CompView {
  const core = new Set(v.core);
  const fill = (id: string, items: { icon: string; name: string }[]) =>
    core.has(id) && info[id]?.items.length
      ? [...items, ...info[id].items.map((i) => ({ icon: i.icon, name: i.name }))].slice(0, 3)
      : items;
  return {
    ...v,
    units: v.units.map((u) => ({ ...u, items: fill(u.id, u.items) })),
    board: {
      ...v.board,
      units: v.board.units.map((u) => ({ ...u, items: fill(u.id, u.items) })),
    },
  };
}

// bàn cờ vừa màn hình khi đầu khối đội hình nằm ngay dưới thanh dính (thanh điều hướng 53px + thanh tab ~64px),
// chừa phần chú thích dưới bàn cờ
const FIT = { top: 125, bottom: 56 };

export function Panel({
  title,
  className = "",
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`rounded-xl border border-white/[0.07] bg-slate-950/40 p-3 ${className}`}>
      <h4 className="mb-2.5 text-center text-xs font-semibold tracking-wide text-white/70 uppercase">{title}</h4>
      {children}
    </section>
  );
}

function ChampRow({ list }: { list: ChampMini[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {list.map((c) => (
        <ChampHover key={c.id} id={c.id}>
          <HexPortrait name={c.name} icon={c.icon} cost={c.cost} size={44} locked={c.locked} showName />
        </ChampHover>
      ))}
    </div>
  );
}

/** Số tướng tối đa được giữ trong lõi mở khóa Smeech (lõi 8 tướng, chừa chỗ để thuật toán đạt 9 Tộc/Hệ). */
const KEEP_MAX = 5;
