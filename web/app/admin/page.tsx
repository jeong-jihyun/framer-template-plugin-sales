import Link from "next/link";
import { Icon } from "@/components/icons";
import { LightCell, PageHead, SampleNote } from "@/components/ui";
import { judgeReleaseReady, remindPendingInquiries, shelfState, soonExpiring } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { MakerNote } from "@/components/MakerNote";
import { loadReviews, whoami } from "@/lib/maker";
import { sellerTurn } from "@/lib/order";
import { loadOrders } from "@/lib/orders";

export default async function Home() {
  const [ws, reviews] = [await loadWorkspace(), (await whoami()).owner ? await loadReviews() : null];
  const { sample, today, goal, items, sold, inquiries } = ws;
  const judged = items.map((item) => ({ item, ...judgeReleaseReady(item, today) }));
  const ready = judged.filter((j) => j.ready).length;
  const unlicensed = judged.reduce((n, j) => n + j.unlicensed, 0);
  const pending = remindPendingInquiries(inquiries, today);
  const month = today.slice(0, 7);
  const monthName = `${Number(month.slice(5))}월`;
  const blocked = judged.filter((j) => !j.ready);
  const nameOf = (id: string) => items.find((i) => i.id === id)?.name ?? "지워진 상품";
  const best = Object.entries(sold.byItem).sort((a, b) => b[1] - a[1]);

  const hidden = items.filter((i) => shelfState(i, today) === "hidden");
  const orders = (await loadOrders()).map((o) => ({ o, turn: sellerTurn(o) })).filter((x) => x.turn);
  const todos = [
    ...(reviews?.items ?? []).filter((i) => i.review === "심사 중").map((i) => ({ key: `r${i.id}`, href: "/admin/review", tag: "심사", level: "bad", title: i.name, text: `${i.maker}의 심사 요청이 기다리고 있어요` })),
    ...items.filter((i) => i.shelf.review === "돌려보냄").map((i) => ({ key: `b${i.id}`, href: `/admin/items/${i.id}`, tag: "심사", level: "bad", title: i.name, text: "관리자가 고칠 것을 적어 돌려보냈어요" })),
    ...orders.map(({ o, turn }) => ({ key: `o${o.id}`, href: `/admin/orders/${o.id}`, tag: "의뢰", level: "bad", title: o.title, text: turn! })),
    ...hidden.map((i) => ({ key: `h${i.id}`, href: `/admin/items/${i.id}`, tag: "상점", level: "bad", title: i.name, text: "권리나 개인정보 문제로 상점에서 내려가 있어요" })),
    ...blocked.map((j) => ({
      key: j.item.id, href: `/admin/items/${j.item.id}${j.reasons[0].area === "권리" ? "/assets" : "/check"}`, tag: j.reasons[0].area, level: j.reasons[0].level,
      title: j.item.name, text: j.reasons[0].text + (j.reasons.length > 1 ? ` 외 ${j.reasons.length - 1}건` : ""),
    })),
    ...soonExpiring(items, today).map((x) => ({ key: `e${x.asset.id}`, href: `/admin/items/${x.item.id}/assets`, tag: "기한", level: "info", title: x.asset.name, text: `${x.item.name} · 라이선스가 ${x.days ? `${x.days}일 뒤` : "오늘"} 끝나요` })),
    ...pending.map((q) => ({ key: q.id, href: "/admin/inquiries", tag: "문의", level: "info", title: q.summary, text: `${q.about || nameOf(q.itemId)} · ${q.days ? `${q.days}일째 대기` : "오늘 들어옴"}` })),
  ];

  return (
    <>
      <PageHead title="현황" note={sample ? "예시 데이터" : undefined}>
        <ul className="stats">
          <li><Link href="/admin/items"><strong>{ready}<small>/{items.length}</small></strong><span>게시 준비</span></Link></li>
          <li><Link href="/admin/items"><strong>{unlicensed}</strong><span>권리 미확인</span></Link></li>
          <li><Link href="/admin/inquiries"><strong>{pending.length}</strong><span>문의 대기</span></Link></li>
          <li><Link href="/admin/sales"><strong>{sold.total}</strong><span>{monthName} 판매</span></Link></li>
        </ul>
      </PageHead>

      {sample && <SampleNote next="/admin" />}
      {!sample && !ws.owner && <MakerNote maker={ws.maker} />}
      {!items.length && !todos.length ? (
        <section className="card form">
          <h2>첫 템플릿을 등록해 주세요</h2>
          <p>이름과 종류만 적으면 할 일과 상태를 여기서 볼 수 있어요.</p>
          <Link className="btn" href="/admin/items">상품 등록하러 가기</Link>
        </section>
      ) : (
      <div className="cols">
        <section className="card todo-card">
          <h2>지금 할 일 {todos.length}</h2>
          {!todos.length && <p className="meta">밀린 일이 없어요. 준비된 상품을 상점에 걸어 보세요.</p>}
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
            <p className="goal"><strong>{sold.total}건</strong><span>목표 {goal}건</span></p>
            <div className="bar" role="img" aria-label={`목표 ${goal}건 중 ${sold.total}건`}><i style={{ width: `${Math.min(100, (sold.total / goal) * 100)}%` }} /></div>
            {!best.length && <p className="after">아직 이번 달 판매 내역이 없어요. <Link className="text-link" href="/admin/sales/import">내역 파일 올리기</Link></p>}
            {best.length > 0 && <ul className="sold">{best.map(([id, n]) => <li key={id}><span>{nameOf(id)}</span><b>{n}건</b></li>)}</ul>}
          </section>

          <section className="card">
            <table className="status">
              <caption>상품 상태</caption>
              <thead><tr><th scope="col"><span className="sr">상품</span></th><th scope="col">권리</th><th scope="col">점검</th><th scope="col">버전</th></tr></thead>
              <tbody>
                {judged.map((j) => (
                  <tr key={j.item.id}>
                    <th scope="row"><Link href={`/admin/items/${j.item.id}`}>{j.item.name}</Link></th>
                    <td><LightCell v={j.lights.rights} /></td><td><LightCell v={j.lights.check} /></td><td><LightCell v={j.lights.version} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="legend"><span><LightCell v="ok" />통과</span><span><LightCell v="bad" />막힘</span><span><LightCell v="todo" />할 일</span></p>
          </section>
        </div>
      </div>
      )}
    </>
  );
}
