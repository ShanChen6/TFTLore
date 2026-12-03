#!/usr/bin/env node
/**
 * Nhập banner các mùa: chuyển mọi ảnh trong thư mục nguồn thành public/assets/banners/set-<id>.webp
 * (cắt 1920×640, WebP). Tên file nguồn phải chứa số mùa, ví dụ "set-4.5.png", "Set19.jpg", "mua 3.webp".
 *
 *   node scripts/import-banners.mjs <thư-mục-ảnh>
 */
import { mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = process.argv[2];
if (!src) {
  console.error("Cách dùng: node scripts/import-banners.mjs <thư-mục-ảnh>");
  process.exit(1);
}
const out = join(ROOT, "public/assets/banners");
mkdirSync(out, { recursive: true });

let n = 0;
for (const f of readdirSync(src)) {
  if (!/\.(png|jpe?g|webp|avif)$/i.test(f)) continue;
  const m = /(\d+(?:\.5)?)/.exec(f.replace(/\.(png|jpe?g|webp|avif)$/i, ""));
  if (!m) {
    console.warn(`  bỏ qua ${f}: không tìm thấy số mùa trong tên file`);
    continue;
  }
  const id = String(Number(m[1]));
  await sharp(join(src, f)).resize(1920, 640, { fit: "cover", position: "attention" }).webp({ quality: 78 }).toFile(join(out, `set-${id}.webp`));
  console.log(`  ${f} → set-${id}.webp`);
  n++;
}
console.log(`✔ Đã nhập ${n} banner`);
