#!/usr/bin/env node
// Sinh data/sets/set-19.json từ Data Dragon TFT (https://github.com/noxelisdev/TFT_DDragon):
// tên tướng tiếng Việt, giá, ảnh tướng / Tộc-Hệ / trang bị chính thức, danh sách trang bị
// và điều kiện mở khóa. Data Dragon chưa có Tộc/Hệ của từng tướng, mốc kích hoạt, chỉ số và
// kỹ năng, nên Tộc/Hệ + mốc kích hoạt vẫn lấy từ file nhập tay data/preview/set-19.json.
//
// Cách dùng:
//   npm run data:ddragon                       # tải từ GitHub (raw.githubusercontent.com)
//   npm run data:ddragon -- --from ../TFT_DDragon   # dùng bản clone sẵn trên máy
//
// Ảnh được chuyển sang .webp tại public/assets/set19/<loại>/<id>.webp.
// Điều kiện mở khóa được ghi vào data/unlocks.json (mục "19").
// Nếu môi trường đi qua proxy, chạy kèm NODE_USE_ENV_PROXY=1.

import { applyTraitText, loadTraitText } from "./lib/trait-text.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SET_ID = "19";
const REMOTE = "https://raw.githubusercontent.com/noxelisdev/TFT_DDragon/master";
const LANG = "vi_VN";
const DATA_DIR = path.resolve("data/sets");
const PREVIEW_FILE = path.resolve(`data/preview/set-${SET_ID}.json`);
const META_FILE = path.resolve("data/set-meta.json");
const UNLOCKS_FILE = path.resolve("data/unlocks.json");
const ASSET_DIR = path.resolve(`public/assets/set${SET_ID}`);
const ASSET_URL = `/assets/set${SET_ID}`;
// Mùa có cùng hệ trang bị DA_ để lấy công thức ghép.
const RECIPE_SET = "18";

const argFrom = process.argv.indexOf("--from");
const LOCAL = argFrom > 0 ? path.resolve(process.argv[argFrom + 1]) : null;

/** Tên tướng trong file nhập tay -> apiName Data Dragon (khi không suy ra được từ tên). */
const CHAMPION_IDS = {
  Ahri: "DA_19_Ahri",
  Akali: "DA_AkaliKDA19",
  AkaliTrueDamage: "DA_Akali_TrueDamage19",
  Seraphine: "DA_Seraphine19_Indie",
  KSante: "DA_KSante19",
  KaiSa: "DA_Kaisa19",
  NunuWillump: "DA_Nunu19",
  RenataGlasc: "DA_RenataGlasc19",
  DrMundo: "DA_DrMundo19",
  NgoKhong: "DA_Wukong19",
  Wukong: "DA_Wukong19",
};

