#!/usr/bin/env node
// Sinh data/sets/set-<id>.json SƠ BỘ cho mùa chưa có trên CommunityDragon (hiện là Mùa 19),
// từ file nhập tay data/preview/set-<id>.json.
//
// Cách dùng:
//   npm run data:preview          # mặc định Mùa 19
//   npm run data:preview -- 19
//
// - Tên tiếng Việt và icon Tộc/Hệ được tái dùng từ các mùa trước khi khớp apiName
//   (vd. K/DA, True Damage, Pentakill của Mùa 10). Không khớp thì giữ tên tiếng Anh, không icon.
// - Icon tướng tái dùng từ mùa trước (ưu tiên Mùa 10 – mùa âm nhạc – rồi mùa mới nhất),
//   không có thì dùng ảnh giữ chỗ.
// - Trang bị: bộ trang bị cổ điển (TFT_Item_) lấy từ mùa gần nhất còn dùng hệ này.
// Khi Riot công bố dữ liệu, chạy `npm run data:fetch -- <id>` để thay bằng dữ liệu chính thức.

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.resolve("data/sets");
const PREVIEW_DIR = path.resolve("data/preview");
const META_FILE = path.resolve("data/set-meta.json");
const PLACEHOLDER = "/assets/placeholder-champion.svg";
// Mùa tham chiếu cho icon tướng (ưu tiên trước), sau đó các mùa mới nhất.
const PREFERRED_ICON_SETS = ["10"];
const ITEM_SOURCE_SET = "17";

/** Tên Tộc/Hệ khác với apiName ở mùa trước. */
const TRAIT_ALIASES = { heartsteel: "popband", disco: "funk" };

const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "");
const PLACEHOLDER_STYLES = ["bronze", "silver", "gold", "prismatic"];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const id = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "19";
  const src = JSON.parse(await readFile(path.join(PREVIEW_DIR, `set-${id}.json`), "utf8"));
  const meta = JSON.parse(await readFile(META_FILE, "utf8"))[id] ?? {};
  const index = JSON.parse(await readFile(path.join(DATA_DIR, "index.json"), "utf8"));

  // Đọc các mùa đã có (bỏ chính mùa đang sinh), mới nhất trước.
  const older = [];
  for (const e of [...index].reverse()) {
    if (e.id === id) continue;
    const file = path.join(DATA_DIR, `set-${e.id}.json`);
    if (await exists(file)) older.push({ id: e.id, data: JSON.parse(await readFile(file, "utf8")) });
  }
  const ordered = [
    ...older.filter((s) => PREFERRED_ICON_SETS.includes(s.id)),
    ...older.filter((s) => !PREFERRED_ICON_SETS.includes(s.id)),
  ];

  const oldTraits = new Map();
  const oldChamps = new Map();
  for (const s of ordered) {
    for (const t of s.data.traits) {
      const k = key(t.id.replace(/^[A-Za-z]+\d*(\.\d)?_(\d+_)?/, ""));
      if (!oldTraits.has(k)) oldTraits.set(k, t);
    }
    for (const c of s.data.champions) {
      const k = key(c.id.replace(/^[A-Za-z]+\d*_/, ""));
      if (c.icon && !oldChamps.has(k)) oldChamps.set(k, c);
      // apiName đôi khi khác tên hiển thị (vd. Smeech = TFT13_Gremlin): khớp thêm theo tên.
      const byName = `name:${key(c.name)}`;
      if (c.icon && !oldChamps.has(byName)) oldChamps.set(byName, c);
    }
  }

  const traitId = (name) => `TFT${id}_${slug(name)}`;
  const traits = Object.entries(src.traits).map(([name, counts]) => {
    const old = oldTraits.get(TRAIT_ALIASES[key(name)] ?? key(name));
    const uniq = [...new Set(counts)].filter((n) => n > 0).sort((a, b) => a - b);
    return {
      id: traitId(name),
      name: src.traitNames?.[name] ?? old?.name ?? name,
      description: "",
      icon: old?.icon ?? "",
      breakpoints: uniq.map((count, i) => ({
        count,
        style: uniq.length === 1 && count === 1 ? "unique" : PLACEHOLDER_STYLES[Math.min(i, 3)],
        effect: "",
        variables: {},
      })),
    };
  });

  const missingIcons = [];
  const champions = src.champions.map(([name, cost, traitNames, idOverride]) => {
    const cid = `TFT${id}_${idOverride ?? slug(name)}`;
    // Bản True Damage của Akali dùng ảnh TFT10_Akali_TrueDamage.
    const base = name.replace(/\s*\(.*\)$/, "");
    const old =
      oldChamps.get(key(idOverride ?? name)) ?? oldChamps.get(key(base)) ?? oldChamps.get(`name:${key(base)}`);
    if (!old) missingIcons.push(name);
    return {
      id: cid,
      name: name.replace(/\s*\(.*\)$/, ""),
      cost,
      traits: traitNames.map((t) => {
        if (!(t in src.traits)) throw new Error(`Tướng ${name}: Tộc/Hệ "${t}" không có trong danh sách traits`);
        return traitId(t);
      }),
      stats: { hp: null, mana: { initial: null, max: null }, armor: null, mr: null, ad: null, as: null, range: null },
      ability: { name: "", description: "", icon: "", variables: {} },
      icon: old?.icon ?? PLACEHOLDER,
    };
  });

  const itemSource = older.find((s) => s.id === ITEM_SOURCE_SET)?.data.items ?? [];
  const items = itemSource.filter((i) => /^TFT_Item_/.test(i.id));

  const used = new Set(champions.flatMap((c) => c.traits));
  const out = {
    setId: Number(id),
    name: meta.name ?? `Mùa ${id}`,
    nameEn: meta.nameEn ?? null,
    isMidSet: id.includes("."),
    releaseDate: meta.releaseDate ?? null,
    boardSize: { rows: 4, cols: 7 },
    mechanic: meta.mechanic ?? "",
    source: { patch: src.patch, lang: "vi_vn" },
    preview: true,
    traits: traits.filter((t) => used.has(t.id)),
    champions,
    items,
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(path.join(DATA_DIR, `set-${id}.json`), JSON.stringify(out, null, 2) + "\n");

  // Đảm bảo mục lục có mùa này, đánh dấu sơ bộ.
  const entry = {
    id,
    name: out.name,
    nameEn: out.nameEn,
    releaseDate: out.releaseDate,
    isMidSet: out.isMidSet,
    preview: true,
  };
  const pos = index.findIndex((e) => e.id === id);
  if (pos >= 0) index[pos] = entry;
  else index.push(entry);
  await writeFile(path.join(DATA_DIR, "index.json"), JSON.stringify(index, null, 2) + "\n");
  console.log(
    `✔ Mùa ${id} (sơ bộ): ${champions.length} tướng, ${out.traits.length} tộc/hệ, ${items.length} trang bị` +
      (missingIcons.length ? `\n  Ảnh giữ chỗ: ${missingIcons.join(", ")}` : ""),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
