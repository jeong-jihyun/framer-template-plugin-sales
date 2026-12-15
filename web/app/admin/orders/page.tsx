import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { Steps } from "@/components/Steps";
import { loadWorkspace } from "@/lib/data";
import { sellerTurn, STEPS } from "@/lib/order";
import { loadOrders } from "@/lib/orders";

export const metadata = { title: "제작 의뢰" };
export default async function Page() {
  const [ws, all] = await Promise.all([loadWorkspace(), loadOrders()]);
  const rows = all.map((o) => ({ o, turn: sellerTurn(o) })).sort((a, b) => Number(!!b.turn) - Number(!!a.turn));
  const live = all.filter((o) => o.status !== "취소");
  return (
    <>
      <PageHead title="제작 의뢰" note={ws.sample ? undefined : `${live.length}건`} />
      <nav className="filters" aria-label="의뢰와 문의"><Link className="on" href="/admin/orders" aria-current="page">제작 의뢰</Link><Link href="/admin/inquiries">문의 {ws.inquiries.length}</Link><Link href="/admin/playbook">업종별 기준</Link></nav>
      {ws.sample && <SampleNote next="/admin/orders" />}
      {live.length > 0 && <Progress label="전달까지 끝난 의뢰" done={live.filter((o) => o.status === "완료").length} total={live.length} />}
      {!rows.length ? (
        <section className="card form"><h2>의뢰는 이렇게 진행돼요</h2><Steps status="의뢰" />
          <p>손님이 적은 요구사항이 AI 제작 요청서와 시험표로 바뀌어요. 착수금을 확인하면 AI에게 제작 요청이 걸리고, 손님이 시험표를 모두 통과시켜야 인수가 끝나요.</p>
          <a className="btn" href="/order" target="_blank" rel="noopener">손님 의뢰 화면 보기</a></section>
      ) : (
        <section className="card todo-card"><ul className="rows">{rows.map(({ o, turn }) => (
          <li key={o.id}><Link className="row" href={`/admin/orders/${o.id}`}>
            <em className={`chip ${turn ? "bad" : o.status === "완료" ? "done" : ""}`}>{STEPS.find((s) => s.at === o.status)?.name ?? "취소"}</em>
            <span className="row-body"><b>{o.title}</b><span className="meta">{turn ?? (o.status === "완료" || o.status === "취소" ? `${o.needs.field} · ${o.needs.kind}` : "손님을 기다리고 있어요")}</span></span><Icon name="next" size={18} />
          </Link></li>))}</ul></section>
      )}
    </>
  );
}
