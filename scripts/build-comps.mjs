#!/usr/bin/env node
/**
 * Sinh đội hình đề xuất cho một mùa có Lõi Nâng Cấp (hiện là Mùa 19):
 *  1. Đội hình cho từng Lõi Tộc/Hệ theo bậc: Bạc (Vòng Tròn, 1 Ấn), Vàng (Vương Miện, 1 Ấn),
 *     Kim Cương (Nhạc Hội Muôn Màu, nhiệm vụ mốc cao) và các Lõi riêng của Tộc/Hệ. Bàn cờ cấp 10,
 *     đưa sẵn tướng mà Lõi tặng.
 *  2. Đội hình mở khóa Smeech: cấp 9, trong giao tranh kích hoạt ≥ 9 Tộc/Hệ không phải duy nhất,
 *     với 0 / 1 / 2 / 3 Ấn tùy Lõi.
 *
 * Thuật toán: leo đồi nhiều lần khởi động với bộ sinh số ngẫu nhiên có hạt giống cố định, nên
 * kết quả giống nhau mỗi lần chạy. Chỉ dùng tướng có sẵn trong cửa hàng (bỏ tướng cần mở khóa).
 * Tộc/Hệ tính theo cấp sao (K/DA) giả định mọi tướng 2★.
 *
 *   node scripts/build-comps.mjs [setId]   → data/comps/set-<setId>.json
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const setId = process.argv[2] ?? "19";
const set = JSON.parse(readFileSync(join(ROOT, `data/sets/set-${setId}.json`), "utf8"));
const unlocks = JSON.parse(readFileSync(join(ROOT, "data/unlocks.json"), "utf8"))[setId] ?? {};
if (!set.augments?.length) throw new Error(`Mùa ${setId} chưa có Lõi Nâng Cấp`);

const ASSUMED_STARS = 2;
const traitById = new Map(set.traits.map((t) => [t.id, t]));
const pool = set.champions.filter((c) => !unlocks[c.id] && c.cost > 0);
const smeech = set.champions.find((c) => /smeech/i.test(c.id));

/** Tộc/Hệ "duy nhất" = chỉ một tướng mang, hoặc chưa có mốc kích hoạt. */
const membersOf = new Map();
for (const c of set.champions) for (const t of c.traits) membersOf.set(t, (membersOf.get(t) ?? 0) + 1);
const isUnique = (t) => (membersOf.get(t) ?? 0) <= 1 || !traitById.get(t)?.breakpoints.length;
const weight = (t) => (traitById.get(t)?.countBy === "stars" ? ASSUMED_STARS : 1);
const firstBp = (t) => traitById.get(t).breakpoints[0].count;

/** Trang bị Ấn của từng Tộc/Hệ (không phải Tộc/Hệ nào cũng có Ấn). */
const emblemItem = new Map();
for (const i of set.items) {
  const m = /^(.+)_Emblem$/i.exec(i.id);
  const t = m && set.traits.find((t) => t.id.toLowerCase() === m[1].toLowerCase());
  if (t) emblemItem.set(t.id, i.id);
}

/** Đếm Tộc/Hệ cho bàn cờ + Ấn: emblems = [{trait, holder}] */
function traitCounts(units, emblems = []) {
  const n = new Map();
  for (const c of units) for (const t of c.traits) n.set(t, (n.get(t) ?? 0) + weight(t));
  for (const e of emblems) n.set(e.trait, (n.get(e.trait) ?? 0) + weight(e.trait));
  return n;
}
function tierOf(t, count) {
  const bps = traitById.get(t)?.breakpoints ?? [];
  let tier = 0;
  for (const b of bps) if (count >= b.count) tier++;
  return tier;
}
function activeTraits(counts) {
  return [...counts].filter(([t, c]) => !isUnique(t) && tierOf(t, c) > 0);
}