/** Tên Tộc/Hệ trong file nhập tay -> apiName Data Dragon. */
const TRAIT_IDS = {
  "Beach Pop": "DA_OceanSong19",
  Classical: "DA_Virtuosos19",
  EDM: "DA_EDM19",
  "Gu Feng": "DA_Heavenscale19",
  Heartsteel: "DA_Heartsteel19",
  Hyperpop: "DA_GlitterBomb19",
  Illbeats: "DA_Illbeats19",
  "Ionic Spark": "DA_IonicSpark19",
  Jazz: "DA_Jazz19",
  "K/DA": "DA_KDA19",
  Pentakill: "DA_Pentakill19",
  "R&B": "DA_RnB19",
  Rock: "DA_DemonVision19",
  "True Damage": "DA_TrueDamage19",
  Arcanist: "DA_Arcanist19",
  Bodyguard: "DA_Bodyguard19",
  Choreographer: "DA_Choreographer19",
  Collab: "DA_Collab19",
  Encore: "DA_Encore19",
  Frontman: "DA_Frontman19",
  Hitmaker: "DA_Hitmaker19",
  Juggernaut: "DA_Juggernaut19",
  Manager: "DA_Manager19",
  Prodigy: "DA_Prodigy19",
  Renegade: "DA_Renegade19",
  Slayer: "DA_Mosher19",
  Swiftstriker: "DA_Swiftstriker19",
  Trickshot: "DA_Trickshot19",
  "8-Bit": "DA_MissFortune19_UniqueTrait",
  "Beat Master": "DA_Rell19_UniqueTrait",
  "Boy Band": "DA_Rakan19_UniqueTrait",
  Composer: "DA_Malzahar19_UniqueTrait",
  Country: "DA_Alistar19_UniqueTrait",
  Disco: "DA_Nunu19_UniqueTrait",
  Emo: "DA_Amumu19_UniqueTrait",
  Freestyle: "DA_Akali_TrueDamage19_UniqueTrait",
  Goth: "DA_Zeri19_UniqueTrait",
  "Hype Man": "DA_Teemo19_UniqueTrait",
  Indie: "DA_Seraphine19_IndieTrait",
  Mariachi: "DA_Nidalee19_UniqueTrait",
  "Melodic Heart": "DA_Gwen19_UniqueTrait",
  "One Monster Band": "DA_BaronNashor19_UniqueTrait",
  Producer: "DA_Sona19_UniqueTrait",
  "Record Mogul": "DA_DrMundo19_UniqueTrait",
  Synthwave: "DA_Garen19_UniqueTrait",
  Tango: "DA_TwistedFate19_UniqueTrait",
  Windblessed: "DA_Janna19_UniqueTrait",
};

const PLACEHOLDER_STYLES = ["bronze", "silver", "gold", "prismatic"];
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^A-Za-z0-9]/g, "");
const stripTags = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

async function load(rel) {
  if (LOCAL) return readFile(path.join(LOCAL, rel));
  const url = `${REMOTE}/${rel}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Tải ${url} thất bại: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
const loadJson = async (name) => JSON.parse((await load(`data/${LANG}/${name}`)).toString("utf8")).data;

async function saveImage(group, file, kind, id, width) {
  const buf = await load(`img/${group}/${file}`);
  const dir = path.join(ASSET_DIR, kind);
  await mkdir(dir, { recursive: true });
  const img = sharp(buf).resize({ width, withoutEnlargement: true }).webp({ quality: 82 });
  await img.toFile(path.join(dir, `${id}.webp`));
  // Ảnh tướng cần thêm bản "-sm" (lib/ui.ts thumb()).
  if (kind === "champions")
    await sharp(buf)
      .resize({ width: 128 })
      .webp({ quality: 80 })
      .toFile(path.join(dir, `${id}-sm.webp`));
  return `${ASSET_URL}/${kind}/${id}.webp`;
}

/** Ảnh ngang của tướng (DA_xxx_Splash.png) cho thẻ và trang chi tiết. */
async function saveSplash(id) {
  try {
    const buf = await load(`img/champion/${id}_Splash.png`);
    const dir = path.join(ASSET_DIR, "champions");
    await sharp(buf)
      .webp({ quality: 85 })
      .toFile(path.join(dir, `${id}-splash.webp`));
    return { splash: `${ASSET_URL}/champions/${id}-splash.webp` };
  } catch {
    return {};
  }
}

const nums = (s) =>
  s
    ? String(s)
        .split("/")
        .map((x) => Number(String(x).replace(/[^\d.]/g, "")))
    : null;

/** Chỉ số từ dữ liệu thu thập: "700/1260/2268" theo 1/2/3 sao. */
function crawledStats(c) {
  if (!c?.stats) return null;
  const st = c.stats;
  const hp = nums(st.hp);
  const ad = nums(st.ad);
  const mana = nums(st.mana ?? c.ability?.mana);
  const pct = (v) => (v == null ? null : Number(String(v).replace(/[^\d.]/g, "")));
  return {
    hp: hp?.[0] ?? null,
    ...(hp && hp.length > 1 ? { hpByStar: hp } : {}),
    mana: mana && mana.length === 2 ? { initial: mana[0], max: mana[1] } : { initial: null, max: null },
    armor: pct(st.armor),
    mr: pct(st.mr),
    ad: ad?.[0] ?? null,
    ...(ad && ad.length > 1 ? { adByStar: ad } : {}),
    ap: pct(st.ap),
    as: pct(st.as),
    crit: pct(st.crit),
    critDmg: pct(st.critDmg),
    range: pct(st.range),
  };
}

/** Đổi các đoạn mô tả thu thập được sang cú pháp thẻ của Riot để tô màu như dữ liệu gốc. */
function abilityMarkup(paragraphs) {
  return paragraphs
    .map((p) =>
      p
        .replace(/^([^:]{3,40}:)/, "<tftbold>$1</tftbold>")
        .replace(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)+)(\s+sát thương phép)/g, "<magicDamage>$1</magicDamage>$2")
        .replace(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)+)(\s+sát thương vật lý)/g, "<physicalDamage>$1</physicalDamage>$2")
        .replace(/(?<![>\d.\/])(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?){2})(?![\d.\/<])/g, "<tftbonus>$1</tftbonus>"),
    )
    .join("\n\n");
}

async function saveEmblemIcon(traitId, id) {
  const dir = path.join(ASSET_DIR, "items");
  await mkdir(dir, { recursive: true });
  // Icon chính thức nhập tay (data/preview/emblems/<id>.png) nếu có
  const manual = path.resolve(`data/preview/emblems/${id}.png`);
  if (existsSync(manual)) {
    await sharp(manual)
      .resize({ width: 96, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(path.join(dir, `${id}.webp`));
    return `${ASSET_URL}/items/${id}.webp`;
  }
  const glyph = await sharp(await load(`img/trait/${traitId}.png`))
    .resize(60, 60, { fit: "contain", background: "#0000" })
    .png()
    .toBuffer();
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a12"/><stop offset="1" stop-color="#14100a"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><rect x="4" y="4" width="88" height="88" rx="10" fill="none" stroke="#c8a24a" stroke-width="4"/></svg>`,
  );
  await sharp(bg)
    .composite([{ input: glyph, gravity: "center" }])
    .webp({ quality: 85 })
    .toFile(path.join(dir, `${id}.webp`));
  return `${ASSET_URL}/items/${id}.webp`;
}

