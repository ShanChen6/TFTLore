# TFTLore

Thư viện tra cứu (Wiki/Hoài niệm) cho trọn bộ các mùa giải Đấu Trường Chân Lý (TFT): 18 mùa chính và 7 mùa giữa kỳ (3.5 – 9.5), kèm công cụ xếp đội hình (Team Builder) đa mùa và Mùa 19 hiện hành (*Nhạc Hội Muôn Màu*) với cơ chế mở khóa tướng.

**Công nghệ:** Next.js (App Router), TypeScript, Tailwind CSS, Node.js, `@dnd-kit/core`, `lz-string`.

## Nhánh làm việc

- `main` — nhánh ổn định, dùng để deploy.
- `develop` — nhánh phát triển, mọi commit hằng ngày nằm ở đây.

Xem lộ trình chi tiết tại [docs/ROADMAP.md](docs/ROADMAP.md).

## Giao diện

Hệ thiết kế khai báo trong `app/globals.css` (`@theme`): nền đêm ánh tím, điểm nhấn vàng Hextech, dải màu "Kim Cương";
font Be Vietnam Pro (nội dung) và Chakra Petch (tiêu đề) qua `next/font`. Các lớp dùng chung: `surface`, `eyebrow`,
`btn-primary`, `btn-ghost`, `chip`, `text-prismatic`, cùng hai tiện ích bố cục `max-w-page` (72rem, nới 88rem từ 1536px)
và `px-page` (lề 16/24/32px theo màn hình).