/** Gán tối đa k Ấn để bật thêm nhiều Tộc/Hệ nhất (mỗi tướng giữ tối đa 3 trang bị). */
function bestEmblems(units, k, fixed = []) {
  const emblems = [...fixed];
  const load = new Map();
  for (const e of emblems) load.set(e.holder, (load.get(e.holder) ?? 0) + 1);
  const counts = traitCounts(units, emblems);
  const deficits = [];
  for (const t of membersOf.keys()) {
    if (isUnique(t) || !emblemItem.has(t) || tierOf(t, counts.get(t) ?? 0) > 0) continue;
    const need = Math.ceil((firstBp(t) - (counts.get(t) ?? 0)) / weight(t));
    if (need >= 1 && need <= k - fixed.length) deficits.push([t, need]);
  }
  deficits.sort(
    (a, b) => a[1] - b[1] || costOfTrait(units, b[0]) - costOfTrait(units, a[0]) || a[0].localeCompare(b[0]),
  );
  let budget = k - fixed.length;
  for (const [t, need] of deficits) {
    if (need > budget) continue;
    // người giữ: tướng chưa có Tộc/Hệ này, ưu tiên tướng đắt (thường là chủ lực)
    const holders = units
      .filter(
        (c) =>
          !c.traits.includes(t) &&
          !emblems.some((e) => e.holder === c.id && e.trait === t) &&
          (load.get(c.id) ?? 0) < 3,
      )
      .sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))
      .slice(0, need);
    if (holders.length < need) continue;
    for (const h of holders) {
      emblems.push({ trait: t, holder: h.id });
      load.set(h.id, (load.get(h.id) ?? 0) + 1);
    }
    budget -= need;
  }
  return emblems;
}
const costOfTrait = (units, t) => units.filter((c) => c.traits.includes(t)).reduce((s, c) => s + c.cost, 0);

// ---------- PRNG có hạt giống
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Leo đồi: score(units) trả về mảng số so sánh theo thứ tự từ điển. */
function search({ size, score, seed, forced = [], prefer = [], restarts = 160, steps = 900, candidates = pool }) {
  const rand = rng(seed);
  const cmp = (a, b) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++)
      if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
    return 0;
  };
  const free = candidates.filter((c) => !forced.includes(c));
  let best = null;
  let bestScore = null;
  for (let r = 0; r < restarts; r++) {
    const picked = new Set(forced);
    // nửa số lần khởi động bắt đầu từ các tướng ưu tiên (thành viên Tộc/Hệ chính), lấy ngẫu nhiên một phần
    if (r % 2 === 0) for (const c of prefer) if (picked.size < size && rand() < 0.85) picked.add(c);
    while (picked.size < size) picked.add(free[Math.floor(rand() * free.length)]);
    let cur = [...picked];
    let curScore = score(cur);
    for (let s = 0; s < steps; s++) {
      const i = forced.length + Math.floor(rand() * (size - forced.length));
      const inc = free[Math.floor(rand() * free.length)];
      if (cur.includes(inc)) continue;
      const nxt = cur.slice();
      nxt[i] = inc;
      const ns = score(nxt);
      if (cmp(ns, curScore) >= 0) {
        cur = nxt;
        curScore = ns;
      }
    }
    if (!best || cmp(curScore, bestScore) > 0) {
      best = cur;
      bestScore = curScore;
    }
  }
  return best;
}

function describe(units, emblems) {
  const counts = traitCounts(units, emblems);
  const traits = [...counts]
    .map(([t, count]) => ({ trait: t, count, tier: tierOf(t, count) }))
    .filter((x) => x.tier > 0 && !isUnique(x.trait))
    .sort((a, b) => b.tier - a.tier || b.count - a.count || a.trait.localeCompare(b.trait));
  const sorted = units.slice().sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "vi"));
  return {
    units: sorted.map((c) => c.id),
    emblems: emblems.map((e) => ({ ...e, item: emblemItem.get(e.trait) ?? null })),
    traits,
    activeNonUnique: traits.length,
    totalCost: units.reduce((s, c) => s + c.cost, 0),
  };
}

// ---------- Vai trò & vị trí (để hiển thị bàn cờ mẫu)
const FRONT_TRAITS = new Set(["DA_Bodyguard19", "DA_Frontman19", "DA_Juggernaut19"]);
const isFront = (c) => c.traits.some((t) => FRONT_TRAITS.has(t));
const ROWS = set.boardSize.rows;
const COLS = set.boardSize.cols;
const CENTER_OUT = [3, 2, 4, 1, 5, 0, 6];
const EDGE_IN = [0, 6, 1, 5, 2, 4, 3];

