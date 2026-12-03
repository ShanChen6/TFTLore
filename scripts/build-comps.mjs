#!/usr/bin/env node
/**
 * Sinh đội hình đề xuất cho một mùa có Lõi Nâng Cấp (hiện là Mùa 19):
 *  1. Đội hình theo Lõi Tộc/Hệ (Vòng Tròn / Vương Miện cho 1 Ấn ban đầu), bàn cờ cấp 10.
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
  deficits.sort((a, b) => a[1] - b[1] || costOfTrait(units, b[0]) - costOfTrait(units, a[0]) || a[0].localeCompare(b[0]));
  let budget = k - fixed.length;
  for (const [t, need] of deficits) {
    if (need > budget) continue;
    // người giữ: tướng chưa có Tộc/Hệ này, ưu tiên tướng đắt (thường là chủ lực)
    const holders = units
      .filter((c) => !c.traits.includes(t) && !emblems.some((e) => e.holder === c.id && e.trait === t) && (load.get(c.id) ?? 0) < 3)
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
function search({ size, score, seed, forced = [], restarts = 160, steps = 900, candidates = pool }) {
  const rand = rng(seed);
  const cmp = (a, b) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
    return 0;
  };
  const free = candidates.filter((c) => !forced.includes(c));
  let best = null;
  let bestScore = null;
  for (let r = 0; r < restarts; r++) {
    const picked = new Set(forced);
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

// ---------- 1. Đội hình theo Lõi Tộc/Hệ (1 Ấn ban đầu, cấp 10)
const LEVEL_TRAIT = 10;
const traitAugments = set.augments.filter((a) => a.group === "trait" && a.trait && a.emblems === 1);
// Bỏ Tộc/Hệ chưa có mốc kích hoạt (dữ liệu chưa đủ)
const traitIds = [...new Set(traitAugments.map((a) => a.trait))].filter((t) => traitById.get(t)?.breakpoints.length).sort();

const traitComps = traitIds.map((T) => {
  const bps = traitById.get(T).breakpoints.map((b) => b.count);
  const members = pool.filter((c) => c.traits.includes(T));
  const score = (units) => {
    // Ấn của T đặt lên tướng đắt nhất chưa có T
    const holder = units.filter((c) => !c.traits.includes(T)).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0];
    const emblems = holder ? [{ trait: T, holder: holder.id }] : [];
    const counts = traitCounts(units, emblems);
    const active = activeTraits(counts).filter(([t]) => t !== T);
    return [
      tierOf(T, counts.get(T) ?? 0),
      active.reduce((s, [t, c]) => s + tierOf(t, c), 0) + active.length,
      units.reduce((s, c) => s + c.cost, 0),
    ];
  };
  const units = search({ size: LEVEL_TRAIT, score, seed: hash(T) });
  const holder = units.filter((c) => !c.traits.includes(T)).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0];
  const emblems = holder ? [{ trait: T, holder: holder.id }] : [];
  const d = describe(units, emblems);
  const reached = tierOf(T, traitCounts(units, emblems).get(T) ?? 0);
  return {
    id: `trait-${T}`,
    trait: T,
    level: LEVEL_TRAIT,
    augments: traitAugments.filter((a) => a.trait === T).map((a) => a.id),
    target: bps[reached - 1] ?? null,
    breakpoints: bps,
    poolMembers: members.length,
    ...d,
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
  return { ...d, unlocks: d.activeNonUnique >= NEED };
}

const emblemAugs = (n) => set.augments.filter((a) => a.group === "emblem" && a.emblems === n).map((a) => a.id);
const smeechComps = [0, 1, 2, 3].map((k) => ({
  id: `smeech-${k}`,
  level: LEVEL_SMEECH,
  emblemCount: k,
  augments: k === 0 ? [] : emblemAugs(k),
  ...smeechComp(k),
}));
const smeechByTrait = traitIds.map((T) => ({
  id: `smeech-trait-${T}`,
  level: LEVEL_SMEECH,
  emblemCount: 1,
  trait: T,
  augments: traitAugments.filter((a) => a.trait === T).map((a) => a.id),
  ...smeechComp(1, T),
}));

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
};
const file = join(ROOT, `data/comps/set-${setId}.json`);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify(out, null, 1) + "\n");

const name = (id) => set.champions.find((c) => c.id === id)?.name ?? id;
const tname = (id) => traitById.get(id)?.name ?? id;
console.log(`✔ ${traitComps.length} đội hình Tộc/Hệ, ${smeechComps.length + smeechByTrait.length} đội hình Smeech → ${file}`);
for (const c of traitComps)
  console.log(`  ${tname(c.trait)} ${c.target ?? "-"} | ${c.activeNonUnique} tộc | ${c.units.map(name).join(", ")}`);
for (const c of [...smeechComps, ...smeechByTrait])
  console.log(
    `  Smeech ${c.emblemCount} Ấn${c.trait ? ` (${tname(c.trait)})` : ""}: ${c.activeNonUnique} tộc ${c.unlocks ? "✔" : "✘"} | ${c.units
      .map(name)
      .join(", ")} | Ấn: ${c.emblems.map((e) => `${tname(e.trait)}→${name(e.holder)}`).join(", ")}`,
  );
