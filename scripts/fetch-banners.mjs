#!/usr/bin/env node
/**
 * Tải màn hình chờ (loading screen) chính thức của từng mùa từ CommunityDragon và lưu thành banner:
 *   public/assets/banners/set-<id>.webp     (rộng 1600px, dùng cho đầu trang mùa)
 *   public/assets/banners/set-<id>-sm.webp  (rộng 640px, dùng cho Dòng thời gian)
 *
 * Mỗi mùa lấy ảnh ở bản vá mà màn hình chờ của mùa đó đang dùng. Mùa chưa có ảnh trên
 * CommunityDragon (Mùa 2, Mùa 19) thì bỏ trống; có thể nhập tay bằng scripts/import-banners.mjs.
 *
 *   NODE_USE_ENV_PROXY=1 node scripts/fetch-banners.mjs [setId...]
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/assets/banners");
const CD = "https://raw.communitydragon.org";
const LS = "game/assets/ux/loadingscreen";

/** Mùa → [bản vá, đường dẫn ảnh]. */
export const BANNERS = {
  1: ["9.20", "plugins/rcp-fe-lol-tft/global/default/images/celebration-backdrop.jpg"],
  3: ["10.6", `${LS}/tft.png`],
  3.5: ["14.2", `${LS}/tft_lny24.tft_set3_5_revival.png`],
  4: ["10.19", `${LS}/tft.png`],
  4.5: ["11.2", `${LS}/tft.png`],
  5: ["11.9", `${LS}/tft.png`],
  5.5: ["11.15", `${LS}/tft.png`],
  6: ["11.22", `${LS}/tft.png`],
  6.5: ["12.4", `${LS}/tft.tft_set6_stage2.png`],
  7: ["12.11", `${LS}/tft.tft_set7.png`],
  7.5: ["12.18", `${LS}/tft.tft_set7_stage2.png`],
  8: ["13.1", `${LS}/tft.tft_set8.png`],
  8.5: ["13.11", `${LS}/tft.tft_set8_stage2.png`],
  9: ["13.13", `${LS}/tft.tft_set9.png`],
  9.5: ["13.19", `${LS}/tft.tft_set9_stage2.png`],
  10: ["13.23", `${LS}/tft.tft_set10.png`],
  11: ["14.6", `${LS}/tft.tft_set11.png`],
  12: ["14.18", `${LS}/tft.tft_set12.png`],
  13: ["15.3", `${LS}/tft.tft_set13.png`],
  14: ["15.9", `${LS}/tft.tft_set14.png`],
  15: ["15.22", `${LS}/tft.tft_set15.png`],
  16: ["16.2", `${LS}/tft.tft_set16.png`],
  17: ["16.12", `${LS}/tft.tft_set17.png`],
  18: ["16.17", `${LS}/tft.png`],
};

export async function saveBanner(input, id) {
  mkdirSync(OUT, { recursive: true });
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 74 }).toFile(join(OUT, `set-${id}.webp`));
  await sharp(input).resize({ width: 640 }).webp({ quality: 72 }).toFile(join(OUT, `set-${id}-sm.webp`));
}

const only = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [id, [patch, path]] of Object.entries(BANNERS)) {
    if (only.length && !only.includes(id)) continue;
    const res = await fetch(`${CD}/${patch}/${path}`);
    if (!res.ok) {
      console.warn(`  Mùa ${id}: lỗi ${res.status}`);
      continue;
    }
    await saveBanner(Buffer.from(await res.arrayBuffer()), id);
    console.log(`  Mùa ${id} ← ${patch}/${path.split("/").pop()}`);
  }
  console.log("✔ Xong");
}