/** Bàn cờ mẫu: đỡ đòn ở hàng đầu (từ giữa ra), chủ lực ở góc hàng cuối. Trả về {id: pos}. */
function placeUnits(units, carryId) {
  const byCost = (a, b) => b.cost - a.cost || a.id.localeCompare(b.id);
  const front = units.filter(isFront).sort(byCost);
  const back = units
    .filter((c) => !isFront(c))
    .sort((a, b) => (a.id === carryId ? -1 : b.id === carryId ? 1 : byCost(a, b)));
  const pos = {};
  const fill = (list, rows, order) => {
    let i = 0;
    for (const r of rows)
      for (const c of order) {
        if (i >= list.length) return [];
        const p = r * COLS + c;
        if (Object.values(pos).includes(p)) continue;
        pos[list[i++].id] = p;
      }
    return list.slice(i);
  };
  const restFront = fill(front, [0, 1], CENTER_OUT);
  fill([...back, ...restFront], [ROWS - 1, ROWS - 2, 1], EDGE_IN);
  return pos;
}

/** Thông tin phụ cho thẻ đội hình: chủ lực, đỡ đòn, tướng đầu trận, tướng thay thế. */
function extras(units, mainTrait) {
  const byCost = (a, b) => b.cost - a.cost || a.id.localeCompare(b.id);
  const carry = units.filter((c) => !isFront(c)).sort(byCost)[0] ?? units.slice().sort(byCost)[0];
  const tank = units.filter(isFront).sort(byCost)[0] ?? null;
  const early = units
    .slice()
    .sort(
      (a, b) =>
        (mainTrait ? Number(b.traits.includes(mainTrait)) - Number(a.traits.includes(mainTrait)) : 0) ||
        a.cost - b.cost,
    )
    .filter((c) => c.cost <= 3)
    .slice(0, 4)
    .map((c) => c.id);
  const flex = mainTrait
    ? set.champions
        .filter((c) => c.cost > 0 && c.cost < 7)
        .filter((c) => c.traits.includes(mainTrait) && !units.includes(c))
        .sort(byCost)
        .slice(0, 3)
        .map((c) => c.id)
    : [];
  return { carry: carry?.id ?? null, tank: tank?.id ?? null, early, flex, positions: placeUnits(units, carry?.id) };
}

// ---------- 1. Đội hình theo từng Lõi Tộc/Hệ (Bạc: Vòng Tròn, Vàng: Vương Miện, Kim Cương: Nhạc Hội Muôn Màu, Lõi riêng)
const LEVEL_TRAIT = 10;
const traitAugments = set.augments
  .filter((a) => a.group === "trait" && a.trait && traitById.get(a.trait)?.breakpoints.length)
  // bản "+" giống bản gốc về đội hình
  .filter((a) => !/Plus$/.test(a.id));

