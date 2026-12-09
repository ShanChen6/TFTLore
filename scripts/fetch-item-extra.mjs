// Chỉ số + mô tả trang bị cho các mùa dùng hệ trang bị DA_ (Mùa 18, 19).
// CommunityDragon/Data Dragon không có mô tả và chỉ số của trang bị DA_, nên lấy từ
// tftacademy.com (API tài sản công khai của trang) rồi lưu vào data/preview/items-extra-<mùa>.json.
//
//   npm run data:items              # Mùa 18 và 19
//   npm run data:items -- 19        # chỉ Mùa 19
//
// Mô tả gốc là tiếng Anh. Bản dịch tiếng Việt nằm trong data/preview/item-desc-vi.json
// (khóa = câu tiếng Anh). Script liệt kê các câu chưa có bản dịch để bổ sung tay.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const API = "https://tftacademy.com/api/assets";
const SETS = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const TARGETS = SETS.length ? SETS : ["18", "19"];

/** Chuẩn hóa mô tả: bỏ thẻ, gộp dòng trống, bỏ dòng đếm trong trận ("Gold generated this game: 0"). */
export function normalizeDesc(text) {
  return (text ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !/^(Gold (generated|collected)[^:]*|Ally Healing):\s*\d*$/i.test(l) && !/^\d+%?$/.test(l))
    .join("\n");
}

async function getJson(url) {
  const res = await fetch(url, { headers: { "user-agent": "tftlore-data-script" } });
  if (!res.ok) throw new Error(`Tải ${url} thất bại: HTTP ${res.status}`);
  return res.json();
}

const STAT_KEYS = ["ad", "ap", "as", "crit", "hp", "ar", "mr", "mana", "manaRegen", "ov", "dr"];

async function main() {
  const vi = JSON.parse(await readFile(path.join(ROOT, "data/preview/item-desc-vi.json"), "utf8"));
  const missing = new Set();
  for (const setId of TARGETS) {
    const set = JSON.parse(await readFile(path.join(ROOT, `data/sets/set-${setId}.json`), "utf8"));
    const ours = new Set(set.items.map((i) => i.id));
    const [{ items }, { champions }] = await Promise.all([
      getJson(`${API}/items?set=${setId}`),
      getJson(`${API}/champions?set=${setId}`),
    ]);
    const champApi = new Map(champions.map((c) => [c.id, c.apiName]));
    const ourChamps = new Set(set.champions.map((c) => c.id));
    const out = {};
    for (const i of items) {
      if (!ours.has(i.apiName)) continue;
      const stats = Object.fromEntries(
        STAT_KEYS.filter((k) => typeof i.stats?.[k] === "number" && i.stats[k] !== 0).map((k) => [k, i.stats[k]]),
      );
      const desc = normalizeDesc(i.description);
      const recommended = (i.recommendedChampions ?? []).map((id) => champApi.get(id)).filter((id) => id && ourChamps.has(id));
      out[i.apiName] = {
        ...(Object.keys(stats).length ? { stats } : {}),
        ...(desc ? { desc } : {}),
        ...(recommended.length ? { recommended } : {}),
      };
      if (desc && !translate(desc, vi)) missing.add(desc);
    }
    const file = path.join(ROOT, `data/preview/items-extra-${setId}.json`);
    const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
    await writeFile(
      file,
      JSON.stringify(
        {
          _note:
            "Chỉ số, mô tả gốc (tiếng Anh) và tướng gợi ý của trang bị DA_. Sinh bởi `npm run data:items`; bản dịch ở item-desc-vi.json.",
          items: sorted,
        },
        null,
        1,
      ) + "\n",
    );
    const noData = set.items.filter((i) => !out[i.id]).map((i) => i.id);
    console.log(`Mùa ${setId}: ${Object.keys(out).length}/${set.items.length} trang bị.` + (noData.length ? ` Thiếu: ${noData.join(", ")}` : ""));
  }
  if (missing.size) {
    console.log(`\n${missing.size} mô tả chưa có bản dịch trong item-desc-vi.json:`);
    for (const m of missing) console.log(JSON.stringify(m));
  }
}

/** Giống lib/item-extra.ts: Ấn "The holder gains the X trait." dịch tự động, phần còn lại tra bảng. */
function translate(desc, vi) {
  if (vi[desc]) return vi[desc];
  const m = /^The holder gains the .+? trait\.\s*([\s\S]*)$/.exec(desc);
  if (m) return m[1] ? vi[m[1]] : "ok";
  return null;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
