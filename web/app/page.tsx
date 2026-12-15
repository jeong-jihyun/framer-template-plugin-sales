import Link from "next/link";
import { Icon } from "@/components/icons";
import { Lights } from "@/components/ui";
import { aggregateSalesByItem, judgeReleaseReady, remindPendingInquiries } from "@/lib/core";
import { inquiries, items, sales, SALES_GOAL, SAMPLE_TODAY } from "@/lib/sample";

export default function Home() {
  const judged = items.map((item) => ({ item, ...judgeReleaseReady(item) }));
  const ready = judged.filter((j) => j.ready).length;
  const unlicensed = judged.reduce((n, j) => n + j.unlicensed, 0);
  const pending = remindPendingInquiries(inquiries, SAMPLE_TODAY);
  const month = SAMPLE_TODAY.slice(0, 7);
  const sold = aggregateSalesByItem(sales, month);
  const blocked = judged.filter((j) => !j.ready);
  const nameOf = (id: string) => items.find((i) => i.id === id)?.name ?? "지워진 상품";
  const best = Object.entries(sold.byItem).sort((a, b) => b[1] - a[1]);

  return (
    <>
      <div className="title-row">
        <h1 className="page-title">현황</h1>
        <p className="sample-note">예시 데이터</p>
      </div>

      <section className="hero" aria-labelledby="hero-t">
        <div className="hero-text">
          <h2 id="hero-t">바로 게시할 수 있는 상품</h2>
          <p className="hero-num"><strong>{ready}</strong><span>/ {items.length}개</span></p>
          <p className="hero-sub">{blocked.length ? `${blocked.length}개는 아래 할 일을 마치면 준비돼요.` : "모든 상품이 점검을 통과했어요."}</p>
        </div>
        <div className="hero-art" aria-hidden="true"><i /><i /><i /></div>
      </section>

      <ul className="stats">
        <li><Link href="/items" className="card stat bad"><strong>{unlicensed}</strong><span>권리 미확인 자산</span></Link></li>
        <li><Link href="/inquiries" className="card stat info"><strong>{pending.length}</strong><span>답 안 한 문의</span></Link></li>
        <li><Link href="/sales" className="card stat"><strong>{sold.total}</strong><span>{Number(month.slice(5))}월 판매</span></Link></li>
      </ul>

      <div className="cols">
        <section className="card">
          <h2>출시를 막고 있는 일</h2>
          <ul className="rows">
            {blocked.map((j) => (
              <li key={j.item.id}>
                <Link href="/items" className="row">
                  <span className="row-body">
                    <b>{j.item.name}</b>
                    {j.reasons.map((r) => <span key={r.text} className="reason"><em className={`chip ${r.level}`}>{r.area}</em>{r.text}</span>)}
                  </span>
                  <Icon name="next" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>답을 기다리는 문의</h2>
          <ul className="rows">
            {pending.map((q) => (
              <li key={q.id}>
                <Link href="/inquiries" className="row">
                  <span className="row-body">
                    <b>{q.summary}</b>
                    <span className="meta">{nameOf(q.itemId)} · {q.days}일째 대기</span>
                  </span>
                  <Icon name="next" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>상품 상태</h2>
          <ul className="rows">
            {judged.map((j) => (
              <li key={j.item.id} className="row item-row">
                <span className="row-body"><b>{j.item.name}</b><span className="meta">{j.item.kind} · {j.item.paid ? "유료" : "무료"} · {j.ready ? "준비 완료" : "출시 준비 안 됨"}</span></span>
                <Lights lights={j.lights} />
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>{Number(month.slice(5))}월 판매</h2>
          <p className="goal"><strong>{sold.total}건</strong><span>목표 {SALES_GOAL}건</span></p>
          <div className="bar" role="img" aria-label={`목표 ${SALES_GOAL}건 중 ${sold.total}건`}><i style={{ width: `${Math.min(100, (sold.total / SALES_GOAL) * 100)}%` }} /></div>
          <ul className="rows tight">
            {best.map(([id, n]) => <li key={id} className="row"><span className="row-body">{nameOf(id)}</span><b>{n}건</b></li>)}
          </ul>
          <p className="meta">Framer에서 내려받은 내역으로 세요. 정산 금액은 Framer 화면이 기준이에요.</p>
        </section>
      </div>
    </>
  );
}
