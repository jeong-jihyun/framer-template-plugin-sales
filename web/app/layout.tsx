import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`),
  title: { default: "판짜기공방 · Framer 홈페이지 템플릿", template: "%s · 판짜기공방" },
  description: "글과 사진만 바꾸면 되는 Framer 홈페이지 템플릿과 플러그인. 사기 전에 실제 화면을 눌러 보세요.",
  openGraph: { siteName: "판짜기공방", locale: "ko_KR", images: ["/covers/cafe.webp"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0E2238" };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="ko" data-scroll-behavior="smooth"><body>{children}</body></html>; }
