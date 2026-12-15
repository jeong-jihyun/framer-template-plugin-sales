import Link from "next/link";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { remindPendingInquiries } from "@/lib/core";
import { loadInquiries, loadWorkspace } from "@/lib/data";
import { InquiryList } from "./InquiryList";

export const metadata = { title: "문의" };
export default async function Page() {
  const ws = await loadWorkspace();
  const all = ws.sample ? ws.inquiries : await loadInquiries();
  const name = (id: string) => ws.items.find((i) => i.id === id)?.name ?? "상품을 고르지 않음";
  const wait = remindPendingInquiries(all, ws.today);
  const rows = [...wait, ...all.filter((q) => q.status === "답변함").map((q) => ({ ...q, days: 0, due: false }))].map((q) => ({ ...q, title: q.about || name(q.itemId) }));
  return (
    <>
      <PageHead title="문의" note={ws.sample ? "예시 데이터" : `${wait.length}개 대기`} />
      <nav className="filters" aria-label="의뢰와 문의"><Link href="/admin/orders">제작 의뢰</Link><Link className="on" href="/admin/inquiries" aria-current="page">문의 {wait.length}</Link></nav>
      {ws.sample && <SampleNote next="/admin/inquiries" />}
      {all.length > 0 && <Progress label="답한 문의" done={all.length - wait.length} total={all.length} />}
      {!all.length ? <section className="card form"><h2>아직 들어온 문의가 없어요</h2><p>손님이 상점의 문의 화면에서 보내면 여기에 쌓여요. 오래 기다린 것부터 보여 드려요.</p><a className="btn" href="/ask" target="_blank" rel="noopener">손님 문의 화면 보기</a></section>
        : <InquiryList rows={rows} sample={ws.sample} />}
    </>
  );
}
