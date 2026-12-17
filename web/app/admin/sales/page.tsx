import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHead, SampleNote } from "@/components/ui";
import { loadImports, loadReferrals, loadSold, loadWorkspace, nextMonth } from "@/lib/data";
import { siteSales } from "@/lib/maker";
import { won } from "@/lib/order";
import { UndoImport } from "./UndoImport";

export const metadata = { title: "수익" };
export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string | string[] }> }) {
  const { m } = await searchParams;
  const ws = await loadWorkspace();
  const now = ws.today.slice(0, 7);
  const month = typeof m === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(m) && m <= now ? m : now;
  const [sold, imports, refs, mine] = await Promise.all([month === now ? ws.sold : loadSold(month), loadImports(), loadReferrals(), siteSales(`${month}-01`, `${nextMonth(month)}-01`)]);
  const real = mine.filter((x) => !x.test), trial = mine.filter((x) => x.test), add = (l: typeof mine) => l.reduce((a, x) => a + x.sum, 0);
  const rows = ws.items.map((i) => ({ id: i.id, name: i.name, n: sold.byItem[i.id] ?? 0 })).filter((r) => r.n).sort((a, b) => b.n - a.n);
  const clicks = refs.reduce((a, r) => a + r.month, 0), open = refs.filter((r) => !r.disclosed).length;
  return (
    <>
      <PageHead title="수익" note={ws.sample ? "예시 데이터" : undefined} />
      {ws.sample && <SampleNote next="/admin/sales" />}
      <section className="card lime">
        <div className="month">
          <Link href={`/admin/sales?m=${nextMonth(month, -1)}`} aria-label="이전 달"><Icon name="back" size={20} /></Link>
          <h2>{month.slice(0, 4)}년 {Number(month.slice(5))}월</h2>
          {month < now ? <Link href={`/admin/sales?m=${nextMonth(month)}`} aria-label="다음 달"><Icon name="next" size={20} /></Link> : <span aria-hidden="true"><Icon name="next" size={20} /></span>}
        </div>
        <p className="goal"><strong>{sold.total}건</strong><span>목표 {ws.goal}건</span></p>
        <div className="bar" role="img" aria-label={`목표 ${ws.goal}건 중 ${sold.total}건`}><i style={{ width: `${Math.min(100, (sold.total / ws.goal) * 100)}%` }} /></div>
      </section>
      <div className="cols after">
        <div className="stack">
          {!ws.sample && <section className="card">
            <h2>이 사이트에서 판 것</h2>
            <p className="price gap"><span>판 금액</span><b>{won(add(real))}</b></p>
            {mine.length ? <ul className="rows">{[...real, ...trial].map((x) => <li key={`${x.maker}/${x.name}/${x.test}`} className="row"><span className="row-body"><b>{x.name}{x.test && " (시험 결제)"}</b><span className="meta">{ws.owner && `${x.maker || "판짜기공방"} · `}{x.n}건</span></span><b>{won(x.sum)}</b></li>)}</ul> : <p className="after">이 달에 이 사이트에서 판 것이 없어요.</p>}
            <p className="meta after">{trial.length > 0 && "시험 결제는 실제 돈이 아니라 위 금액에 넣지 않았어요. "}{ws.owner ? "묶음으로 깎아 준 금액은 빼지 않은 값이에요." : "정산 비율과 날짜는 아직 정하지 않았어요. 지금은 판 금액만 적어 둬요."}</p>
          </section>}
          <section className="card">
            <h2>{ws.sample ? "상품별 판매" : "Framer에서 판 것"}</h2>
            {rows.length ? <ul className="rows">{rows.map((r) => <li key={r.id} className="row"><span className="row-body">{r.name}</span><b>{r.n}건</b></li>)}</ul> : <p className="after">이 달에 기록된 판매가 없어요.</p>}
            <p className="meta after">환불된 주문은 뺀 건수예요. 받을 금액은 Framer 화면의 정산 금액이 기준이에요.</p>
            {!ws.sample && <Link className="btn gap" href="/admin/sales/import">판매 내역 파일 올리기</Link>}
          </section>
        </div>
        <div className="stack">
          <section className="card">
            <h2>추천 링크</h2>
            <ul className="rows">
              <li className="row"><span className="row-body">이번 달 클릭</span><b>{clicks}번</b></li>
              <li className="row"><span className="row-body">추천 수익</span><span className="meta">수수료율 확인 필요</span></li>
            </ul>
            {open > 0 && <p className="left">광고 표시를 확인하지 않은 링크가 {open}개 있어요.</p>}
            <Link className="btn gap" href="/admin/sales/referrals">추천 링크 보기</Link>
          </section>
          {imports.length > 0 && <section className="card">
            <h2>올린 파일</h2>
            <ul className="rows">{imports.map((i) => (
              <li key={i.id} className="row wrap"><span className="row-body"><b>{i.fileName}</b><span className="meta">{i.market} · {i.firstOn} ~ {i.lastOn} · {i.added}건 추가{i.changed > 0 && `, 환불 ${i.changed}건 반영`}</span></span><UndoImport id={i.id} name={i.fileName} /></li>
            ))}</ul>
          </section>}
        </div>
      </div>
    </>
  );
}
