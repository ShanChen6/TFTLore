import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Chakra_Petch } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ScrollActivity from "@/components/ScrollActivity";
import Footer from "@/components/Footer";
import BackToTop from "@/components/ui/BackToTop";
import { HoverRoot } from "@/components/hover/HoverCards";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const body = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});
const heading = Chakra_Petch({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const description =
  "Bách khoa toàn thư Đấu Trường Chân Lý: tra cứu tướng, Tộc/Hệ, trang bị của mọi mùa giải (kể cả mùa giữa kỳ), xếp đội hình đa mùa, cập nhật Mùa 19 Nhạc Hội Muôn Màu.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "TFTLore – Bách khoa toàn thư Đấu Trường Chân Lý", template: "%s" },
  description,
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, locale: "vi_VN", description },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "./" },
};

export const viewport: Viewport = { themeColor: "#07080f" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${body.variable} ${heading.variable}`}>
      <body className="flex min-h-screen flex-col text-white antialiased">
        <ScrollActivity />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <BackToTop />
        <HoverRoot />
      </body>
    </html>
  );
}
