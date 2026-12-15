import { headers } from "next/headers";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { loadReferrals } from "@/lib/data";
import { currentUser } from "@/lib/supabase/server";
import { ReferralBook } from "./ReferralBook";

export const metadata = { title: "추천 링크" };
export default async function Page() {
  const [user, list, h] = await Promise.all([currentUser(), loadReferrals(), headers()]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const origin = `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}`;
  return (
    <>
      <PageHead title="추천 링크" note={`${list.length}개`} back={{ href: "/admin/sales", label: "수익" }} />
      {!user && <SampleNote next="/admin/sales/referrals" />}
      {list.length > 0 && <Progress label="광고 표시를 확인한 링크" done={list.filter((r) => r.disclosed).length} total={list.length} />}
      <ReferralBook list={list} origin={origin} editable={!!user} />
    </>
  );
}
