import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: "판짜기공방", template: "%s · 판짜기공방" },
  description: "Framer 템플릿·플러그인 제작자를 위한 출시 점검과 판매 기록 도구",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FAF7F8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body><Shell>{children}</Shell></body></html>;
}
