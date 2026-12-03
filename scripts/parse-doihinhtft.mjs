// Phân tích các trang tướng đã tải từ doihinhtft.vn thành data/preview/doihinhtft-19.json.
// Cách dùng: node scripts/parse-doihinhtft.mjs [thư-mục-html]  (mặc định: doihinhtft-html/)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const HTML_DIR = path.resolve(process.argv[2] || path.join(ROOT, "doihinhtft-html"));
const SET_FILE = path.join(ROOT, "data/sets/set-19.json");
const OUT_FILE = path.join(ROOT, "data/preview/doihinhtft-19.json");
const NOTE = "Dữ liệu thu thập từ doihinhtft.vn (12/2026): chỉ số, vai trò, kỹ năng, đề xuất trang bị.";

const set = JSON.parse(fs.readFileSync(SET_FILE, "utf8"));

const decode = (s) =>
  s
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");

const text = (html) => decode(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

function findChampion(pageName) {
  const name = pageName.replace(/\s*\(.*\)\s*$/, "").trim();
  const variant = (pageName.match(/\(([^)]*)\)/) || [])[1];
  const hits = set.champions.filter((c) => c.name === name);
  if (hits.length <= 1 || !variant) return hits[0] || null;
  const v = variant.replace(/[^a-z]/gi, "").toLowerCase(); // "kda" | "truedamage"
  return hits.find((c) => c.traits.some((t) => t.toLowerCase().replace(/[^a-z]/g, "").includes(v))) || null;
}

// Cắt phần HTML của một panel theo tiêu đề h2, tới h2 kế tiếp.
function panel(html, title) {
  const re = new RegExp(`<h2><span class="tup-panel-icon">[^<]*</span>\\s*${title}\\s*</h2>`);
  const m = re.exec(html);
  if (!m) return null;
  const rest = html.slice(m.index + m[0].length);
  const next = rest.search(/<h2[\s>]/);
  return next < 0 ? rest : rest.slice(0, next);
}