/** Tướng mà Lõi tặng ("… và 1 K'Sante."), để đưa sẵn vào đội hình. */
function givenChampions(aug) {
  const text = aug.description.split("\n")[0];
  return set.champions
    .filter((c) => new RegExp(`\\b1 ${c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(text))
    .slice(0, 3);
}
/** Mốc nhiệm vụ của Lõi Nhạc Hội Muôn Màu ("kích hoạt 7 Heartsteel", "Đạt 21 cấp sao"). */
function questTarget(aug) {
  const m = /(?:kích hoạt|Đạt) (\d+)/.exec(aug.description);
  return m ? Number(m[1]) : null;
}

const traitComps = traitAugments.map((aug) => {
  const T = aug.trait;
  const bps = traitById.get(T).breakpoints.map((b) => b.count);
  const forced = givenChampions(aug);
  // Đội hình Tộc/Hệ được dùng cả tướng mở khóa của Tộc/Hệ đó (mở khóa là một phần lối chơi)
  const members = set.champions
    .filter((c) => c.cost > 0 && c.cost < 7 && c.traits.includes(T))
    .sort((a, b) => b.cost - a.cost);
  const k = aug.emblems ?? 0;
  const pickHolder = (units) =>
    units.filter((c) => !c.traits.includes(T)).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0];
  const withEmblem = (units) => {
    if (!k) return [];
    const h = pickHolder(units);
    return h ? [{ trait: T, holder: h.id }] : [];
  };
  const score = (units) => {
    const counts = traitCounts(units, withEmblem(units));
    const active = activeTraits(counts).filter(([t]) => t !== T);
    return [
      tierOf(T, counts.get(T) ?? 0),
      active.reduce((s, [t, c]) => s + tierOf(t, c), 0) + active.length,
      units.reduce((s, c) => s + c.cost, 0),
    ];
  };
  const units = search({
    size: LEVEL_TRAIT,
    score,
    seed: hash(aug.id),
    forced,
    prefer: members,
    candidates: [...new Set([...pool, ...members, ...forced])],
    restarts: 90,
    steps: 800,
  });
  const emblems = withEmblem(units);
  const d = describe(units, emblems);
  const count = traitCounts(units, emblems).get(T) ?? 0;
  const reached = tierOf(T, count);
  const quest = aug.tier === "prismatic" ? questTarget(aug) : null;
  const plus = set.augments.find((a) => a.id === `${aug.id}Plus`);
  return {
    id: `aug-${aug.id}`,
    trait: T,
    level: LEVEL_TRAIT,
    augment: aug.id,
    rarity: aug.rarity ?? null,
    augments: [aug.id, ...(plus ? [plus.id] : [])],
    given: forced.map((c) => c.id),
    target: bps[reached - 1] ?? null,
    breakpoints: bps,
    quest: quest ? { target: quest, done: count >= quest } : null,
    ...d,
    ...extras(units, T),
  };
});

// ---------- 2. Đội hình mở khóa Smeech (cấp 9, ≥ 9 Tộc/Hệ không phải duy nhất)
const LEVEL_SMEECH = 9;
const NEED = 9;
const smeechScore = (k, fixedTrait) => (units) => {
  let fixed = [];
  if (fixedTrait) {
    const h = units.filter((c) => !c.traits.includes(fixedTrait)).sort((a, b) => b.cost - a.cost)[0];
    if (!h) return [-1];
    fixed = [{ trait: fixedTrait, holder: h.id }];
  }
  const emblems = bestEmblems(units, k, fixed);
  const active = activeTraits(traitCounts(units, emblems)).length;
  // ưu tiên: đủ 9 → bàn mạnh nhất (tổng giá cao, Ấn càng nhiều càng chừa chỗ cho tướng đắt)
  // → dư Tộc/Hệ (an toàn khi mất tướng) → ít Ấn phải dùng
  return [Math.min(active, NEED), units.reduce((s, c) => s + c.cost, 0), active, -emblems.length];
};
function smeechComp(k, fixedTrait = null) {
  const units = search({
    size: LEVEL_SMEECH,
    score: smeechScore(k, fixedTrait),
    seed: hash(`smeech-${k}-${fixedTrait ?? ""}`),
    restarts: 150,
    steps: 1000,
  });
  let fixed = [];
  if (fixedTrait) {
    const h = units.filter((c) => !c.traits.includes(fixedTrait)).sort((a, b) => b.cost - a.cost)[0];
    fixed = [{ trait: fixedTrait, holder: h.id }];
  }
  const emblems = bestEmblems(units, k, fixed);
  const d = describe(units, emblems);
  return { ...d, ...extras(units, null), unlocks: d.activeNonUnique >= NEED };
}

const emblemAugs = (n) => set.augments.filter((a) => a.group === "emblem" && a.emblems === n).map((a) => a.id);
const smeechComps = [0, 1, 2, 3].map((k) => ({
  id: `smeech-${k}`,
  level: LEVEL_SMEECH,
  emblemCount: k,
  augments: k === 0 ? [] : emblemAugs(k),
  ...smeechComp(k),
}));
// Mọi Ấn có thể có (từ Lõi Tộc/Hệ, Lõi Ấn ngẫu nhiên hoặc ghép Xẻng/Chảo)
const smeechByTrait = [...emblemItem.keys()]
  .filter((t) => !isUnique(t))
  .sort()
  .map((T) => ({
    id: `smeech-trait-${T}`,
    level: LEVEL_SMEECH,
    emblemCount: 1,
    trait: T,
    augments: traitAugments.filter((a) => a.trait === T && a.emblems === 1).map((a) => a.id),
    ...smeechComp(1, T),
  }));

// ---------- 3. Lõi Thứ Hạng Tộc Hệ: phần thưởng theo số Tộc/Hệ không độc nhất được kích hoạt (mốc 2–10, 13).
// Lõi tặng 1 Ấn ngẫu nhiên → mỗi Ấn có thể nhận được là một trường hợp, xây đội hình quanh đúng Ấn đó.
const ladderAug = set.augments.find((a) => /TraitLadder$/.test(a.id));
const LADDER_MILESTONES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 13];
const allEmblemTraits = [...emblemItem.keys()].filter((t) => !isUnique(t)).sort();
const holderFor = (units, T) =>
  units.filter((c) => !c.traits.includes(T)).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0];
/**
 * Lộ trình kích mốc theo cấp: Lõi Thứ Hạng Tộc Hệ thường chọn ở vòng 2-1 (cấp 3), từ đó mỗi cấp có số tướng
 * trên bàn bằng cấp và chỉ dùng tướng có tỉ lệ ra thực tế trong shop ở cấp đó (SHOP_CAP: số tướng tối đa theo giá).
 * Lập kế hoạch ngược từ đội hình cuối: bàn cờ mỗi cấp cân bằng giữa số Tộc/Hệ kích được (tính Ấn của Lõi) và số
 * tướng giữ lại được ở cấp sau, nên chấp nhận "lùi 1 tiến 2": bỏ mốc sớm để không phải bán đi mua lại.
 * Mỗi tướng mới kèm vài phương án thay thế (tướng có trong shop ở cấp đó, giữ nguyên số Tộc/Hệ).
 */
const SHOP_CAP = {
  3: { 1: 9, 2: 2 },
  4: { 1: 9, 2: 9, 3: 1 },
  5: { 1: 9, 2: 9, 3: 2 },
  6: { 1: 9, 2: 9, 3: 9 },
  7: { 1: 9, 2: 9, 3: 9, 4: 2 },
  8: { 1: 9, 2: 9, 3: 9, 4: 9 },
  9: { 1: 9, 2: 9, 3: 9, 4: 9, 5: 2 },
  10: { 1: 9, 2: 9, 3: 9, 4: 9, 5: 9 },
};
const LADDER_START = 3;
const KEEP_WEIGHT = 0.7;
function ladderActive(u, T) {
  const holder = u.some((c) => !c.traits.includes(T));
  return activeTraits(traitCounts(u, holder ? [{ trait: T }] : [])).map(([t]) => t);
}
const fitsShop = (u, cap) => {
  const byCost = {};
  for (const c of u) byCost[c.cost] = (byCost[c.cost] ?? 0) + 1;
  return Object.entries(byCost).every(([k, n]) => n <= (cap[k] ?? 0));
};
function ladderPath(finalUnits, T, level) {
  const finalIds = new Set(finalUnits.map((c) => c.id));
  const boards = { [level]: finalUnits };
  for (let lv = level - 1; lv >= LADDER_START; lv--) {
    const cap = SHOP_CAP[lv];
    const next = new Set(boards[lv + 1].map((c) => c.id));
    boards[lv] = search({
      size: lv,
      candidates: pool.filter((c) => cap[c.cost]),
      prefer: boards[lv + 1].filter((c) => cap[c.cost]),
      seed: hash(`path-${T}-${level}-${lv}`),
      restarts: 60,
      steps: 500,
      score: (u) => [
        fitsShop(u, cap) ? 1 : 0,
        ladderActive(u, T).length + KEEP_WEIGHT * u.filter((c) => next.has(c.id)).length,
        u.filter((c) => finalIds.has(c.id)).length,
        -u.reduce((a, c) => a + c.cost, 0),
      ],
    });
  }
  const steps = [];
  let prev = [];
  let done = 0;
  let holder = null;
  for (let lv = LADDER_START; lv <= level; lv++) {
    const units = boards[lv];
    const cap = SHOP_CAP[lv] ?? SHOP_CAP[10];
    const active = ladderActive(units, T);
    const without = new Set(activeTraits(traitCounts(units)).map(([t]) => t));
    const hit = LADDER_MILESTONES.filter((m) => m > done && m <= active.length);
    const ids = new Set(units.map((c) => c.id));
    const prevIds = new Set(prev.map((c) => c.id));
    const add = units.filter((c) => !prevIds.has(c.id));
    steps.push({
      level: lv,
      units: [...units].sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id)).map((c) => c.id),
      add: add.map((c) => c.id),
      remove: prev.filter((c) => !ids.has(c.id)).map((c) => c.id),
      milestones: hit,
      active,
      viaEmblem: active.filter((t) => !without.has(t)),
      // người giữ Ấn: giữ nguyên tướng đang đeo nếu còn trên bàn, không thì tướng đắt nhất chưa có Tộc/Hệ của Ấn
      emblemHolder:
        (holder && ids.has(holder) ? holder : null) ??
        [...units].filter((c) => !c.traits.includes(T)).sort((a, b) => b.cost - a.cost)[0]?.id ??
        null,
      // phương án thay thế cho từng tướng mới: giữ nguyên số Tộc/Hệ, vẫn có trong shop ở cấp này
      alternatives: Object.fromEntries(
        add.map((c) => [
          c.id,
          pool
            .filter((x) => !ids.has(x.id) && !prevIds.has(x.id) && cap[x.cost])
            .map((x) => units.map((y) => (y === c ? x : y)))
            .filter((u) => fitsShop(u, cap) && ladderActive(u, T).length >= active.length)
            .map((u) => u.find((y) => !ids.has(y.id)))
            .sort(
              (a, b) =>
                Number(finalIds.has(b.id)) - Number(finalIds.has(a.id)) || a.cost - b.cost || a.id.localeCompare(b.id),
            )
            .slice(0, 3)
            .map((x) => x.id),
        ]),
      ),
    });
    // bàn cờ đầy đủ của cấp này (Tộc/Hệ, Ấn, chủ lực, vị trí) để hiển thị khi chọn cấp
    const st = steps.at(-1);
    const { units: _sorted, ...desc } = describe(units, st.emblemHolder ? [{ trait: T, holder: st.emblemHolder }] : []);
    Object.assign(st, desc, extras(units, T));
    if (hit.length) done = hit.at(-1);
    holder = st.emblemHolder;
    prev = units;
  }
  return steps;
}

const ladderComps = ladderAug
  ? [10, 9].flatMap((level) =>
      allEmblemTraits.map((T) => {
        const emb = (u) => {
          const h = holderFor(u, T);
          return h ? [{ trait: T, holder: h.id }] : [];
        };
        const units = search({
          size: level,
          score: (u) => [activeTraits(traitCounts(u, emb(u))).length, u.reduce((s, c) => s + c.cost, 0)],
          seed: hash(`ladder-${level}-${T}`),
          prefer: pool.filter((c) => c.traits.includes(T)),
          restarts: 90,
          steps: 800,
        });
        const d = describe(units, emb(units));
        const reached = LADDER_MILESTONES.filter((m) => m <= d.activeNonUnique).pop() ?? null;
        return {
          id: `ladder-${level}-${T}`,
          level,
          trait: T,
          emblemCount: 1,
          augment: ladderAug.id,
          augments: [ladderAug.id],
          rarity: ladderAug.rarity ?? null,
          milestones: LADDER_MILESTONES,
          reached,
          path: ladderPath(units, T, level),
          ...d,
          ...extras(units, null),
        };
      }),
    )
  : [];

const out = {
  setId,
  generatedFrom: set.source,
  assumptions: {
    stars: ASSUMED_STARS,
    excludesUnlockables: true,
    smeech: smeech?.id ?? null,
    smeechNeed: NEED,
  },
  traitComps,
  smeechComps,
  smeechByTrait,
  ladderComps,
};
const file = join(ROOT, `data/comps/set-${setId}.json`);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify(out, null, 1) + "\n");

const name = (id) => set.champions.find((c) => c.id === id)?.name ?? id;
const tname = (id) => traitById.get(id)?.name ?? id;
console.log(
  `✔ ${traitComps.length} đội hình Tộc/Hệ, ${smeechComps.length + smeechByTrait.length} đội hình Smeech → ${file}`,
);
for (const c of traitComps)
  console.log(
    `  [${c.rarity ?? "?"}] ${set.augments.find((a) => a.id === c.augment).name}: ${tname(c.trait)} ${c.target ?? "-"}${
      c.quest ? ` (nhiệm vụ ${c.quest.target} ${c.quest.done ? "✔" : "✘"})` : ""
    } | ${c.units.map(name).join(", ")}`,
  );
for (const c of ladderComps)
  console.log(`  Thứ Hạng cấp ${c.level}, Ấn ${tname(c.trait)}: ${c.activeNonUnique} tộc (mốc ${c.reached})`);
for (const c of [...smeechComps, ...smeechByTrait])
  console.log(
    `  Smeech ${c.emblemCount} Ấn${c.trait ? ` (${tname(c.trait)})` : ""}: ${c.activeNonUnique} tộc ${c.unlocks ? "✔" : "✘"} | ${c.units
      .map(name)
      .join(", ")} | Ấn: ${c.emblems.map((e) => `${tname(e.trait)}→${name(e.holder)}`).join(", ")}`,
  );
