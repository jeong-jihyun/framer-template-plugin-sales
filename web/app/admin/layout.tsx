import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { whoami } from "@/lib/maker";
import { currentUser } from "@/lib/supabase/server";
export const metadata = { title: { default: "판매자 관리", template: "%s · 판매자 관리" }, robots: { index: false } };
/** 로그인하지 않았으면 없는 쪽, 주인도 제작자도 아니면 제작자 안내로 보낸다. 글과 숫자는 DB 규칙이 한 번 더 막는다. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) notFound();
  const me = await whoami();
  if (!me.owner && !me.maker) redirect("/maker");
  return <Shell email={user.email ?? null} own={me.owner}>{children}</Shell>;
}
