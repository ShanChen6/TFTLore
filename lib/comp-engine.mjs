import { championLine } from "./board-lines.mjs";

/**
 * Bộ máy xếp đội hình dùng chung cho scripts/build-comps.mjs (sinh dữ liệu tĩnh) và trình duyệt (Web Worker tính
 * đội hình cho tổ hợp Ấn người chơi chọn). Không phụ thuộc Node: nhận dữ liệu mùa và danh sách tướng cần mở khóa.
 *
 * Thuật toán: leo đồi nhiều lần khởi động với bộ sinh số ngẫu nhiên có hạt giống cố định, nên kết quả giống nhau mỗi
 * lần chạy. Chỉ dùng tướng có sẵn trong cửa hàng (bỏ tướng cần mở khóa). Tộc/Hệ tính theo cấp sao (K/DA) giả định
 * mọi tướng 2★.
 */
/**
 * @param {object} [opts]
 * @param {number} [opts.budget] 1 = tìm kỹ (dựng dữ liệu tĩnh). Nhỏ hơn 1 (trình duyệt): ít lần khởi động lại,
 *   dừng sớm khi không còn cải thiện, đổi lại kết quả có thể kém hơn một chút.
 */
export function createEngine(set, unlocks = {}, opts = {}) {
  const BUDGET = opts.budget ?? 1;
  const ASSUMED_STARS = 2;
  const traitById = new Map(set.traits.map((t) => [t.id, t]));
  const pool = set.champions.filter((c) => !unlocks[c.id] && c.cost > 0);
  const smeech = set.champions.find((c) => /smeech/i.test(c.id));

  /** Tộc/Hệ "duy nhất" = chỉ một tướng mang, hoặc chưa có mốc kích hoạt. */
  const membersOf = new Map();
  for (const c of set.champions) for (const t of c.traits) membersOf.set(t, (membersOf.get(t) ?? 0) + 1);
  // tra cứu sẵn (hàm đếm Tộc/Hệ chạy hàng triệu lần khi tìm đội hình)
  const uniqueOf = new Map();
  const weightOf = new Map();
  const bpsOf = new Map();
  for (const t of set.traits) {
    uniqueOf.set(t.id, (membersOf.get(t.id) ?? 0) <= 1 || !t.breakpoints?.length);
    weightOf.set(t.id, t.countBy === "stars" ? ASSUMED_STARS : 1);
    bpsOf.set(
      t.id,
      (t.breakpoints ?? []).map((b) => b.count),
    );
  }
  const isUnique = (t) => uniqueOf.get(t) ?? true;
  const weight = (t) => weightOf.get(t) ?? 1;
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
    for (const c of units) for (const t of c.traits) n.set(t, (n.get(t) ?? 0) + (weightOf.get(t) ?? 1));
    for (const e of emblems) n.set(e.trait, (n.get(e.trait) ?? 0) + (weightOf.get(e.trait) ?? 1));
    return n;
  }
  function tierOf(t, count) {
    const bps = bpsOf.get(t);
    if (!bps) return 0;
    let tier = 0;
    for (const b of bps) if (count >= b) tier++;
    return tier;
  }
  function activeTraits(counts) {
    const out = [];
    for (const e of counts) if (!(uniqueOf.get(e[0]) ?? true) && tierOf(e[0], e[1]) > 0) out.push(e);
    return out;
  }

  /**
   * Jazz: mỗi Tộc/Hệ không độc nhất đang kích hoạt cho cả đội thêm % Máu và % Khuếch Đại Sát Thương,
   * mốc 2/3/4 Jazz lần lượt 1.5%+1% / 2.5%+1.5% / 3%+2% mỗi Tộc/Hệ. Ví dụ 3 Jazz ở 9 Tộc/Hệ (22.5% + 13.5%)
   * mạnh hơn 2 Jazz ở 10 Tộc/Hệ (15% + 10%).
   */
  const JAZZ = "DA_Jazz19";
  const JAZZ_PER_TRAIT = [null, { hp: 1.5, amp: 1 }, { hp: 2.5, amp: 1.5 }, { hp: 3, amp: 2 }];
  const jazzNative = (units) => units.filter((c) => c.traits.includes(JAZZ)).length;
  function jazzBuff(units, emblems = []) {
    const counts = traitCounts(units, emblems);
    const tier = Math.min(3, tierOf(JAZZ, counts.get(JAZZ) ?? 0));
    const n = activeTraits(counts).length;
    const per = JAZZ_PER_TRAIT[tier];
    return per
      ? {
          tier,
          jazz: counts.get(JAZZ),
          traits: n,
          hp: per.hp * n,
          amp: per.amp * n,
          value: (per.hp + per.amp) * n,
        }
      : {
          tier: 0,
          jazz: counts.get(JAZZ) ?? 0,
          traits: n,
          hp: 0,
          amp: 0,
          value: 0,
        };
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
    if (BUDGET < 1) restarts = Math.max(6, Math.round(restarts * BUDGET));
    // tìm nhanh: dừng một lần leo đồi khi đã lâu không cải thiện
    const patience = BUDGET < 1 ? Math.max(120, Math.round(steps * 0.25)) : Infinity;
    let best = null;
    let bestScore = null;
    for (let r = 0; r < restarts; r++) {
      const picked = new Set(forced);
      // nửa số lần khởi động bắt đầu từ các tướng ưu tiên (thành viên Tộc/Hệ chính), lấy ngẫu nhiên một phần
      if (r % 2 === 0) for (const c of prefer) if (picked.size < size && rand() < 0.85) picked.add(c);
      while (picked.size < size) picked.add(free[Math.floor(rand() * free.length)]);
      let cur = [...picked];
      let curScore = score(cur);
      for (let s = 0, idle = 0; s < steps && idle < patience; s++) {
        const i = forced.length + Math.floor(rand() * (size - forced.length));
        const inc = free[Math.floor(rand() * free.length)];
        if (cur.includes(inc)) continue;
        const nxt = cur.slice();
        nxt[i] = inc;
        const ns = score(nxt);
        const d = cmp(ns, curScore);
        if (d >= 0) {
          cur = nxt;
          curScore = ns;
        }
        idle = d > 0 ? 0 : idle + 1;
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
      emblems: emblems.map((e) => ({
        ...e,
        item: emblemItem.get(e.trait) ?? null,
      })),
      traits,
      activeNonUnique: traits.length,
      totalCost: units.reduce((s, c) => s + c.cost, 0),
    };
  }

  // ---------- Vai trò & vị trí (để hiển thị bàn cờ mẫu)
  // Hàng đứng theo vai trò (lib/board-lines.mjs): đỡ đòn / đấu sĩ hàng 1–2, còn lại hàng 3–4.
  const isFront = (c) => (c.line ?? championLine(c)) === "front";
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
    return {
      carry: carry?.id ?? null,
      tank: tank?.id ?? null,
      early,
      flex,
      positions: placeUnits(units, carry?.id),
    };
  }

  // ---------- 2. Đội hình mở khóa Smeech (cấp 9, ≥ 9 Tộc/Hệ không phải duy nhất)
  const LEVEL_SMEECH = 9;
  const NEED = 9;
  /** Ấn cố định (người chơi đã có): mỗi Ấn đeo cho tướng đắt nhất chưa có Tộc/Hệ đó, tối đa 3 món mỗi tướng. */
  const fixedEmblems = (units, traits) => {
    if (traits.length === 1) {
      const h = units.filter((c) => !c.traits.includes(traits[0])).sort((a, b) => b.cost - a.cost)[0];
      return h ? [{ trait: traits[0], holder: h.id }] : null;
    }
    const em = reassign(
      units,
      traits.map((t) => ({ trait: t, holder: null })),
    );
    return em.length === traits.length ? em : null;
  };
  /** Đội hình thay thế: lõi 8 tướng chung tối đa MAX_SHARE tướng với mỗi đội hình đã có (avoid). */
  const MAX_SHARE = 4;
  const smeechScore =
    (k, fixedTraits, avoid = []) =>
    (units) => {
      const fixed = fixedEmblems(units, fixedTraits);
      if (!fixed) return [-1];
      const emblems = bestEmblems(units, k, fixed);
      const counts = traitCounts(units, emblems);
      const active = activeTraits(counts).length;
      // Ấn người chơi đã có phải được dùng: Tộc/Hệ của Ấn đó kích hoạt trên bàn
      const used = fixedTraits.filter((t) => tierOf(t, counts.get(t) ?? 0) > 0).length;
      // Smeech mang Jazz: bàn mở khóa có sẵn Jazz thì khi Smeech ra chỉ cần bán ít tướng hơn
      const jazz = Math.min(1, tierOf("DA_Jazz19", traitCounts(units, emblems).get("DA_Jazz19") ?? 0));
      // ưu tiên: đủ 9 → Ấn đang có được kích hoạt → có Jazz → bàn mạnh nhất (tổng giá cao, Ấn càng nhiều càng chừa chỗ cho tướng đắt)
      // → dư Tộc/Hệ (an toàn khi mất tướng) → ít Ấn phải dùng
      let share = 0;
      for (const ids of avoid) share = Math.max(share, units.filter((c) => ids.includes(c.id)).length);
      return [
        Math.min(active, NEED),
        -Math.max(0, share - MAX_SHARE),
        used,
        jazz,
        units.reduce((s, c) => s + c.cost, 0),
        active,
        -emblems.length,
      ];
    };
  function smeechComp(k, fixedTraits = [], avoid = [], keep = []) {
    // keep: tướng người chơi đang có, bắt buộc nằm trong lõi
    const forced = keep.map((id) => champById.get(id)).filter((c) => c && pool.includes(c));
    const units = search({
      forced,
      // lõi 8 tướng đủ 9 Tộc/Hệ: ô thứ 9 của cấp 9 để trống cho tướng mạnh, rồi cho Smeech
      size: LEVEL_SMEECH - 1,
      score: smeechScore(k, fixedTraits, avoid),
      seed: hash(
        `smeech-${k}-${fixedTraits.join("+")}${avoid.length ? `-alt${avoid.length}` : ""}${forced.length ? `-keep${keep.join("+")}` : ""}`,
      ),
      restarts: 150,
      steps: 1000,
    });
    const fixed = fixedEmblems(units, fixedTraits) ?? [];
    const emblems = bestEmblems(units, k, fixed);
    const d = describe(units, emblems);
    return { ...d, ...extras(units, null), unlocks: d.activeNonUnique >= NEED };
  }

  const LADDER_MILESTONES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 13];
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
  /** Ts: các Ấn đang có (mảng Tộc/Hệ). Một Ấn: chỉ cần một tướng chưa có Tộc/Hệ đó để đeo. */
  function ladderActive(u, Ts) {
    if (!Ts.length) return activeTraits(traitCounts(u)).map(([t]) => t);
    if (Ts.length === 1) {
      const holder = u.some((c) => !c.traits.includes(Ts[0]));
      return activeTraits(traitCounts(u, holder ? [{ trait: Ts[0] }] : [])).map(([t]) => t);
    }
    const em = reassign(
      u,
      Ts.map((t) => ({ trait: t, holder: null })),
    );
    return activeTraits(traitCounts(u, em)).map(([t]) => t);
  }
  const fitsShop = (u, cap) => {
    const byCost = {};
    for (const c of u) byCost[c.cost] = (byCost[c.cost] ?? 0) + 1;
    return Object.entries(byCost).every(([k, n]) => n <= (cap[k] ?? 0));
  };
  function ladderPath(finalUnits, T, level) {
    const Ts = Array.isArray(T) ? T : T ? [T] : [];
    const key = Ts.length ? Ts.join("+") : "null";
    const finalIds = new Set(finalUnits.map((c) => c.id));
    const boards = { [level]: finalUnits };
    for (let lv = level - 1; lv >= LADDER_START; lv--) {
      const cap = SHOP_CAP[lv];
      const next = new Set(boards[lv + 1].map((c) => c.id));
      boards[lv] = search({
        size: lv,
        candidates: pool.filter((c) => cap[c.cost]),
        prefer: boards[lv + 1].filter((c) => cap[c.cost]),
        seed: hash(`path-${key}-${level}-${lv}`),
        restarts: 60,
        steps: 500,
        score: (u) => [
          fitsShop(u, cap) ? 1 : 0,
          ladderActive(u, Ts).length + KEEP_WEIGHT * u.filter((c) => next.has(c.id)).length,
          u.filter((c) => finalIds.has(c.id)).length,
          -u.reduce((a, c) => a + c.cost, 0),
        ],
      });
    }
    const steps = [];
    let prev = [];
    let done = 0;
    let holder = null;
    let held = Ts.map((t) => ({ trait: t, holder: null }));
    for (let lv = LADDER_START; lv <= level; lv++) {
      const units = boards[lv];
      const cap = SHOP_CAP[lv] ?? SHOP_CAP[10];
      const active = ladderActive(units, Ts);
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
          Ts.length !== 1
            ? null
            : ((holder && ids.has(holder) ? holder : null) ??
              [...units].filter((c) => !c.traits.includes(Ts[0])).sort((a, b) => b.cost - a.cost)[0]?.id ??
              null),
        // phương án thay thế cho từng tướng mới: giữ nguyên số Tộc/Hệ, vẫn có trong shop ở cấp này
        alternatives: Object.fromEntries(
          add.map((c) => [
            c.id,
            pool
              .filter((x) => !ids.has(x.id) && !prevIds.has(x.id) && cap[x.cost])
              .map((x) => units.map((y) => (y === c ? x : y)))
              .filter((u) => fitsShop(u, cap) && ladderActive(u, Ts).length >= active.length)
              .map((u) => u.find((y) => !ids.has(y.id)))
              .sort(
                (a, b) =>
                  Number(finalIds.has(b.id)) - Number(finalIds.has(a.id)) ||
                  a.cost - b.cost ||
                  a.id.localeCompare(b.id),
              )
              .slice(0, 3)
              .map((x) => x.id),
          ]),
        ),
      });
      // bàn cờ đầy đủ của cấp này (Tộc/Hệ, Ấn, chủ lực, vị trí) để hiển thị khi chọn cấp
      const st = steps.at(-1);
      // nhiều Ấn: giữ người đeo cũ nếu còn trên bàn
      if (Ts.length > 1) held = reassign(units, held);
      const em = Ts.length === 1 ? (st.emblemHolder ? [{ trait: Ts[0], holder: st.emblemHolder }] : []) : held;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { units: _sorted, ...desc } = describe(units, em);
      Object.assign(st, desc, extras(units, Ts.length === 1 ? Ts[0] : null));
      if (hit.length) done = hit.at(-1);
      holder = st.emblemHolder;
      prev = units;
    }
    return steps;
  }

  // ---------- 4. Tướng mở khóa: đội hình trước và sau khi mở khóa Smeech, Rakan, Baron Nashor, Sona.
  const champById = new Map(set.champions.map((c) => [c.id, c]));
  const tierSum = (units, emblems = []) =>
    activeTraits(traitCounts(units, emblems)).reduce((s, [t, c]) => s + tierOf(t, c), 0);
  /** Giữ các Ấn (theo Tộc/Hệ), đổi người đeo nếu tướng cũ không còn trên bàn. */
  function reassign(units, emblems, prefer = null) {
    const load = new Map();
    return emblems
      .map((e) => {
        const ok = (c) => !c.traits.includes(e.trait) && (load.get(c.id) ?? 0) < 3;
        // ưu tiên đeo cho chủ lực đề xuất, rồi giữ người đeo cũ, rồi tướng đắt nhất
        const h =
          units.find((c) => c.id === prefer && ok(c)) ??
          units.find((c) => c.id === e.holder && ok(c)) ??
          units.filter(ok).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0];
        if (!h) return null;
        load.set(h.id, (load.get(h.id) ?? 0) + 1);
        return { trait: e.trait, holder: h.id };
      })
      .filter(Boolean);
  }
  /** Bàn cờ mạnh nhất có các tướng bắt buộc, ưu tiên giữ tướng của bước trước (focus: Tộc/Hệ cần đẩy cao). */
  function boardFor({
    size,
    forced = [],
    keep = [],
    emblems = [],
    seed,
    focus = null,
    focusCap = Infinity,
    jazzTier = 0,
  }) {
    const keepIds = new Set(keep.map((c) => c.id));
    return search({
      size,
      forced,
      prefer: keep.filter((c) => !forced.includes(c)),
      seed: hash(seed),
      restarts: 80,
      steps: 700,
      score: (u) => {
        const em = reassign(u, emblems);
        const f = focus ? Math.min(focusCap, tierOf(focus, traitCounts(u, em).get(focus) ?? 0)) : 0;
        // sức mạnh = tổng bậc Tộc/Hệ + giá tướng (tướng đắt mạnh hơn) + giữ tướng của bước trước
        const cost = u.reduce((a, c) => a + Math.min(c.cost, 5), 0);
        // jazzTier: đúng mốc Jazz yêu cầu, rồi chỉ số Jazz cao nhất (theo số Tộc/Hệ kích hoạt)
        const jz = jazzTier ? jazzBuff(u, em) : null;
        return [
          ...(jz ? [jz.tier === jazzTier ? 1 : 0, jz.value] : []),
          f,
          tierSum(u, em) + 0.3 * cost + 1.2 * u.filter((c) => keepIds.has(c.id)).length,
          cost,
        ];
      },
    });
  }
  /** Một bước trong lộ trình mở khóa (cùng dạng với bước của Thứ Hạng Tộc Hệ). */
  function unlockStep({
    units,
    prev = [],
    emblems = [],
    label,
    level,
    note,
    carry = null,
    target = null,
    keepHolder = false,
  }) {
    const ex = extras(units, null);
    if (carry && units.some((c) => c.id === carry)) Object.assign(ex, { carry, positions: placeUnits(units, carry) });
    // keepHolder: giữ Ấn trên tướng lõi (bàn mở khóa), không thì đeo cho chủ lực
    const em = reassign(units, emblems, keepHolder ? null : ex.carry);
    const ids = new Set(units.map((c) => c.id));
    const prevIds = new Set(prev.map((c) => c.id));
    const d = describe(units, em);
    const score = tierSum(units, em);
    const add = units.filter((c) => !prevIds.has(c.id));
    return {
      level,
      label,
      note,
      milestones: [],
      active: d.traits.map((t) => t.trait),
      viaEmblem: [],
      emblemHolder: null,
      remove: prev.filter((c) => !ids.has(c.id)).map((c) => c.id),
      add: add.map((c) => c.id),
      // phương án thay thế: tướng có trong shop, giữ nguyên tổng bậc Tộc/Hệ
      alternatives: Object.fromEntries(
        add
          .filter((c) => c.id !== target && pool.includes(c))
          .map((c) => [
            c.id,
            pool
              .filter((x) => !ids.has(x.id) && !prevIds.has(x.id) && x.cost <= c.cost)
              .filter(
                (x) =>
                  tierSum(
                    units.map((y) => (y === c ? x : y)),
                    em,
                  ) >= score,
              )
              .sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))
              .slice(0, 3)
              .map((x) => x.id),
          ]),
      ),
      ...d,
      ...ex,
    };
  }
  const champObjs = (ids) => ids.map((id) => champById.get(id));

  /** Lộ trình Smeech cho một lõi 8 tướng (c.units, c.emblems): đầu/giữa trận → mở khóa → có Smeech → cấp 10. */
  function smeechPath(c) {
    if (!smeech) return c;
    const core = champObjs(c.units);
    const coreEm = c.emblems;
    // ô thứ 9: tướng mạnh nhất thêm vào lõi (không cần cho điều kiện mở khóa)
    const u0 = boardFor({
      size: 9,
      forced: core,
      emblems: coreEm,
      seed: `${c.id}-free`,
    });
    const free = u0.find((x) => !core.includes(x));
    // Smeech mang Jazz: đội hình tối ưu kích hoạt ít nhất mốc đầu của Jazz (2) sau khi mở khóa
    const jazz = { focus: "DA_Jazz19", focusCap: 1 };
    const direct = [...core, smeech];
    const jazzOk = (u) => tierOf("DA_Jazz19", traitCounts(u, reassign(u, coreEm)).get("DA_Jazz19") ?? 0) > 0;
    const u1 = jazzOk(direct)
      ? direct
      : boardFor({
          size: 9,
          forced: [smeech],
          keep: core,
          emblems: coreEm,
          seed: `${c.id}-s9`,
          ...jazz,
        });
    const coreNames = core.map((x) => x.name).join(", ");
    // đầu và giữa trận (cấp 3 đến 8): lộ trình theo tỉ lệ shop, giữ tướng để tiến tới lõi mở khóa
    const early = ladderPath(
      u0,
      coreEm.map((e) => e.trait),
      LEVEL_SMEECH,
    )
      .filter((st) => st.level < LEVEL_SMEECH)
      .map((st) => ({
        ...st,
        milestones: [],
        badge: `${st.activeNonUnique}/${NEED}`,
        note: `Kích hoạt ${st.activeNonUnique}/${NEED} Tộc/Hệ không độc nhất, giữ tướng để tiến tới lõi mở khóa Smeech.`,
      }));
    const lastEarly = early.length ? champObjs(early.at(-1).units) : [];
    // Cấp 10: một bàn cho mỗi mốc Jazz (2, 3, 4) để người chơi xoay tua theo tướng đang có
    const fmt = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
    const jazzBoards = [1, 2, 3]
      .map((t) => {
        const u = boardFor({
          size: 10,
          forced: [smeech],
          keep: u1,
          emblems: coreEm,
          seed: `${c.id}-j${t}`,
          jazzTier: t,
        });
        return { t, u, b: jazzBuff(u, reassign(u, coreEm)) };
      })
      .filter((x) => x.b.tier === x.t);
    const best = Math.max(...jazzBoards.map((x) => x.b.value));
    const jazzSteps = jazzBoards.map(({ u, b }, i) => ({
      ...unlockStep({
        units: u,
        prev: i ? jazzBoards[i - 1].u : u1,
        emblems: coreEm,
        level: 10,
        // phân biệt mốc Jazz có Ấn Jazz góp vào hay chỉ bằng tướng
        label: `${b.jazz} Jazz${jazzNative(u) < b.jazz ? " + Ấn" : ""}`,
        note:
          `Cấp 10, ${b.jazz} Jazz (${
            jazzNative(u) < b.jazz ? `${jazzNative(u)} tướng Jazz + Ấn Jazz` : "không cần Ấn Jazz"
          }) × ${b.traits} Tộc/Hệ: cả đội +${fmt(b.hp)}% Máu, +${fmt(b.amp)}% Khuếch Đại Sát Thương.` +
          (b.value === best && jazzBoards.length > 1 ? " Chỉ số Jazz cao nhất." : ""),
        carry: smeech.id,
        target: smeech.id,
      }),
      badge: b.value === best && jazzBoards.length > 1 ? "Mạnh nhất" : undefined,
      jazz: {
        emblem: jazzNative(u) < b.jazz,
        count: b.jazz,
        traits: b.traits,
        hp: b.hp,
        amp: b.amp,
        best: b.value === best,
      },
    }));
    c.path = [
      ...early,
      unlockStep({
        units: u0,
        prev: lastEarly,
        emblems: coreEm,
        level: 9,
        label: "Mở khóa",
        keepHolder: true,
        note: `Cấp 9: 8 tướng lõi (${coreNames}) đã đủ 9 Tộc/Hệ không độc nhất. Ô thứ 9 đặt tướng mạnh bất kỳ.`,
      }),
      unlockStep({
        units: u1,
        prev: u0,
        emblems: coreEm,
        level: 9,
        label: "Có Smeech",
        note:
          u1 === direct
            ? `Smeech xuất hiện: cho vào ô tự do thay ${free?.name ?? "tướng thứ 9"}, không phải bán tướng lõi. Đủ 2 Jazz.`
            : "Smeech xuất hiện: cho vào ô tự do và đổi thêm tướng để giữ ít nhất 2 Jazz.",
        carry: smeech.id,
        target: smeech.id,
      }),
      ...jazzSteps,
    ];
    const unlockAt = early.length;
    if (free) {
      c.path[unlockAt].flexSlots = [free.id];
      c.path[unlockAt].flexLabel = "Ô tự do, nhường cho Smeech khi mở khóa";
    }
    c.core = core.map((x) => x.id);
    return c;
  }

  /** Đội hình Thứ Hạng Tộc Hệ cho các Ấn đang có (Ts) ở cấp level, kèm lộ trình theo cấp. */
  /**
   * mode "high": đạt mốc cao nhất (nhiều Tộc/Hệ nhất). mode "jazz": có Jazz, tối ưu chỉ số Jazz
   * (số Tộc/Hệ × % mỗi Tộc/Hệ theo mốc Jazz) để tận dụng Lõi.
   */
  function ladderPlan(Ts, level, mode = "high") {
    const key = Ts.join("+");
    const emb = (u) => {
      if (Ts.length === 1) {
        const h = holderFor(u, Ts[0]);
        return h ? [{ trait: Ts[0], holder: h.id }] : [];
      }
      return reassign(
        u,
        Ts.map((t) => ({ trait: t, holder: null })),
      );
    };
    const units = search({
      size: level,
      score: (u) => {
        const counts = traitCounts(u, emb(u));
        // Ấn đã nhận phải được dùng: Tộc/Hệ của Ấn kích hoạt trước, rồi mới tới số Tộc/Hệ
        const used = Ts.filter((t) => tierOf(t, counts.get(t) ?? 0) > 0).length;
        const cost = u.reduce((s, c) => s + c.cost, 0);
        if (mode === "jazz") {
          const jz = jazzBuff(u, emb(u));
          return [used, jz.tier > 0 ? 1 : 0, jz.value, activeTraits(counts).length, cost];
        }
        return [used, activeTraits(counts).length, cost];
      },
      seed: hash(`ladder-${mode === "jazz" ? "jazz-" : ""}${level}-${key}`),
      prefer: pool.filter((c) => Ts.some((t) => c.traits.includes(t)) || (mode === "jazz" && c.traits.includes(JAZZ))),
      restarts: 90,
      steps: 800,
    });
    const d = describe(units, emb(units));
    const reached = LADDER_MILESTONES.filter((m) => m <= d.activeNonUnique).pop() ?? null;
    const jz = jazzBuff(units, emb(units));
    return {
      mode,
      jazz: jz.tier ? { count: jz.jazz, traits: jz.traits, hp: jz.hp, amp: jz.amp } : null,
      level,
      trait: Ts[0],
      traits: d.traits,
      emblemCount: Ts.length,
      milestones: LADDER_MILESTONES,
      reached,
      path: ladderPath(units, Ts, level),
      ...d,
      ...extras(units, null),
    };
  }

  /** Đội hình mở khóa Smeech khi đã có sẵn các Ấn Ts (lõi 8 tướng + lộ trình). */
  function smeechPlan(Ts, keep = []) {
    // tướng người chơi đã có kể cả tướng phải mở khóa (không bán trong shop): tạm cho vào danh sách tướng dùng được
    const extra = keep.map((id) => champById.get(id)).filter((c) => c && c.cost > 0 && !pool.includes(c));
    pool.push(...extra);
    try {
      const c = {
        level: LEVEL_SMEECH,
        emblemCount: Ts.length,
        ...smeechComp(Ts.length, Ts, [], keep),
      };
      return smeechPath(c);
    } finally {
      pool.splice(pool.length - extra.length, extra.length);
    }
  }

  // ---------- 5. Collab: mỗi trận 1 nhóm 5–6 tướng mang Collab (set đã được gắn bằng withCollab).
  // Sona mở khóa khi tướng Collab được truyền cảm hứng 20 lần trong giao tranh người chơi, yêu cầu cấp 10.
  // Không cần kích hoạt mốc Collab: chỉ cần tướng Collab trên sân (Shan xác nhận 07/12/2026).
  // Lộ trình: cấp 7 bàn thủ chắc nhiều tướng Collab (tích lượt truyền cảm hứng) → cấp 8–9 lõi Smeech dựng từ bàn đó
  // → có Smeech → cấp 10 → có Sona: Smeech + Sona chơi exodia (nhiều Tộc/Hệ) + Jazz, mỗi mốc Jazz một bàn.
  const COLLAB = "DA_Collab19";
  const SONA_NEED = 20;
  const SONA_BANDS = ["DA_Heartsteel19", "DA_IonicSpark19", "DA_KDA19", "DA_Pentakill19", "DA_TrueDamage19"];
  const collabN = (u) => u.filter((c) => c.traits.includes(COLLAB)).length;
  const frontN = (u) => u.filter(isFront).length;
  // Hướng đồ đầu trận (Shan, 07/12/2026): đồ phép hoặc đồ vật lý → bàn đầu và giữa trận có chủ lực hợp đồ.
  // Loại sát thương lấy từ vai trò tướng (doihinhtft): "... Phép", "... Vật Lý", "Hỗn Hợp" hợp cả hai.
  const isCarry = (c) => !!c.role && !/Đỡ Đòn/.test(c.role);
  // Đồ phải chuyển được cho chủ lực cuối: Smeech là đấu sĩ vật lý nên hướng vật lý chỉ dùng Đấu Sĩ Vật Lý;
  // Sona là pháp sư (đổi SMCK, Tốc Độ Đánh thành SMPT) nên hướng phép dùng tướng phép gây sát thương từ xa, không dùng đấu sĩ phép
  const fitsDmg = (c, dmg) => {
    const r = c.role ?? "";
    if (!dmg) return true;
    // ba loại đồ (Shan, 09/12/2026): phép (đánh xa), vật lý (đánh xa), đấu sĩ vật lý
    if (dmg === "bruiser") return r === "Đấu Sĩ Vật Lý";
    if (dmg === "ad") return r.endsWith("Vật Lý") && !/Đấu Sĩ|Đỡ Đòn/.test(r);
    return /Hỗn Hợp/.test(r) || (r.endsWith("Phép") && !/Đấu Sĩ|Đỡ Đòn/.test(r));
  };
  // carryId: tướng Collab 4–5 vàng của nhóm làm chủ lực ở cấp 8–9 (Shan, 08/12/2026)
  /**
   * @param {string[]} groupIds
   * @param {string} [key]
   * @param {string | null} [dmg]
   * @param {string | null} [carryId]
   * @param {string[]} [emblemTraits]
   */
  function collabPlan(groupIds, key = groupIds.join("+"), dmg = null, carryId = null, emblemTraits = []) {
    // Ấn người chơi đang có (1–3 Ấn ngẫu nhiên): cộng vào Tộc/Hệ của mọi bàn, đeo cho tướng chưa có Tộc/Hệ đó
    const ET = [...emblemTraits].sort();
    const em = (u) =>
      ET.length
        ? (fixedEmblems(u, ET) ??
          reassign(
            u,
            ET.map((t) => ({ trait: t, holder: null })),
          ))
        : [];
    // khi chấm điểm chỉ cần biết Ấn có người đeo được không (≤ 3 Ấn nên luôn đủ chỗ): nhanh hơn chọn người đeo
    const emS = (u) =>
      ET.length ? ET.filter((t) => u.some((c) => !c.traits.includes(t))).map((t) => ({ trait: t, holder: null })) : [];
    const cnt = (u) => traitCounts(u, emS(u));
    const emUsed = (u) => {
      const c = cnt(u);
      return ET.filter((t) => tierOf(t, c.get(t) ?? 0) > 0).length;
    };
    const X = carryId ? champById.get(carryId) : null;
    if (X) dmg = (X.role ?? "").endsWith("Phép") ? "ap" : /Đấu Sĩ/.test(X.role ?? "") ? "bruiser" : "ad";
    key = (X ? `${key}-carry-${X.id}` : dmg ? `${key}-${dmg}` : key) + (ET.length ? `-e-${ET.join("+")}` : "");
    // tướng cầm đồ đầu trận: cùng loại đồ với chủ lực (cùng loại sát thương, cùng là đấu sĩ hay đánh xa)
    const melee = (c) => /Đấu Sĩ/.test(c.role ?? "");
    const match = X
      ? (c) =>
          /Hỗn Hợp/.test(c.role ?? "") ||
          ((c.role ?? "").endsWith((X.role ?? "").endsWith("Phép") ? "Phép" : "Vật Lý") && melee(c) === melee(X))
      : (c) => fitsDmg(c, dmg);
    const cN = (u) => (dmg ? u.filter((c) => isCarry(c) && match(c)).length : 0);
    const dC = (u) =>
      X && u.includes(X)
        ? X.id
        : dmg
          ? (u.filter((c) => isCarry(c) && match(c)).sort((a, b) => b.cost - a.cost || a.id.localeCompare(b.id))[0]
              ?.id ?? null)
          : null;
    let keepCarry = X;
    const withX = (list) => (keepCarry && !list.includes(keepCarry) ? [...list, keepCarry] : list);
    const group = groupIds.map((id) => champById.get(id)).filter(Boolean);
    const sona = set.champions.find((c) => /sona/i.test(c.id));
    const cap7 = SHOP_CAP[7];
    const early = (c) => c.traits.includes(COLLAB) && cap7[c.cost];
    // Lõi 8 tướng mở khóa Smeech: đủ 9 Tộc/Hệ, Collab kích hoạt, giữ được nhiều tướng Collab có sẵn từ cấp 7
    // Jazz từ đầu trận (Shan, 07/12/2026): mỗi Tộc/Hệ kích hoạt được Jazz buff thêm cho cả đội
    const jazzOk = (u) => tierOf(JAZZ, cnt(u).get(JAZZ) ?? 0) > 0;
    const core = search({
      size: LEVEL_SMEECH - 1,
      forced: withX([]),
      seed: hash(`collab-core-${key}`),
      prefer: group,
      restarts: 150,
      steps: 1000,
      score: (u) => {
        const active = activeTraits(cnt(u)).length;
        return [
          Math.min(active, NEED),
          emUsed(u),
          jazzOk(u) ? 1 : 0,
          Math.min(cN(u), 2),
          Math.min(u.filter(early).length, 5) + Math.min(frontN(u), 3),
          jazzBuff(u, emS(u)).value / 4 + tierSum(u, emS(u)) + 0.3 * u.reduce((s, c) => s + Math.min(c.cost, 5), 0),
          active,
        ];
      },
    });
    const coreIds = new Set(core.map((c) => c.id));
    // Tướng cầm đồ ở cấp 9 (chủ lực). Bàn cấp 4–8 đưa đồ cho tướng cùng loại đồ giữ hộ, ưu tiên chính tướng đó.
    const C9 = champById.get(dC(core)) ?? null;
    // đồ vật lý đánh xa không chuyển được cho Smeech (đấu sĩ) hay Sona (phép): giữ chủ lực cấp 9 đến cuối trận
    if (!X && dmg === "ad" && C9) keepCarry = C9;
    // một tướng giữ đồ hộ suốt đầu và giữa trận: giữ người cũ nếu còn trên bàn, đến khi chủ lực cấp 9 vào bàn
    const holders = new Map();
    const holderAt = (u) => holders.get(u) ?? (C9 && u.includes(C9) ? C9.id : dC(u));
    // Cấp 7: bàn thủ (≥ 3 tướng đỡ đòn), Collab kích hoạt, chỉ dùng tướng có trong shop ở cấp 7, giữ tướng của lõi
    const shopBoard = (size, keepSets, seed, hold = null) => {
      const cap = SHOP_CAP[size];
      // chủ lực Collab vào bàn từ cấp 8 nếu shop có thể ra; tướng giữ đồ hộ ở lại bàn nếu shop có thể ra
      const forced = [...(X && size >= 8 && cap[X.cost] ? [X] : [])];
      if (hold && cap[hold.cost] && !forced.includes(hold)) forced.push(hold);
      return search({
        size,
        forced,
        candidates: pool.filter((c) => cap[c.cost]),
        prefer: [...new Set(keepSets.flatMap(([u]) => u))].filter((c) => cap[c.cost]),
        seed: hash(seed),
        restarts: 90,
        steps: 700,
        score: (u) => [
          fitsShop(u, cap) ? 1 : 0,
          jazzOk(u) ? 1 : 0,
          Math.min(cN(u), 2),
          C9 && cap[C9.cost] && u.includes(C9) ? 1 : 0,
          Math.min(collabN(u), 5),
          Math.min(frontN(u), 3),
          jazzBuff(u, emS(u)).value / 4 +
            tierSum(u, emS(u)) +
            0.3 * u.reduce((s, c) => s + c.cost, 0) +
            keepSets.reduce((s, [k, w]) => s + w * u.filter((c) => k.includes(c)).length, 0),
        ],
      });
    };
    const b7 = shopBoard(7, [[core, 1.5]], `collab-7-${key}`);
    // tướng giữ đồ hộ của bàn cấp 7 (chủ lực cấp 9 nếu đã có), giữ nguyên ở cấp 8 và các cấp trước nếu shop ra được
    const H7 = champById.get(C9 && b7.includes(C9) ? C9.id : dC(b7)) ?? null;
    const b8 = shopBoard(
      8,
      [
        [core, 1.5],
        [b7, 1],
      ],
      `collab-8-${key}`,
      H7,
    );
    const EM = ET.map((t) => ({ trait: t, holder: null }));
    const u9 = boardFor({ size: 9, forced: core, emblems: EM, seed: `collab-9-${key}` });
    const free = u9.find((x) => !coreIds.has(x.id));
    // Smeech mang Jazz: giữ ít nhất mốc đầu của Jazz
    const direct = [...core, smeech];
    const s9 =
      smeech && jazzOk(direct)
        ? direct
        : boardFor({
            size: 9,
            emblems: EM,
            forced: withX([smeech]),
            keep: core,
            seed: `collab-s9-${key}`,
            focus: JAZZ,
            focusCap: 1,
          });
    const s10 = boardFor({
      size: 10,
      emblems: EM,
      forced: withX([smeech]),
      keep: s9,
      seed: `collab-s10-${key}`,
      focus: JAZZ,
      focusCap: 1,
    });
    // Sona + Smeech: exodia + Jazz. Mỗi mốc Jazz (2, 3, 4) một bàn, chọn ban nhạc cho Sona có chỉ số Jazz cao nhất
    const sonaBoards = [1, 2, 3]
      .map((t) => {
        const opts = SONA_BANDS.filter((b) => traitById.has(b)).map((band) => {
          const sonaB = { ...sona, traits: [...sona.traits, band] };
          const u = boardFor({
            size: 10,
            emblems: EM,
            forced: withX([smeech, sonaB]),
            keep: s10,
            seed: `collab-sona-${key}-${band}-j${t}`,
            jazzTier: t,
          });
          return { t, band, u, b: jazzBuff(u, em(u)) };
        });
        const ok = opts.filter((o) => o.b.tier === t);
        return ok.sort((x, y) => y.b.value - x.b.value || x.band.localeCompare(y.band))[0] ?? null;
      })
      .filter(Boolean);
    const bestJazz = Math.max(...sonaBoards.map((x) => x.b.value));
    const best = sonaBoards.find((x) => x.b.value === bestJazz);
    const tname = (t) => traitById.get(t)?.name ?? t;
    const fmt = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
    const fights = (u) => Math.ceil(SONA_NEED / Math.max(1, collabN(u)));
    const collabNames = (u) =>
      u
        .filter((c) => c.traits.includes(COLLAB))
        .map((c) => c.name)
        .join(", ");
    // Ước tính: mỗi tướng Collab trên sân được truyền cảm hứng 1 lần mỗi giao tranh người chơi (chưa kiểm chứng)
    const inspire = (u) =>
      collabN(u) > 0
        ? `${collabN(u)} tướng Collab (${collabNames(u)}): ước tính tích ${collabN(u)} lượt truyền cảm hứng mỗi giao tranh người chơi, đủ ${SONA_NEED} lượt sau khoảng ${fights(u)} giao tranh.`
        : "Chưa có tướng Collab trên sân.";
    const keepUp = (u) =>
      collabN(u)
        ? `Đã đủ ${SONA_NEED} lượt truyền cảm hứng thì bỏ được tướng Collab (${collabNames(u)}) để thay tướng mạnh hơn; chưa đủ thì giữ chúng trên sân.`
        : `Đã đủ ${SONA_NEED} lượt truyền cảm hứng từ cấp 7–8, không cần tướng Collab nữa.`;
    // Đầu và giữa trận (cấp 4–6): lập kế hoạch ngược từ bàn cấp 7, giữ Jazz và tướng Collab
    const leadBoards = [];
    for (let lv = 6, next = b7; lv >= 4; lv--) {
      next = shopBoard(lv, [[next, 1.5]], `collab-${lv}-${key}`, H7);
      leadBoards.unshift(next);
    }
    const jazzText = (u) => {
      const jz = jazzBuff(u, em(u));
      return jz.tier
        ? `${jz.jazz} Jazz × ${jz.traits} Tộc/Hệ: cả đội +${fmt(jz.hp)}% Máu, +${fmt(jz.amp)}% Khuếch Đại Sát Thương.`
        : "Chưa đủ 2 tướng Jazz.";
    };
    const KIND = { ap: "phép", ad: "vật lý (đánh xa)", bruiser: "đấu sĩ vật lý" };
    const itemText = (u) => {
      const c = champById.get(holderAt(u));
      if (!X && C9)
        return c === C9
          ? `Đồ ${KIND[dmg]} dồn cho ${C9.name}, chủ lực đến cấp 9.`
          : c
            ? `Đồ ${KIND[dmg]} đưa cho ${c.name} giữ hộ, cấp 9 chuyển cho ${C9.name} (cùng loại đồ).`
            : `Gom đồ ${KIND[dmg]} cho ${C9.name}, chủ lực cấp 9.`;
      if (X)
        return c === X
          ? `${X.name} (Collab ${X.cost} vàng) làm chủ lực: dồn đồ cho ${X.name}.`
          : c
            ? `Đồ đầu trận đưa cho ${c.name}, cấp 8–9 chuyển cho ${X.name} (Collab ${X.cost} vàng) làm chủ lực.`
            : `Gom đồ cho ${X.name} (Collab ${X.cost} vàng), chủ lực từ cấp 8–9.`;
      return c
        ? `Đồ ${dmg === "ad" ? "đấu sĩ vật lý" : "phép"} đầu trận đưa cho ${c.name}${dmg === "ad" ? ", sau này chuyển cho Smeech" : ", sau này chuyển cho Sona"}.`
        : "";
    };
    {
      let prev = null;
      for (const u of [...leadBoards, b7, b8]) {
        const h = C9 && u.includes(C9) ? C9.id : prev && u.some((c) => c.id === prev) ? prev : dC(u);
        holders.set(u, h);
        prev = h;
      }
    }
    const lead = leadBoards.map((u, i) => ({
      ...unlockStep({
        units: u,
        emblems: em(u),
        prev: i ? leadBoards[i - 1] : [],
        level: 4 + i,
        note: `Đầu và giữa trận: giữ 2 tướng Jazz cùng tướng Collab của trận để tiến tới bàn cấp 7.${dmg ? ` ${itemText(u)}` : ""} ${jazzText(u)} ${inspire(u)}`,
        carry: holderAt(u),
      }),
      label: undefined,
      badge: `${collabN(u)} Collab`,
    }));
    const lastLead = lead.length ? champObjs(lead.at(-1).units) : [];
    const coreNames = core.map((x) => x.name).join(", ");
    const steps = [
      ...lead,
      {
        ...unlockStep({
          units: b7,
          emblems: em(b7),
          prev: lastLead,
          level: 7,
          label: "Thủ",
          note: `Giai đoạn 1: bàn thủ chắc (${frontN(b7)} tướng đỡ đòn) có Jazz để giữ máu, đồng thời tích lượt cho Sona (không cần kích mốc Collab, chỉ cần tướng Collab ra sân).${dmg ? ` ${itemText(b7)}` : ""} ${jazzText(b7)} ${inspire(b7)}`,
          carry: holderAt(b7),
        }),
        badge: `${collabN(b7)} Collab`,
      },
      {
        ...unlockStep({
          units: b8,
          emblems: em(b8),
          prev: b7,
          level: 8,
          label: "Cấp 8",
          note: `Giai đoạn 2: chuyển dần sang lõi mở khóa Smeech, giữ Jazz và tướng Collab trên sân.${dmg ? ` ${itemText(b8)}` : ""} ${jazzText(b8)} ${inspire(b8)}`,
          carry: holderAt(b8),
        }),
        badge: `${activeTraits(cnt(b8)).length}/${NEED}`,
      },
      unlockStep({
        units: u9,
        emblems: em(u9),
        prev: b8,
        level: 9,
        label: "Mở khóa",
        note: `Cấp 9: 8 tướng lõi (${coreNames}) đủ ${NEED} Tộc/Hệ không độc nhất${ET.length ? ` (tính cả Ấn ${ET.map(tname).join(", ")})` : ""}. Ô thứ 9 đặt tướng mạnh bất kỳ.${X ? ` ${itemText(u9)}` : ""} ${keepUp(u9)}`,
        carry: C9?.id ?? dC(u9),
      }),
      unlockStep({
        units: s9,
        emblems: em(s9),
        prev: u9,
        level: 9,
        label: "Có Smeech",
        note:
          s9 === direct
            ? `Smeech xuất hiện: cho vào ô tự do thay ${free?.name ?? "tướng thứ 9"}, không phải bán tướng lõi.`
            : "Smeech xuất hiện: cho vào ô tự do và đổi thêm tướng để giữ ít nhất 2 Jazz.",
        carry: dmg === "ad" && keepCarry ? keepCarry.id : smeech?.id,
        target: smeech?.id,
      }),
      unlockStep({
        units: s10,
        emblems: em(s10),
        prev: s9,
        level: 10,
        label: "Cấp 10",
        note: `Lên cấp 10 (điều kiện còn lại của Sona). ${keepUp(s10)}`,
        carry: dmg === "ad" && keepCarry ? keepCarry.id : smeech?.id,
        target: smeech?.id,
      }),
      ...sonaBoards.map(({ u, band, b }, i) => {
        const sonaB = u.find((c) => /sona/i.test(c.id));
        const strongest = b.value === bestJazz && sonaBoards.length > 1;
        return {
          ...unlockStep({
            units: u,
            emblems: em(u),
            prev: i ? sonaBoards[i - 1].u : s10,
            level: 10,
            label: `Sona ${b.jazz} Jazz`,
            note:
              `Sona xuất hiện: chơi exodia + Jazz cùng Smeech. Khi triển khai Sona, chọn ban nhạc ${tname(band)}. ` +
              `${b.jazz} Jazz × ${b.traits} Tộc/Hệ: cả đội +${fmt(b.hp)}% Máu, +${fmt(b.amp)}% Khuếch Đại Sát Thương.` +
              (strongest ? " Chỉ số Jazz cao nhất." : "") +
              " Không cần giữ tướng Collab nữa." +
              (dmg === "bruiser"
                ? " Đồ đấu sĩ vật lý chuyển cho Smeech, Sona dùng đồ phép."
                : dmg === "ap"
                  ? " Đồ phép chuyển cho Sona (Sona đổi SMCK và Tốc Độ Đánh thành SMPT)."
                  : dmg === "ad" && keepCarry
                    ? ` ${keepCarry.name} giữ nguyên đồ vật lý, vẫn là chủ lực vật lý.`
                    : ""),
            carry: dmg === "bruiser" ? smeech?.id : dmg === "ad" && keepCarry ? keepCarry.id : sonaB?.id,
            target: sonaB?.id,
          }),
          badge: strongest ? "Mạnh nhất" : undefined,
          jazz: { emblem: false, count: b.jazz, traits: b.traits, hp: b.hp, amp: b.amp, best: b.value === bestJazz },
        };
      }),
    ];
    // đang tích lượt (đến cấp 8): thay tướng Collab thì chỉ thay bằng tướng Collab khác
    // từ cấp 9 thường đã đủ lượt cho Sona nên thay tự do
    for (const st of steps.filter((x) => x.level < 9))
      for (const [id, alts] of Object.entries(st.alternatives ?? {}))
        if (champById.get(id)?.traits.includes(COLLAB))
          st.alternatives[id] = alts.filter((x) => champById.get(x)?.traits.includes(COLLAB));
    const unlockAt = steps.findIndex((st) => st.label === "Mở khóa");
    if (free) {
      steps[unlockAt].flexSlots = [free.id];
      steps[unlockAt].flexLabel = "Ô tự do, nhường cho Smeech khi mở khóa";
    }
    const last = steps.at(-1);
    return {
      group: group.map((c) => c.id),
      dmg,
      carryUnit: X?.id ?? null,
      sonaBand: best.band,
      core: core.map((c) => c.id),
      ...last,
      level: 10,
      path: steps,
    };
  }

  /**
   * Xem trước tức thì (không tìm kiếm): đeo thêm Ấn lên các bàn có sẵn của một lộ trình rồi đếm lại Tộc/Hệ.
   * Dùng trong lúc trình duyệt đang tìm đội hình tối ưu cho Ấn đó.
   */
  function previewEmblems(comp, traits) {
    const redo = (st) => {
      const units = st.units.map((id) => champById.get(id)).filter(Boolean);
      const em = reassign(units, [...(st.emblems ?? []), ...traits.map((t) => ({ trait: t, holder: null }))], st.carry);
      const d = describe(units, em);
      return {
        ...st,
        emblems: d.emblems,
        traits: d.traits,
        activeNonUnique: d.activeNonUnique,
        active: d.traits.map((t) => t.trait),
      };
    };
    const path = (comp.path ?? []).map(redo);
    return { ...redo(comp), path };
  }

  return {
    previewEmblems,
    jazzBuff,
    ASSUMED_STARS,
    LEVEL_SMEECH,
    NEED,
    LADDER_MILESTONES,
    traitById,
    pool,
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
    smeechPlan,
    collabPlan,
    ladderPath,
    ladderPlan,
    boardFor,
    unlockStep,
    tierSum,
  };
}

/** Bản sao dữ liệu mùa với các tướng trong nhóm Collab của trận được gắn thêm Tộc/Hệ Collab. */
export function withCollab(set, ids, trait = "DA_Collab19") {
  const g = new Set(ids);
  return {
    ...set,
    champions: set.champions.map((c) =>
      g.has(c.id) && !c.traits.includes(trait) ? { ...c, traits: [...c.traits, trait] } : c,
    ),
  };
}
