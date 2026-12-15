import { redirect } from "next/navigation";
import { PageHead } from "@/components/ui";
import { currentUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/validate";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "로그인" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const to = safeNext(Array.isArray(next) ? next[0] : next);
  if (await currentUser()) redirect(to);
  return (
    <>
      <PageHead title="로그인" />
      <LoginForm next={to} />
    </>
  );
}