Bộ component dùng chung nằm ở `components/ui` (`Container`, `Button`/`ButtonLink`, `Chip`, `Card`, `SectionHeading`,
`ChampionAvatar`, `Segmented`, `SearchInput`, `Select`, `HexPortrait`, `MiniBoard`, `RarityBadge`). Icon gom về
`components/ui/icons.tsx`, dùng [react-icons](https://react-icons.github.io/react-icons/) (bộ Game Icons và Tabler), không dùng emoji hay ký tự.
Bố cục thích ứng điện thoại (menu gập), máy tính bảng, desktop và màn hình lớn (2xl).

Logo nằm ở `public/brand` (`logo-mark.webp`, `logo-wordmark.webp`), dùng qua `components/Logo.tsx`
(`variant="mark" | "wordmark"`). Favicon, icon Apple và ảnh chia sẻ: `app/icon.png`, `app/apple-icon.png`,
`app/opengraph-image.png`.

## Phát triển

```bash
npm install
npm run dev
```

## Các trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Hero giới thiệu mùa hiện hành (`CURRENT_SET_ID` trong `lib/site.ts`), tướng mở khóa, dòng thời gian toàn bộ các mùa |
| `/sets/[setId]` | Chi tiết mùa (`1`, `3.5`, `18`…): danh sách tướng có bộ lọc và popup chi tiết, Tộc/Hệ kèm mốc kích hoạt, bảng ghép trang bị, Lõi Nâng Cấp (Mùa 19) |
| `/builder?set=<id>&code=<…>` | Team Builder đa mùa: bàn cờ lục giác (3×7 ở Mùa 1, 4×7 các mùa khác), kéo thả tướng/trang bị, tự tính Tộc/Hệ, chia sẻ bằng liên kết và xuất ảnh PNG |
| `/comps` | Đội hình đề xuất của mùa hiện hành: theo Lõi Tộc/Hệ khi nhận Ấn ban đầu (cấp 10) và mở khóa Smeech với 0–3 Ấn |
| `/nostalgia` | Kỷ Lục & Hoài Niệm: bảng vàng tướng xuất hiện nhiều mùa nhất, tiến hóa Tộc/Hệ kinh điển, Đại sảnh Danh vọng CKTG |
| `/api/builder/[setId]` | JSON rút gọn cho Team Builder, sinh tĩnh lúc build |
| `/api/sets/[setId]/details` | Chi tiết tướng & mô tả trang bị, chỉ tải khi mở popup (giảm dung lượng trang mùa) |

### Team Builder

- Trạng thái bàn cờ (tướng, vị trí, cấp sao, trang bị) được nén bằng `lz-string` vào tham số `code` trên URL – không cần database.
- Synergy Engine (`lib/builder.ts`): đếm tướng độc nhất, cộng Tộc/Hệ từ Ấn; sắp xếp Kim Cương → Vàng → Bạc → Đồng → chưa kích hoạt.
- Luật trang bị: tối đa 3 món, không trùng đồ Duy Nhất, không gắn Ấn cho tướng đã có Tộc/Hệ đó.
- Ấn → Tộc/Hệ được suy ra tự động (`lib/builder-data.ts`) theo tên, apiName hoặc mô tả trang bị.

Tất cả trang mùa được build tĩnh (SSG) qua `generateStaticParams`. Mô tả kỹ năng/Tộc-Hệ/trang bị được
chuyển từ định dạng của Riot sang HTML trong `lib/format.ts` (thay biến `@Tên@` theo mốc sao/mốc kích hoạt).
Giá trị được game tính trong trận (không có trong dữ liệu công khai) hiển thị là `?`.

## Dữ liệu & hình ảnh

Dữ liệu 25 mùa (`data/sets/set-<id>.json`, id dạng `1`, `3.5`, `18`; mục lục ở `data/sets/index.json`) và icon (`public/assets/set<id>/`) đã được commit sẵn.
Để sinh lại từ [CommunityDragon](https://raw.communitydragon.org):

```bash
npm run data:fetch      # sinh lại JSON (cache tại .cache/cdragon, thêm --refresh để tải lại bản mới nhất)
npm run assets:fetch    # tải icon, chuyển sang .webp và cập nhật đường dẫn trong JSON
```

- Nguồn bản vá của từng mùa khai báo trong `SET_SOURCES` (`scripts/fetch-cdragon.mjs`).
- Mùa giữa kỳ 3.5 – 9.5 được tính là một mùa riêng. Mỗi mùa lấy bản vá cuối trước khi mùa kế tiếp ra mắt.
- Mùa 1 – 6.5 chỉ còn dữ liệu tiếng Anh; tên Tộc/Hệ và trang bị được dịch sang tiếng Việt khi khớp với dữ liệu các bản vá sau.
- Tên tiếng Việt, ngày ra mắt và cơ chế từng mùa được chỉnh tay trong `data/set-meta.json`.
- Nếu môi trường đi qua proxy, chạy kèm `NODE_USE_ENV_PROXY=1` (Node ≥ 22.21).

### Mùa 19 (dữ liệu nhập tay) & cơ chế Mở khóa tướng

- CommunityDragon chưa có Set 19, nên `data/sets/set-19.json` được sinh bằng `npm run data:ddragon` từ
  [Data Dragon TFT](https://github.com/noxelisdev/TFT_DDragon) (tên tiếng Việt, giá 1–5 và 7 vàng, ảnh tướng/Tộc-Hệ/trang bị,
  danh sách trang bị, điều kiện mở khóa). Tộc/Hệ của từng tướng và mốc kích hoạt chưa có trong Data Dragon nên nhập tay ở
  `data/preview/set-19.json`. Mùa này có `preview: true` (chưa có chỉ số/kỹ năng) và chưa được tính vào Kỷ Lục & Hoài Niệm.
  Khi CommunityDragon có dữ liệu: `npm run data:fetch -- 19 && npm run assets:fetch -- 19`.
- Điều kiện mở khóa tướng lưu ở `data/unlocks.json` (theo mùa → apiName tướng, kèm `verified`, `source`) và
  được gộp vào dữ liệu mùa lúc build. Trang mùa có bộ lọc Mở khóa, huy hiệu trên thẻ tướng và ô điều kiện trong popup;
  Team Builder đánh dấu tướng cần mở khóa và hiện điều kiện khi chọn tướng.

### Lõi Nâng Cấp & đội hình đề xuất (Mùa 19)

- `npm run data:ddragon` lấy thêm 345 Lõi Nâng Cấp (`augments` trong `set-19.json`, ảnh ở `public/assets/set19/augments`) và phân nhóm:
  Tộc/Hệ (Vòng Tròn / Vương Miện cho 1 Ấn, Nhạc Hội Muôn Màu), Ấn ngẫu nhiên (số Ấn trong `emblems`), Tướng, Khác.
- `npm run data:comps` (`scripts/build-comps.mjs`) sinh `data/comps/set-19.json`: leo đồi với hạt giống cố định nên kết quả ổn định.
  Chỉ dùng tướng có sẵn trong cửa hàng, K/DA giả định tướng 2★, Ấn chỉ dùng cho Tộc/Hệ có trang bị Ấn. Chạy lại sau khi đổi
  dữ liệu Tộc/Hệ hoặc mốc kích hoạt.

### Banner các mùa

Banner chính thức (ảnh màn hình chờ của từng mùa) được tải từ CommunityDragon bằng `npm run assets:fetch-banners`
(danh sách bản vá và đường dẫn ở `scripts/fetch-banners.mjs`). Mùa nào CommunityDragon không có (Mùa 2, Mùa 19) thì
chuyển ảnh bằng `npm run assets:banners -- <thư-mục>` (tên file chứa số mùa). Mỗi mùa có `set-<id>.webp` (1600px) và
`set-<id>-sm.webp` (640px, dùng cho Dòng thời gian).

## Kỷ Lục & Hoài Niệm

- Bảng vàng và Tiến hóa Tộc/Hệ được tính tự động từ dữ liệu (`lib/nostalgia.ts`), nhận diện tướng/Tộc-Hệ xuyên mùa qua apiName.
- Danh sách Tộc/Hệ kinh điển cấu hình trong `CLASSIC_TRAITS`.
- Đại sảnh CKTG lấy từ `data/worlds.json`. Mỗi mục có `verified` (đã đối chiếu nguồn chính thức chưa) và `comp` – mã
  đội hình vô địch (giá trị `code` copy từ URL Team Builder) để hiện nút “Xem đội hình vô địch”.

## Deploy (Vercel)

1. Vào [vercel.com/new](https://vercel.com/new), import repo `ShanChen6/TFTLore` (framework: Next.js, không cần cấu hình build).
2. Trong **Settings → Git**, đặt **Production Branch** là `main`; nhánh `develop` sẽ tự có bản Preview.
3. Thêm biến môi trường `NEXT_PUBLIC_SITE_URL` = tên miền chính thức (vd. `https://tftlore.vn`) để sitemap,
   robots và Open Graph dùng đúng domain. Nếu bỏ trống, site dùng domain `*.vercel.app` mà Vercel cấp.
4. Gắn tên miền ở **Settings → Domains**.

Toàn bộ trang và JSON được build tĩnh nên cũng có thể deploy lên Cloudflare Pages qua `@cloudflare/next-on-pages`.

## Ghi chú pháp lý

Footer hiển thị nguyên văn thông báo “Legal Jibber Jabber” theo yêu cầu của Riot Games (kèm bản dịch tiếng Việt)
và ghi nguồn dữ liệu CommunityDragon.
