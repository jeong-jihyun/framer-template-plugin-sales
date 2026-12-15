import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { default: "판짜기공방", template: "%s · 판짜기공방" },
  description: "Framer 템플릿·플러그인 제작자를 위한 출시 점검과 판매 기록 도구",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FFE57A" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return <html lang="ko"><body><Shell email={user?.email ?? null}>{children}</Shell></body></html>;
}
