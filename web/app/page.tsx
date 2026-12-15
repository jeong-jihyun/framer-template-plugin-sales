import Link from "next/link";
import { Icon } from "@/components/icons";
import { LightCell, PageHead } from "@/components/ui";
import { aggregateSalesByItem, judgeReleaseReady, remindPendingInquiries } from "@/lib/core";
import { inquiries, items, sales, SALES_GOAL, SAMPLE_TODAY } from "@/lib/sample";

export default function Home() {
  const judged = items.map((item) => ({ item, ...judgeReleaseReady(item) }));
  const ready = judged.filter((j) => j.ready).length;
  const unlicensed = judged.reduce((n, j) => n + j.unlicensed, 0);
  const pending = remindPendingInquiries(inquiries, SAMPLE_TODAY);
  const month = SAMPLE_TODAY.slice(0, 7);
  const monthName = `${Number(month.slice(5))}월`;
  const sold = aggregateSalesByItem(sales, month);
  const blocked = judged.filter((j) => !j.ready);
  const nameOf = (id: string) => items.find((i) => i.id === id)?.name ?? "지워진 상품";
  const best = Object.entries(sold.byItem).sort((a, b) => b[1] - a[1]);

  const todos = [
    ...blocked.map((j) => ({
      key: j.item.id, href: "/items", tag: j.reasons[0].area, level: j.reasons[0].level,
      title: j.item.name, text: j.reasons[0].text + (j.reasons.length > 1 ? ` 외 ${j.reasons.length - 1}건` : ""),
    })),
    ...pending.map((q) => ({ key: q.id, href: "/inquiries", tag: "문의", level: "info", title: q.summary, text: `${nameOf(q.itemId)} · ${q.days}일째 대기` })),
  ];

  return (
    <>
      <PageHead title="현황" note="예시 데이터">
        <ul className="stats">
          <li><Link href="/items"><strong>{ready}<small>/{items.length}</small></strong><span>게시 준비</span></Link></li>
          <li><Link href="/items"><strong>{unlicensed}</strong><span>권리 미확인</span></Link></li>
          <li><Link href="/inquiries"><strong>{pending.length}</strong><span>문의 대기</span></Link></li>
          <li><Link href="/sales"><strong>{sold.total}</strong><span>{monthName} 판매</span></Link></li>
        </ul>
      </PageHead>

      <div className="cols">
        <section className="card todo-card">
          <h2>지금 할 일 {todos.length}</h2>
          <ul className="rows">
            {todos.map((t) => (
              <li key={t.key}>
                <Link href={t.href} className="row">
                  <em className={`chip ${t.level}`}>{t.tag}</em>
                  <span className="row-body"><b>{t.title}</b><span className="meta">{t.text}</span></span>
                  <Icon name="next" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="stack">
          <section className="card lime">
            <h2>{monthName} 판매</h2>
            <p className="goal"><strong>{sold.total}건</strong><span>목표 {SALES_GOAL}건</span></p>
            <div className="bar" role="img" aria-label={`목표 ${SALES_GOAL}건 중 ${sold.total}건`}><i style={{ width: `${Math.min(100, (sold.total / SALES_GOAL) * 100)}%` }} /></div>
            <ul className="sold">{best.map(([id, n]) => <li key={id}><span>{nameOf(id)}</span><b>{n}건</b></li>)}</ul>
          </section>

          <section className="card">
            <table className="status">
              <caption>상품 상태</caption>
              <thead><tr><th scope="col"><span className="sr">상품</span></th><th scope="col">권리</th><th scope="col">점검</th><th scope="col">버전</th></tr></thead>
              <tbody>
                {judged.map((j) => (
                  <tr key={j.item.id}>
                    <th scope="row">{j.item.name}</th>
                    <td><LightCell v={j.lights.rights} /></td><td><LightCell v={j.lights.check} /></td><td><LightCell v={j.lights.version} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="legend"><span><LightCell v="ok" />통과</span><span><LightCell v="bad" />막힘</span><span><LightCell v="todo" />할 일</span></p>
          </section>
        </div>
      </div>
    </>
  );
}