/**
 * Đoán bậc Lõi từ màu icon khi không có dữ liệu bậc (đúng ~95% trên các Lõi đã biết bậc):
 * icon vàng kim bão hòa → Vàng; nhiều sắc độ (cầu vồng) → Kim Cương; tím bạc đơn sắc → Bạc.
 */
async function tierFromIcon(file) {
  const { data, info } = await sharp(await load(`img/augment/${file}`))
    .resize(48, 48)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const hues = [];
  let satSum = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b, a] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, data[i + 3]];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    if (a < 128 || sat < 0.2 || max < 0.35) continue;
    const d = max - min;
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h < 0 ? h + 6 : h) / 6;
    hues.push(h);
    satSum += sat;
  }
  if (hues.length < 5) return null;
  if (satSum / hues.length > 0.5) return 2;
  const mean = hues.reduce((x, y) => x + y, 0) / hues.length;
  const sd = Math.sqrt(hues.reduce((x, y) => x + (y - mean) ** 2, 0) / hues.length);
  return sd > 0.04 ? 3 : 1;
}

/**
 * Data Dragon dùng chung hình màu tím ánh kim (giống Lõi Kim Cương) cho Vòng Tròn và Vương Miện.
 * Lõi Bạc/Vàng có hình màu tím được nhuộm bạc/vàng cho khớp với bậc.
 */
const TINT = {
  // độ sáng → dải bạc ánh xanh / vàng kim
  1: [
    [0.3, 0.3, 0.12],
    [0.33, 0.33, 0.13],
    [0.37, 0.37, 0.15],
  ],
  2: [
    [0.42, 0.42, 0.16],
    [0.34, 0.34, 0.13],
    [0.15, 0.15, 0.06],
  ],
};
/**
 * Icon Lõi của Data Dragon có nền vuông màu tối liền khối. Loang từ mép ảnh qua các điểm ảnh
 * gần màu nền để làm trong suốt (giữ nguyên các mảng tối nằm bên trong biểu tượng), làm mềm viền.
 */
