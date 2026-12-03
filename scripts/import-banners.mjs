#!/usr/bin/env node
/**
 * Nhập banner các mùa: chuyển mọi ảnh trong thư mục nguồn thành public/assets/banners/set-<id>.webp
 * (rộng 1600px và bản nhỏ 640px, WebP). Tên file nguồn phải chứa số mùa, ví dụ "set-4.5.png", "Set19.jpg", "mua 3.webp".
 *
 *   node scripts/import-banners.mjs <thư-mục-ảnh>
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { saveBanner } from "./fetch-banners.mjs";

const src = process.argv[2];
if (!src) {
  console.error("Cách dùng: node scripts/import-banners.mjs <thư-mục-ảnh>");
  process.exit(1);
}

let n = 0;
for (const f of readdirSync(src)) {
  if (!/\.(png|jpe?g|webp|avif)$/i.test(f)) continue;
  const m = /(\d+(?:\.5)?)/.exec(f.replace(/\.(png|jpe?g|webp|avif)$/i, ""));
  if (!m) {
    console.warn(`  bỏ qua ${f}: không tìm thấy số mùa trong tên file`);
    continue;
  }
  const id = String(Number(m[1]));
  await saveBanner(join(src, f), id);
  console.log(`  ${f} → set-${id}.webp`);
  n++;
}
console.log(`✔ Đã nhập ${n} banner`);
