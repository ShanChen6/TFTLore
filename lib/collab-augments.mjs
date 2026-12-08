/** Gợi ý Lõi Nâng Cấp (Lõi công nghệ) cho lộ trình Collab, dựa trên đội hình gợi ý của từng Lõi (doihinhtft). */

const norm = (s) =>
  s
    .replace(/\(.*?\)/g, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
const TIER_W = { S: 5, A: 4, B: 3, C: 2, D: 1 };
const KIND = { ap: "phép", ad: "vật lý đánh xa", bruiser: "đấu sĩ vật lý" };
/** Loại đồ theo vai trò (giống fitsDmg trong comp-engine). */
export const dmgOf = (role = "") =>
  role === "Đấu Sĩ Vật Lý"
    ? "bruiser"
    : /Hỗn Hợp/.test(role) || (role.endsWith("Phép") && !/Đấu Sĩ|Đỡ Đòn/.test(role))
      ? "ap"
      : role.endsWith("Vật Lý") && !/Đấu Sĩ|Đỡ Đòn/.test(role)
        ? "ad"
        : null;

/**
 * @param set dữ liệu mùa (champions, augments)
 * @param raw danh sách Lõi của doihinhtft (augments[], có extra.apiName, extra.relatedComps)
 * @returns hàm (comp) => [{ id, reason }]
 */
export function collabAugmentTips(set, raw) {
  const byName = new Map(set.champions.map((c) => [norm(c.name), c]));
  const augById = new Map((set.augments ?? []).map((a) => [a.id, a]));
  // đội hình gợi ý → các Lõi đi kèm
  const comps = new Map();
  for (const a of raw) {
    const id = a.extra?.apiName;
    if (!id || !augById.has(id) || augById.get(id).group === "hero") continue;
    for (const rc of a.extra?.relatedComps ?? []) {
      const units = rc.units.map((n) => byName.get(norm(n))).filter(Boolean);
      const e = comps.get(rc.name) ?? { name: rc.name, tier: rc.tier, units, augs: [] };
      e.augs.push(id);
      comps.set(rc.name, e);
    }
  }
  // Lõi thiên về một loại đồ (Gậy, Kiếm, Cung...): chỉ gợi ý cho lộ trình cùng loại đồ
  const itemFit = (id, dmg) => {
    const a = augById.get(id);
    const t = `${a.name} ${a.description}`;
    const ap = /Gậy|Thuật Sư|Sức Mạnh Phép|Nước Mắt|Mũ Tử Thần/.test(t);
    const ranged = /Cung|Xạ Thủ/.test(t);
    const ad = ranged || /Kiếm|Sức Mạnh Công Kích/.test(t);
    if (!dmg || ap === ad) return true;
    if (ap) return dmg === "ap";
    return ranged ? dmg === "ad" : dmg !== "ap";
  };
  const jazz = (set.augments ?? []).filter((a) => a.trait === "DA_Jazz19");
  const ladder = (set.augments ?? []).find((a) => /TraitLadder$/.test(a.id));

  return (c) => {
    const dmg = c.dmg ?? null;
    // tướng của lộ trình từ cấp 7 đến lúc mở khóa Smeech
    const route = new Set(c.path.filter((st) => st.level >= 7 && st.level <= 9).flatMap((st) => st.units));
    // Lõi tộc/hệ chỉ hợp khi tộc/hệ đó kích hoạt trong lộ trình; bỏ Lõi dồn một tộc/hệ (ngược exodia)
    const active = new Set(c.path.filter((st) => st.level >= 7 && st.level <= 9).flatMap((st) => st.active));
    const traitFit = (id) => {
      const a = augById.get(id);
      if (/^DA_Verticality/.test(id)) return false;
      return a.group !== "trait" || active.has(a.trait);
    };
    const best = new Map();
    for (const rc of comps.values()) {
      // Smeech có trong mọi lộ trình: không tính là trùng, chỉ cộng điểm exodia
      const same = rc.units.filter((u) => route.has(u.id) && !/smeech|sona/i.test(u.id));
      const exodia = rc.units.some((u) => /smeech/i.test(u.id));
      const carryDmg = dmgOf(rc.units[0]?.role);
      const match = dmg && carryDmg ? (carryDmg === dmg ? 1 : -1) : 0;
      if (same.length < 2 && !exodia) continue;
      const score = same.length * 2 + (TIER_W[rc.tier] ?? 0) + match * 3 + (exodia ? 2 : 0);
      for (const id of rc.augs) {
        const cur = best.get(id);
        // cộng dồn khi Lõi xuất hiện ở nhiều đội hình gần giống, giữ đội hình gần nhất để giải thích
        if (!cur) best.set(id, { score, total: score, rc, same, match });
        else {
          cur.total += Math.max(0, score) / 2;
          if (cur.score < score) Object.assign(cur, { score, rc, same, match });
        }
      }
    }
    const out = [];
    const add = (id, reason) => id && !out.some((o) => o.id === id) && out.push({ id, reason });
    // 1. Lõi dùng trong các đội hình gợi ý gần với lộ trình (trùng tướng, cùng loại đồ chủ lực)
    const perComp = new Map();
    const picks = [...best]
      .filter(([id, b]) => b.match >= 0 && itemFit(id, dmg) && traitFit(id))
      .sort((x, y) => y[1].total - x[1].total || x[0].localeCompare(y[0]))
      .filter(([, b]) => {
        // tối đa 3 Lõi từ cùng một đội hình gợi ý, để gợi ý đa dạng
        const n = perComp.get(b.rc.name) ?? 0;
        perComp.set(b.rc.name, n + 1);
        return n < 3;
      })
      .slice(0, 6);
    for (const [id, b] of picks) {
      const names = b.same.map((u) => u.name).join(", ");
      add(
        id,
        `Dùng trong đội hình ${b.rc.name} (hạng ${b.rc.tier})${
          b.match > 0 && dmg ? `, cùng hướng đồ ${KIND[dmg]}` : ""
        }${names ? `, trùng ${b.same.length} tướng: ${names}` : ""}.`,
      );
    }
    // 2. Exodia: kích mốc Tộc/Hệ liên tục, thêm Ấn để đủ 9 Tộc/Hệ mở khóa Smeech
    add(ladder?.id, "Đội hình nhiều Tộc/Hệ (exodia) kích mốc liên tục, kèm 1 Ấn để tiến tới 9 Tộc/Hệ mở khóa Smeech.");
    // 3. Jazz: lên mốc cao hơn, buff cả đội theo số Tộc/Hệ
    for (const a of jazz)
      add(
        a.id,
        a.tier
          ? "Thêm 1 Ấn Jazz: Jazz lên mốc cao hơn, cả đội nhận thêm Máu và Khuếch Đại Sát Thương theo số Tộc/Hệ."
          : "Tăng hiệu ứng Jazz của 2 tướng Jazz giữ từ đầu trận.",
      );
    return out.filter((o) => augById.has(o.id));
  };
}