async function cutoutAugment(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  // màu nền = trung bình 4 góc
  const corners = [0, w - 1, (h - 1) * w, h * w - 1].map(px);
  const bg = [0, 1, 2].map((k) => corners.reduce((s, c) => s + c[k], 0) / 4);
  const dist = (i) => {
    const [r, g, b] = px(i);
    return Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
  };
  const HARD = 22; // chắc chắn là nền
  const SOFT = 60; // vùng chuyển tiếp ở viền
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    const d = dist(i);
    if (d >= SOFT) continue;
    seen[i] = 1;
    // nền: trong suốt hẳn; viền: giảm dần độ đục
    data[i * 4 + 3] = d <= HARD ? 0 : Math.round((data[i * 4 + 3] * (d - HARD)) / (SOFT - HARD));
    if (d > HARD) continue; // không loang tiếp qua viền
    const x = i % w;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (i >= w) stack.push(i - w);
    if (i < w * (h - 1)) stack.push(i + w);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer();
}

async function saveTintedAugment(file, id, tier) {
  const src = await cutoutAugment(await load(`img/augment/${file}`));
  const { data, info } = await sharp(src).resize(48, 48).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let colored = 0;
  let pastel = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (a < 128 || max < 90 || (max - min) / max < 0.25) continue;
    colored++;
    // tím/hồng/xanh lam: xanh dương là kênh mạnh nhất hoặc đỏ + xanh dương cùng cao
    if (b >= g && (b === max || r > g + 30)) pastel++;
  }
  const dir = path.join(ASSET_DIR, "augments");
  await mkdir(dir, { recursive: true });
  if (!tier || !colored || pastel / colored < 0.5) {
    await sharp(src)
      .resize({ width: 128, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(path.join(dir, `${id}.webp`));
    return versioned(dir, id);
  }
  await sharp(src)
    .resize({ width: 128, withoutEnlargement: true })
    .recomb(TINT[tier])
    .linear(1.2, 6)
    .webp({ quality: 82 })
    .toFile(path.join(dir, `${id}.webp`));
  return versioned(dir, id);
}

/** Gắn mã băm nội dung vào URL icon Lõi: ảnh đổi thì URL đổi, trình duyệt và CDN không dùng lại bản cũ trong cache. */
async function versioned(dir, id) {
  const { createHash } = await import("node:crypto");
  const { readFile } = await import("node:fs/promises");
  const hash = createHash("sha1")
    .update(await readFile(path.join(dir, `${id}.webp`)))
    .digest("hex")
    .slice(0, 8);
  return `${ASSET_URL}/augments/${id}.webp?v=${hash}`;
}

/** Trang bị thuộc Mùa 19 hiển thị trên trang (bỏ vật phẩm tiêu hao, rương, nhiệm vụ…). */
function keepItem(id) {
  // vật phẩm riêng của Tộc/Hệ Mùa 19: Bùa/Encore của Ionic Spark, Cuộn của Cổ Phong
  if (/^DA_(IonicSpark19|Heavenscale19)_(?!Emblem|PrismaticQuest)/.test(id)) return true;
  if (
    /Consumable|PrismaticQuest|Chest|Masterwork|Reforger|Salvager|CHANGEME|UniqueItem|Encore|Heavenscale19_/i.test(id)
  )
    return false;
  return true;
}

/** Mô tả Lõi: bỏ thẻ định dạng của Riot, giữ xuống dòng. */
function augmentText(desc) {
  return desc
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Số Ấn ngẫu nhiên mà Lõi chung mang lại (đọc từ mô tả của Riot). */
const EMBLEM_AUGMENTS = {
  DA_BranchingOut: 1,
  DA_BranchingOutPlus: 1,
  DA_Flexible: 1,
  DA_LegionOfThrees: 1,
  DA_TacticiansKitchen: 1,
  DA_WeStickTogether: 1,
  DA_SpreadingRoots: 2,
  DA_SpreadingRootsPlus: 2,
  DA_TheTraitTree: 3,
  DA_TheTraitTreePlus: 3,
};

/**
 * Phân nhóm Lõi Nâng Cấp:
 * - trait: Lõi gắn với một Tộc/Hệ (Vòng Tròn / Vương Miện cho 1 Ấn của tộc/hệ đó, Nhạc Hội Muôn Màu…)
 * - emblem: Lõi chung cho Ấn ngẫu nhiên (emblems = số Ấn)
 * - hero: Lõi riêng của một tướng
 * - other: còn lại
 */
function classifyAugment(id, text, traitKey) {
  const m = /^DA_19_(.+?)(Circlet|Crown|PrismaticTourPlus|PrismaticTour)$/.exec(id);
  if (m) {
    const trait = traitKey.get(m[1].toLowerCase());
    const tier = { Circlet: "circlet", Crown: "crown", PrismaticTour: "prismatic", PrismaticTourPlus: "prismatic" }[
      m[2]
    ];
    const emblems = tier === "prismatic" ? 0 : 1;
    return { group: "trait", ...(trait ? { trait } : {}), tier, ...(emblems ? { emblems } : {}) };
  }
  const t = /^DA_(?:Augment19_)?([A-Za-z]+?)19_/.exec(id);
  if (t && traitKey.has(t[1].toLowerCase())) {
    const emblems = /Nhận 1 Ấn/.test(text) ? 1 : 0;
    return { group: "trait", trait: traitKey.get(t[1].toLowerCase()), ...(emblems ? { emblems } : {}) };
  }
  if (/HeroAugment$/.test(id)) return { group: "hero" };
  if (EMBLEM_AUGMENTS[id]) return { group: "emblem", emblems: EMBLEM_AUGMENTS[id] };
  return { group: "other" };
}

// ---- Bậc Lõi Nâng Cấp (Bạc / Vàng / Kim Cương)
// Data Dragon không ghi bậc. Lấy từ CommunityDragon (thẻ bậc của cùng Lõi ở các mùa trước),
// rồi suy ra theo tên với Lõi riêng của Mùa 19.
const CDRAGON_TFT = "https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json";
const TIER_TAGS = { "{d11fd6d5}": 1, "{ce1fd21c}": 2, "{cf1fd3af}": 3 };

async function loadTierIndex() {
  try {
    const res = await fetch(CDRAGON_TFT);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { items } = await res.json();
    const idx = new Map();
    const setNo = (api) => Number(/^TFT(\d+)/.exec(api)?.[1] ?? 0);
    for (const i of items) {
      if (!i.isAugment) continue;
      const tier = (i.tags ?? []).map((t) => TIER_TAGS[t]).find(Boolean);
      if (!tier) continue;
      for (const key of [i.apiName.replace(/^.*?_Augment_/, "").toLowerCase(), `name:${i.name.trim().toLowerCase()}`]) {
        const prev = idx.get(key);
        if (!prev || setNo(i.apiName) > prev.set) idx.set(key, { tier, set: setNo(i.apiName) });
      }
    }
    return idx;
  } catch (e) {
    console.warn(`  ! Không tải được bậc Lõi từ CommunityDragon (${e.message}), chỉ suy ra theo tên.`);
    return new Map();
  }
}

function augmentTier(id, name, idx) {
  if (/Circlet$/.test(id)) return 1;
  if (/Crown$/.test(id)) return 2;
  if (/PrismaticTour(Plus)?$/.test(id)) return 3;
  const key = id
    .replace(/^DA_(19_|Augment19_)?/, "")
    .replace(/\+/g, "plus")
    .toLowerCase();
  const hit = idx.get(key) ?? idx.get(`name:${name.trim().toLowerCase()}`);
  if (hit) return hit.tier;
  const roman = / (I{1,3})\+?$/.exec(name.trim());
  if (roman) return roman[1].length;
  if (/(_?Silver|_?I|1)$/.test(id) && !/(II|III)$/.test(id)) return 1;
  if (/(Gold|II|2)$/.test(id) && !/III$/.test(id)) return 2;
  if (/(Prismatic|III|3)$/.test(id)) return 3;
  // Bản "+" cao hơn bản gốc một bậc
  const base = key.replace(/(plus)+$/, "");
  if (base !== key && idx.get(base)) return Math.min(3, idx.get(base).tier + 1);
  return null;
}

async function main() {
  const [champions, traits, items, unlockables, augments] = await Promise.all([
    loadJson("tft-champion.json"),
    loadJson("tft-trait.json"),
    loadJson("tft-item.json"),
    loadJson("tft-unlockable.json"),
    loadJson("tft-augments.json"),
  ]);
  const version = JSON.parse((await load(`data/${LANG}/tft-champion.json`)).toString("utf8")).version;
  const src = JSON.parse(await readFile(PREVIEW_FILE, "utf8"));
  const meta = JSON.parse(await readFile(META_FILE, "utf8"))[SET_ID] ?? {};

  // ---- Tộc/Hệ
  const outTraits = [];
  for (const [name, counts] of Object.entries(src.traits)) {
    const id = TRAIT_IDS[name];
    const dd = id && traits[id];
    if (!dd) throw new Error(`Không tìm thấy Tộc/Hệ "${name}" (${id}) trong Data Dragon`);
    const uniq = [...new Set(counts)].filter((n) => n > 0).sort((a, b) => a - b);
    outTraits.push({
      id,
      name: dd.name,
      description: "",
      icon: await saveImage("trait", dd.image.full, "traits", id, 64),
      ...(src.traitCountBy?.[name] ? { countBy: src.traitCountBy[name] } : {}),
      kind: uniq.length === 1 && uniq[0] === 1 ? "unique" : src.origins?.includes(name) ? "origin" : "class",
      breakpoints: uniq.map((count, i) => ({
        count,
        style: uniq.length === 1 && count === 1 ? "unique" : PLACEHOLDER_STYLES[Math.min(i, 3)],
        effect: "",
        variables: {},
      })),
      _name: name,
    });
  }
  // Mô tả tiếng Việt từ doihinhtft.vn (Data Dragon không có mô tả Tộc/Hệ)
  const traitTexts = loadTraitText(path.resolve(`data/preview/doihinhtft-traits-${SET_ID}.json`));
  outTraits.forEach((t, i) => (outTraits[i] = applyTraitText(t, traitTexts)));
  const traitIdOf = new Map(outTraits.map((t) => [t._name, t.id]));

  // ---- Điều kiện mở khóa
  const unlocks = {};
  for (const [id, u] of Object.entries(unlockables)) {
    const parts = u.conditions.map((c, i) => {
      const text = stripTags(c.description).replace(/\.$/, "");
      return i === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1);
    });
    let condition = parts.join(" và ") + ".";
    if (u.fieldInCombat) condition = `Trong giao tranh: ${condition.charAt(0).toLowerCase()}${condition.slice(1)}`;
    if (u.requiredPlayerLevel > 0) condition += ` Yêu cầu cấp ${u.requiredPlayerLevel}.`;
    unlocks[id] = { condition, verified: true, source: `Riot Data Dragon (TFT_DDragon, bản ${version})` };
  }

  // ---- Tướng (chỉ số nhập tay ở data/preview/stats-19.json khi Data Dragon chưa có)
  const statsFile = path.resolve(`data/preview/stats-${SET_ID}.json`);
  const manualStats = existsSync(statsFile) ? JSON.parse(await readFile(statsFile, "utf8")).champions : {};
  // Chỉ số, vai trò, kỹ năng thu thập từ doihinhtft.vn (data/preview/doihinhtft-19.json) được ưu tiên
  const crawledFile = path.resolve(`data/preview/doihinhtft-${SET_ID}.json`);
  const crawled = existsSync(crawledFile) ? JSON.parse(await readFile(crawledFile, "utf8")).champions : {};
  const seen = new Set();
  const outChampions = [];
  for (const [name, , traitNames, idOverride] of src.champions) {
    const k = slug(idOverride ?? name.replace(/\s*\(.*\)$/, ""));
    const id = CHAMPION_IDS[k] ?? `DA_${k}19`;
    const dd = champions[id];
    if (!dd) throw new Error(`Không tìm thấy tướng "${name}" (${id}) trong Data Dragon`);
    seen.add(id);
    outChampions.push({
      id,
      name: dd.name,
      cost: dd.cost,
      traits: traitNames.map((t) => traitIdOf.get(t)),
      ...((crawled[id]?.role ?? manualStats[id]?.role) ? { role: crawled[id]?.role ?? manualStats[id].role } : {}),
      stats: crawledStats(crawled[id]) ?? {
        hp: null,
        mana: manualStats[id]?.mana ?? { initial: null, max: null },
        armor: manualStats[id]?.armor ?? null,
        mr: manualStats[id]?.mr ?? null,
        ad: manualStats[id]?.ad?.[0] ?? null,
        ...(manualStats[id]?.ad ? { adByStar: manualStats[id].ad } : {}),
        as: manualStats[id]?.as ?? null,
        range: manualStats[id]?.range ?? null,
      },
      ability: {
        name: crawled[id]?.ability?.name || manualStats[id]?.ability || "",
        description: abilityMarkup(crawled[id]?.ability?.desc ?? []),
        icon: "",
        variables: {},
      },
      icon: await saveImage("champion", dd.image.icon, "champions", id, 256),
      ...(await saveSplash(id)),
    });
  }
  const missing = Object.keys(champions).filter((id) => !seen.has(id));
  if (missing.length)
    throw new Error(`Tướng có trong Data Dragon nhưng thiếu Tộc/Hệ trong file nhập tay: ${missing.join(", ")}`);

  // ---- Trang bị (công thức ghép lấy từ mùa cùng hệ DA_)
  const recipeSet = JSON.parse(await readFile(path.join(DATA_DIR, `set-${RECIPE_SET}.json`), "utf8"));
  const recipe = new Map(recipeSet.items.map((i) => [i.id, i.components]));
  const outItems = [];
  for (const [id, dd] of Object.entries(items)) {
    if (!keepItem(id)) continue;
    outItems.push({
      id,
      name: dd.name,
      // công thức Ấn nhập tay (Xẻng Vàng / Chảo Vàng + mảnh) được ưu tiên
      components: src.emblemRecipes?.[id] ?? recipe.get(id) ?? [],
      description: "",
      isUnique: /_Emblem$|Artifact/i.test(id),
      icon: await saveImage("item", dd.image.full, "items", id, 96),
      variables: {},
    });
  }

  // Ấn có trong game nhưng Data Dragon chưa có: dựng icon tạm từ icon Tộc/Hệ trên nền Ấn
  for (const [id, ex] of Object.entries(src.extraEmblems ?? {})) {
    if (outItems.some((i) => i.id === id)) continue;
    outItems.push({
      id,
      name: ex.name,
      components: src.emblemRecipes?.[id] ?? [],
      description: "",
      isUnique: true,
      icon: await saveEmblemIcon(ex.trait, id),
      variables: {},
    });
  }

  // ---- Lõi Nâng Cấp
  const traitKey = new Map(outTraits.map((t) => [t.id.replace(/^DA_|19$/g, "").toLowerCase(), t.id]));
  const tierIdx = await loadTierIndex();
  // Bậc chuẩn theo doihinhtft.vn (khớp theo apiName), ưu tiên hơn suy luận từ CDragon và màu icon.
  const crawledTier = new Map();
  const augFile = path.join("data", "preview", `doihinhtft-augments-${SET_ID}.json`);
  if (existsSync(augFile)) {
    const TIER = { Bạc: 1, Vàng: 2, "Kim Cương": 3 };
    for (const a of JSON.parse(await readFile(augFile, "utf8")).augments)
      if (a.extra?.apiName && TIER[a.tier]) crawledTier.set(a.extra.apiName, TIER[a.tier]);
  }
  const outAugments = [];
  for (const [id, dd] of Object.entries(augments)) {
    const tier = crawledTier.get(id) ?? augmentTier(id, dd.name, tierIdx) ?? (await tierFromIcon(dd.image.full));
    outAugments.push({
      id,
      name: dd.name.trim(),
      description: augmentText(dd.description),
      icon: await saveTintedAugment(dd.image.full, id, tier === 1 || tier === 2 ? tier : 0),
      ...(tier ? { rarity: tier } : {}),
      ...classifyAugment(id, augmentText(dd.description), traitKey),
    });
  }

  // Lõi trùng tên: bản thường và bản nâng cấp khác bậc (vd Cộng Mệt Nghỉ!) thêm số La Mã I, II theo bậc;
  // các biến thể cùng bậc (vd Hộp Mù, Hộp Mù+, Hộp Mù++) thêm dấu + theo id.
  const sameName = Map.groupBy(outAugments, (a) => a.name);
  for (const group of sameName.values()) {
    if (group.length < 2) continue;
    if (new Set(group.map((a) => a.rarity)).size === 1 && group.every((a) => /^[^+]*?(Plus)*$/.test(a.id))) {
      for (const a of group) a.name += "+".repeat((a.id.match(/Plus/g) ?? []).length);
      continue;
    }
    group
      .sort((x, y) => (x.rarity ?? 0) - (y.rarity ?? 0) || x.id.length - y.id.length || x.id.localeCompare(y.id))
      .forEach((a, i) => (a.name = `${a.name} ${["I", "II", "III", "IV", "V"][i]}`));
  }

  const used = new Set(outChampions.flatMap((c) => c.traits));
  const out = {
    setId: Number(SET_ID),
    name: meta.name ?? `Mùa ${SET_ID}`,
    nameEn: meta.nameEn ?? null,
    isMidSet: false,
    releaseDate: meta.releaseDate ?? null,
    boardSize: { rows: 4, cols: 7 },
    mechanic: meta.mechanic ?? "",
    source: { patch: `ddragon-${version}`, lang: "vi_vn" },
    // Chưa có chỉ số, kỹ năng và mô tả Tộc/Hệ.
    preview: true,
    traits: outTraits.filter((t) => used.has(t.id)).map((t) => ({ ...t, _name: undefined })),
    champions: outChampions,
    items: outItems,
    augments: outAugments,
  };
  await writeFile(path.join(DATA_DIR, `set-${SET_ID}.json`), JSON.stringify(out, null, 2) + "\n");

  // Mục lục: thêm/cập nhật mùa này.
  const indexFile = path.join(DATA_DIR, "index.json");
  const index = JSON.parse(await readFile(indexFile, "utf8"));
  const entry = {
    id: SET_ID,
    name: out.name,
    nameEn: out.nameEn,
    releaseDate: out.releaseDate,
    isMidSet: false,
    preview: true,
  };
  const pos = index.findIndex((e) => e.id === SET_ID);
  if (pos >= 0) index[pos] = entry;
  else index.push(entry);
  await writeFile(indexFile, JSON.stringify(index, null, 2) + "\n");

  const allUnlocks = JSON.parse(await readFile(UNLOCKS_FILE, "utf8"));
  allUnlocks[SET_ID] = Object.fromEntries(Object.entries(unlocks).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(UNLOCKS_FILE, JSON.stringify(allUnlocks, null, 2) + "\n");

  console.log(
    `✔ Mùa ${SET_ID} (Data Dragon ${version}): ${outChampions.length} tướng, ${out.traits.length} tộc/hệ, ` +
      `${outItems.length} trang bị (${outItems.filter((i) => i.components.length).length} có công thức), ` +
      `${outAugments.length} Lõi Nâng Cấp (${outAugments.filter((a) => a.rarity).length} rõ bậc), ` +
      `${Object.keys(unlocks).length} điều kiện mở khóa`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
