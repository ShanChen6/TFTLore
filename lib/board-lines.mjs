/**
 * Hàng đứng của tướng: "front" = đỡ đòn / đấu sĩ, đứng hàng 1–2; "back" = thuật sư, xạ thủ, sát thủ…, đứng hàng 3–4.
 * Dùng chung cho Team Builder (bấm tướng tự vào đúng hàng), bàn cờ mẫu của đội hình đề xuất và trang tướng.
 * Hàng 1 là hàng trên cùng của bàn cờ (gần đối thủ nhất), hàng 4 là hàng dưới cùng.
 *
 * Thứ tự ưu tiên:
 * 1. LINE_OVERRIDES: sửa tay cho tướng mà dữ liệu xếp sai.
 * 2. Vai trò trong dữ liệu (Mùa 19 có, lấy từ Riot): Đỡ Đòn / Đấu Sĩ → front; Thuật Sư / Xạ Thủ / Sát Thủ → back.
 *    Sát Thủ tự nhảy ra sau lưng đối thủ khi vào trận nên xếp ở hàng sau cho an toàn.
 * 3. Không có vai trò (mùa cũ) hoặc vai trò Đặc Thù: tầm đánh ≤ 1 ô → front, xa hơn → back.
 */

/** Sửa tay theo id tướng (khi vai trò hoặc tầm đánh không phản ánh đúng vị trí đứng). */
export const LINE_OVERRIDES = {};

/** @typedef {"front" | "back"} Line */

/**
 * @param {{ id?: string; role?: string | null; stats?: { range?: number | null } | null }} c
 * @returns {Line}
 */
export function championLine(c) {
  const o = c.id ? LINE_OVERRIDES[c.id] : undefined;
  if (o) return o;
  const role = c.role ?? "";
  if (/Đỡ Đòn|Đấu Sĩ|Tank|Fighter/i.test(role)) return "front";
  if (/Thuật Sư|Xạ Thủ|Sát Thủ|Caster|Marksman|Assassin/i.test(role)) return "back";
  const range = c.stats?.range;
  return range != null && range <= 1 ? "front" : "back";
}

/** Nhãn hiển thị. */
export const LINE_LABEL = { front: "Hàng 1–2", back: "Hàng 3–4" };
export const LINE_NAME = { front: "Tiền tuyến", back: "Hậu tuyến" };

/** Thứ tự cột từ giữa ra (đỡ đòn) và từ mép vào (hậu tuyến tránh bị lao vào). */
const centerOut = (cols) => {
  const mid = Math.floor((cols - 1) / 2);
  const out = [mid];
  for (let d = 1; out.length < cols; d++) {
    if (mid - d >= 0) out.push(mid - d);
    if (mid + d < cols) out.push(mid + d);
  }
  return out;
};
const edgeIn = (cols) => centerOut(cols).reverse();

/**
 * Thứ tự ô để xếp một tướng: các ô của hàng hợp vai trò trước, rồi tới các ô còn lại.
 * front: hàng 1 rồi hàng 2, mỗi hàng từ giữa ra; back: hàng 4 rồi hàng 3, mỗi hàng từ mép vào.
 * @param {Line} line
 * @param {number} rows
 * @param {number} cols
 * @returns {number[]} chỉ số ô (row * cols + col)
 */
export function slotOrder(line, rows, cols) {
  const rowsFor = line === "front" ? [0, 1, 2, 3] : [rows - 1, rows - 2, 1, 0];
  const colsFor = line === "front" ? centerOut(cols) : edgeIn(cols);
  const seen = new Set();
  const out = [];
  for (const r of [...rowsFor, ...Array.from({ length: rows }, (_, i) => i)]) {
    if (r < 0 || r >= rows || seen.has(r)) continue;
    seen.add(r);
    for (const c of colsFor) out.push(r * cols + c);
  }
  return out;
}
