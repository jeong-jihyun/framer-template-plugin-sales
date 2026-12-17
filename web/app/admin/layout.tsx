import { Shell } from "@/components/Shell";
import { whoami } from "@/lib/maker";
import { currentUser } from "@/lib/supabase/server";
export const metadata = { title: { default: "판매자 관리", template: "%s · 판매자 관리" }, robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) { const user = await currentUser(); return <Shell email={user?.email ?? null} own={!user || (await whoami()).owner}>{children}</Shell>; }
