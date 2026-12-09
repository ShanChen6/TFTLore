#!/usr/bin/env node
/**
 * Sinh đội hình đề xuất cho một mùa có Lõi Nâng Cấp (hiện là Mùa 19):
 *  1. Đội hình cho từng Lõi Tộc/Hệ theo bậc: Bạc (Vòng Tròn, 1 Ấn), Vàng (Vương Miện, 1 Ấn),
 *     Kim Cương (Nhạc Hội Muôn Màu, nhiệm vụ mốc cao) và các Lõi riêng của Tộc/Hệ. Bàn cờ cấp 10,
 *     đưa sẵn tướng mà Lõi tặng.
 *  2. Đội hình mở khóa Smeech: cấp 9, trong giao tranh kích hoạt ≥ 9 Tộc/Hệ không phải duy nhất,
 *     với 0 / 1 / 2 / 3 Ấn tùy Lõi.
 *
 * Thuật toán nằm ở lib/comp-engine.mjs (dùng chung với trình duyệt để tính tổ hợp nhiều Ấn).
 *
 *   node scripts/build-comps.mjs [setId]   → data/comps/set-<setId>.json
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { createEngine, withCollab } from "../lib/comp-engine.mjs";
import { collabAugmentTips } from "../lib/collab-augments.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const setId = process.argv[2] ?? "19";
const set = JSON.parse(readFileSync(join(ROOT, `data/sets/set-${setId}.json`), "utf8"));
const unlocks = JSON.parse(readFileSync(join(ROOT, "data/unlocks.json"), "utf8"))[setId] ?? {};
if (!set.augments?.length) throw new Error(`Mùa ${setId} chưa có Lõi Nâng Cấp`);

const {
  ASSUMED_STARS,
  LEVEL_SMEECH,
  NEED,
  traitById,
  smeech,
  isUnique,
  emblemItem,
  champById,
  traitCounts,
  tierOf,
  activeTraits,
  search,
  hash,
  describe,
  extras,
  smeechComp,
  smeechPath,
  ladderPlan,
  boardFor,
  unlockStep,
  tierSum,
} = createEngine(set, unlocks);
const pool = set.champions.filter((c) => !unlocks[c.id] && c.cost > 0);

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

const emblemAugs = (n) => set.augments.filter((a) => a.group === "emblem" && a.emblems === n).map((a) => a.id);
const smeechComps = [0, 1, 2, 3].map((k) => ({
  id: `smeech-${k}`,
  level: LEVEL_SMEECH,
  emblemCount: k,
  augments: k === 0 ? [] : emblemAugs(k),
  ...smeechComp(k),
}));
// Không cần Ấn: thêm vài lõi khác hẳn nhau (mỗi lõi chung tối đa 4 tướng với các lõi trước) để người chơi
// chọn theo tướng đang có trong shop, thay vì chỉ một đội hình
const SMEECH_ALTS = 5;
for (let i = 1, avoid = [smeechComps[0].units]; i <= SMEECH_ALTS; i++) {
  const c = {
    id: `smeech-0-alt-${i}`,
    level: LEVEL_SMEECH,
    emblemCount: 0,
    alt: i,
    augments: [],
    ...smeechComp(0, [], avoid),
  };
  if (!c.unlocks) break;
  smeechComps.push(c);
  avoid = [...avoid, c.units];
}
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
    ...smeechComp(1, [T]),
  }));

// ---------- 3. Lõi Thứ Hạng Tộc Hệ: phần thưởng theo số Tộc/Hệ không độc nhất được kích hoạt (mốc 2–10, 13).
// Lõi tặng 1 Ấn ngẫu nhiên → mỗi Ấn có thể nhận được là một trường hợp, xây đội hình quanh đúng Ấn đó.
const ladderAug = set.augments.find((a) => /TraitLadder$/.test(a.id));
const allEmblemTraits = [...emblemItem.keys()].filter((t) => !isUnique(t)).sort();
const ladderComps = ladderAug
  ? [10, 9].flatMap((level) =>
      allEmblemTraits.flatMap((T) =>
        // hai hướng cho mỗi Ấn: đạt mốc cao nhất, và có Jazz để tối ưu chỉ số Jazz
        ["high", "jazz"].map((mode) => ({
          id: `ladder-${mode === "jazz" ? "jazz-" : ""}${level}-${T}`,
          augment: ladderAug.id,
          augments: [ladderAug.id],
          rarity: ladderAug.rarity ?? null,
          ...ladderPlan([T], level, mode),
        })),
      ),
    )
  : [];

// Smeech: lõi 8 tướng đủ 9 Tộc/Hệ + 1 ô tự do ở cấp 9 → Smeech vào ô tự do → cấp 10
for (const c of [...smeechComps, ...smeechByTrait]) smeechPath(c);

const rakan = champById.get("DA_Rakan19");
const baron = champById.get("DA_BaronNashor19");
const malz = champById.get("DA_Malzahar19");
const sona = champById.get("DA_Sona19");
const unlockComps = [];

// Rakan: chuỗi thắng 4 rồi chuỗi thua 3 ở cấp 8+ (không yêu cầu bàn cờ). Hai hướng: Biên Đạo và bàn mạnh nhất.
if (rakan)
  for (const focus of ["DA_Choreographer19", null]) {
    const key = `unlock-rakan-${focus ?? "best"}`;
    const final9 = boardFor({ size: 9, forced: [rakan], focus, seed: `${key}-9` });
    const pre8 = boardFor({ size: 8, keep: final9.filter((c) => c !== rakan), focus, seed: `${key}-8` });
    const with8 = boardFor({ size: 8, forced: [rakan], keep: pre8, focus, seed: `${key}-8r` });
    const nine = boardFor({ size: 9, forced: [rakan], keep: with8, focus, seed: `${key}-9r` });
    const ten = boardFor({ size: 10, forced: [rakan], keep: nine, focus, seed: `${key}-10` });
    const path = [
      unlockStep({
        units: pre8,
        level: 8,
        label: "Mở khóa",
        note: "Ở cấp 8 trở lên: thắng 4 giao tranh liên tiếp và thua 3 giao tranh liên tiếp.",
      }),
      unlockStep({
        units: with8,
        prev: pre8,
        level: 8,
        label: "Có Rakan",
        note: "Rakan xuất hiện trong shop.",
        target: rakan.id,
        carry: rakan.id,
      }),
      unlockStep({
        units: nine,
        prev: with8,
        level: 9,
        label: "Cấp 9",
        note: "Lên cấp 9.",
        target: rakan.id,
        carry: rakan.id,
      }),
      unlockStep({
        units: ten,
        prev: nine,
        level: 10,
        label: "Cấp 10",
        note: "Lên cấp 10.",
        target: rakan.id,
        carry: rakan.id,
      }),
    ];
    unlockComps.push({ id: key, target: rakan.id, focus, augments: [], ...path.at(-1), level: 10, path });
  }

// Baron Nashor: Malzahar chủ lực (gây 60000 sát thương) + gom đủ 5 thành viên nhóm nhạc Baron.
if (baron && malz)
  for (const focus of [malz.traits.find((t) => !isUnique(t)) ?? null, null]) {
    const key = `unlock-baron-${focus ?? "best"}`;
    const m7 = boardFor({ size: 7, forced: [malz], focus, seed: `${key}-7` });
    const m8 = boardFor({ size: 8, forced: [malz], keep: m7, focus, seed: `${key}-8` });
    const b9 = boardFor({ size: 9, forced: [malz, baron], keep: m8, focus, seed: `${key}-9` });
    const b10 = boardFor({ size: 10, forced: [malz, baron], keep: b9, focus, seed: `${key}-10` });
    const note = "Gom đủ 5 thành viên nhóm nhạc Baron và gây 60000 sát thương bằng Malzahar mạnh nhất.";
    const path = [
      unlockStep({ units: m7, level: 7, label: "Cấp 7", note: `Malzahar làm chủ lực. ${note}`, carry: malz.id }),
      unlockStep({ units: m8, prev: m7, level: 8, label: "Mở khóa", note, carry: malz.id }),
      unlockStep({
        units: b9,
        prev: m8,
        level: 9,
        label: "Có Baron",
        note: "Baron Nashor xuất hiện trong shop.",
        target: baron.id,
      }),
      unlockStep({ units: b10, prev: b9, level: 10, label: "Cấp 10", note: "Lên cấp 10.", target: baron.id }),
    ];
    unlockComps.push({ id: key, target: baron.id, focus, augments: [], ...path.at(-1), level: 10, path });
  }

// Sona: cấp 10, tướng Collab được truyền cảm hứng 20 lần. Tướng Collab mỗi trận khác nhau nên chừa 3 ô linh hoạt.
if (sona) {
  const key = "unlock-sona";
  const ten = boardFor({ size: 10, seed: `${key}-10` });
  // 3 ô ít đóng góp Tộc/Hệ nhất → để trống cho tướng Collab của trận
  const base = tierSum(ten);
  const flexSlots = ten
    .map((c) => ({ c, loss: base - tierSum(ten.filter((x) => x !== c)) }))
    .sort((a, b) => a.loss - b.loss || a.c.cost - b.c.cost)
    .slice(0, 3)
    .map((x) => x.c.id);
  // Nhà Sản Xuất: Sona chọn 1 ban nhạc khi triển khai và nhận Tộc/Hệ của ban đó → mỗi ban một đội hình
  const BANDS = ["DA_Heartsteel19", "DA_IonicSpark19", "DA_KDA19", "DA_Pentakill19", "DA_TrueDamage19"].filter((t) =>
    set.traits.some((x) => x.id === t),
  );
  const tname = (t) => set.traits.find((x) => x.id === t).name;
  for (const band of BANDS) {
    const sonaB = { ...sona, traits: [...sona.traits, band] };
    const withSona = boardFor({ size: 10, forced: [sonaB], keep: ten, seed: `${key}-${band}`, focus: band });
    const path = [
      unlockStep({
        units: ten,
        level: 10,
        label: "Mở khóa",
        note: `Cấp 10. Tướng Collab mỗi trận khác nhau: thay ${flexSlots.map((id) => champById.get(id).name).join(", ")} bằng tướng Collab của trận để chúng được truyền cảm hứng đủ 20 lần.`,
      }),
      unlockStep({
        units: withSona,
        prev: ten,
        level: 10,
        label: `Sona + ${tname(band)}`,
        note: `Sona xuất hiện: khi triển khai, chọn ban nhạc ${tname(band)} để Sona tính là 1 tướng ${tname(band)}.`,
        target: sona.id,
        carry: sona.id,
      }),
    ];
    path[0].flexSlots = flexSlots;
    path[0].flexLabel = "Ô linh hoạt cho tướng Collab của trận";
    unlockComps.push({
      id: `${key}-${band}`,
      target: sona.id,
      focus: band,
      sonaBand: band,
      augments: [],
      ...path.at(-1),
      level: 10,
      path,
    });
  }
}

// Collab: mỗi trận 1 trong 40 nhóm tướng mang Collab → một lộ trình cho mỗi nhóm:
// cấp 7 thủ + tích lượt truyền cảm hứng cho Sona → cấp 8–9 mở khóa Smeech từ bàn đó → cấp 10 có Sona.
const collabFile = join(ROOT, `data/preview/collab-groups-${setId}.json`);
const collabComps = existsSync(collabFile)
  ? JSON.parse(readFileSync(collabFile, "utf8")).groups.flatMap((ids, i) => {
      const engine = createEngine(withCollab(set, ids), unlocks);
      // hai hướng theo đồ đầu trận: đồ phép, đồ vật lý
      const base = { groupIndex: i + 1, target: sona?.id ?? null, focus: "DA_Collab19", augments: [] };
      // tướng Collab 4–5 vàng gây sát thương của nhóm: thêm hướng lấy tướng đó làm chủ lực ở cấp 8–9
      const carries = ids
        .map((id) => set.champions.find((c) => c.id === id))
        .filter((c) => c && c.cost >= 4 && c.role && !/Đỡ Đòn/.test(c.role));
      return [
        ...["ap", "ad", "bruiser"].map((dmg) => ({
          id: `collab-${i + 1}-${dmg}`,
          ...base,
          ...engine.collabPlan(ids, `g${i + 1}`, dmg),
        })),
        ...carries.map((c) => ({
          id: `collab-${i + 1}-carry-${c.id}`,
          ...base,
          ...engine.collabPlan(ids, `g${i + 1}`, null, c.id),
        })),
      ];
    })
  : [];
// Gợi ý Lõi Nâng Cấp cho từng lộ trình Collab, theo đội hình gợi ý của từng Lõi (doihinhtft)
const augFile = join(ROOT, `data/preview/doihinhtft-augments-${setId}.json`);
if (existsSync(augFile)) {
  const tips = collabAugmentTips(set, JSON.parse(readFileSync(augFile, "utf8")).augments);
  for (const c of collabComps) {
    const t = tips(c);
    c.augments = t.map((x) => x.id);
    c.augmentTips = Object.fromEntries(t.map((x) => [x.id, x.reason]));
  }
}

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
  unlockComps,
  collabComps,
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
for (const c of collabComps)
  console.log(
    `  Collab ${c.groupIndex} ${c.dmg}: ${c.path.map((st) => `${st.label ?? st.level}=${st.activeNonUnique}`).join(" → ")} | Sona ${tname(c.sonaBand)}`,
  );
for (const c of [...smeechComps, ...smeechByTrait])
  console.log(
    `  Smeech ${c.emblemCount} Ấn${c.trait ? ` (${tname(c.trait)})` : ""}: ${c.activeNonUnique} tộc ${c.unlocks ? "✔" : "✘"} | ${c.units
      .map(name)
      .join(", ")} | Ấn: ${c.emblems.map((e) => `${tname(e.trait)}→${name(e.holder)}`).join(", ")}`,
  );