function builds(section) {
  if (!section) return [];
  return section
    .split('<div class="tup-build-row">')
    .slice(1)
    .map((row) => {
      const tier = text((row.match(/<div class="tup-build-tier"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "");
      const itemsHtml = (row.match(/<div class="tup-build-items">([\s\S]*?)<div class="tup-build-stats">/) || [])[1] || "";
      const items = [...itemsHtml.matchAll(/<img\b[^>]*\balt="([^"]*)"/g)].map((m) => decode(m[1]).trim());
      const stat = (cls) => text((row.match(new RegExp(`tup-build-stat--${cls}[^"]*"><strong>([\\s\\S]*?)</strong>`)) || [])[1] || "");
      const avp = parseFloat(stat("avg"));
      return { items, tier, avp: Number.isNaN(avp) ? null : avp, top1: stat("win"), games: stat("games") };
    });
}

const STAT_KEYS = {
  "Mana": "mana",
  "Máu": "hp",
  "Sát thương tấn công": "ad",
  "Sát thương kỹ năng": "ap",
  "Giáp": "armor",
  "Kháng phép": "mr",
  "Tốc độ tấn công": "as",
  "Tỷ lệ chí mạng": "crit",
  "Sát thương chí mạng": "critDmg",
  "Tầm bắn": "range",
};
const STAT_ORDER = ["hp", "ad", "ap", "armor", "mr", "as", "crit", "critDmg", "range", "mana"];

function stats(html) {
  const sec = panel(html, "Thông tin tướng") || "";
  const out = {};
  for (const m of sec.matchAll(/<div class="tup-stat-card">\s*<span>([\s\S]*?)<\/span>\s*<strong>([\s\S]*?)<\/strong>/g)) {
    const key = STAT_KEYS[text(m[1])];
    if (key) out[key] = text(m[2]).replace(/\s*ô$/, "");
  }
  return Object.fromEntries(STAT_ORDER.filter((k) => k in out).map((k) => [k, out[k]]));
}

function abilityDesc(html) {
  const m = html.match(/<p class="tup-detail-skill-desc">([\s\S]*?)<\/p>/);
  if (!m) return [];
  return m[1]
    .split(/(?:<br\s*\/?>\s*)+|<\/p>\s*<p[^>]*>/)
    .map((p) => text(p.replace(/<br\s*\/?>/g, " ")))
    // Bỏ giá trị động (hiển thị "–" trên trang): "(Máu Hiện Tại: –)", "(–/4)", "Hiệu ứng ... hiện tại: – ...".
    .map((p) =>
      p
        .replace(/\s*\([^()]*[–][^()]*\)/g, "")
        .replace(/[^.!?]*hiện tại:\s*–[^.!?]*[.!?]?/gi, "")
        .replace(/\s+([.,;:])/g, "$1")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean);
}

const files = fs.readdirSync(HTML_DIR).filter((f) => f.endsWith(".html") && !f.startsWith("_")).sort();
const champions = {};
const skipped = [];

for (const file of files) {
  const html = fs.readFileSync(path.join(HTML_DIR, file), "utf8");
  const slug = file.replace(/\.html$/, "");
  const pageName = text((html.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || "");
  const champ = findChampion(pageName);
  if (!champ) {
    skipped.push(`${file} (${pageName || "không có tên"})`);
    continue;
  }
  if (champions[champ.id]) {
    skipped.push(`${file} (${pageName}: trùng ${champ.id})`);
    continue;
  }
  const skill = html.match(/<div class="tup-detail-skill">([\s\S]*?)<\/div>/);
  const skillHtml = skill ? skill[1] : "";
  const st = stats(html);
  const unlockHtml = html.match(/<div class="tup-unlock-box-body">([\s\S]*?)<\/div>/);
  const b = {
    best: builds(panel(html, "Trang bị mạnh nhất")),
    artifact: builds(panel(html, "Trang bị tạo tác")),
    emblem: builds(panel(html, "Ấn Tộc Hệ Tối Ưu")),
  };
  const radiant = panel(html, "Trang bị ánh sáng");
  if (radiant) b.radiant = builds(radiant);

  champions[champ.id] = {
    id: champ.id,
    url: `https://doihinhtft.vn/tuong-tft-mua-19/${slug}/`,
    role: text((skillHtml.match(/<span>([\s\S]*?)<\/span>/) || [])[1] || "") || null,
    ability: {
      name: text((skillHtml.match(/<strong>([\s\S]*?)<\/strong>/) || [])[1] || ""),
      mana: st.mana ?? null,
      desc: abilityDesc(html),
    },
    stats: st,
    unlock: unlockHtml ? text(unlockHtml[1]) || null : null,
    builds: b,
  };
}

fs.writeFileSync(OUT_FILE, JSON.stringify({ _note: NOTE, champions }, null, 1) + "\n");

// Báo cáo
const itemNames = new Set(set.items.map((i) => i.name.trim()));
const unknown = new Map();
for (const c of Object.values(champions))
  for (const list of Object.values(c.builds))
    for (const row of list)
      for (const it of row.items) if (!itemNames.has(it.trim())) unknown.set(it, (unknown.get(it) || 0) + 1);

const missing = set.champions.filter((c) => !champions[c.id]).map((c) => `${c.id} (${c.name})`);
console.log(`Đã ghi: ${Object.keys(champions).length} tướng → ${path.relative(ROOT, OUT_FILE)}`);
console.log(`Tướng có desc rỗng: ${Object.values(champions).filter((c) => !c.ability.desc.length).map((c) => c.id).join(", ") || "0"}`);
console.log(`Tướng thiếu so với set-19: ${missing.join(", ") || "0"}`);
console.log(`Trang bỏ qua: ${skipped.join(", ") || "0"}`);
console.log(`Tên trang bị không có trong set-19 items: ${unknown.size ? [...unknown].map(([n, k]) => `${n} (${k})`).join(", ") : "0"}`);
