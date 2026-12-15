import "./saas.css";
import { DemoNote } from "../DemoNote";

export const metadata = { title: "차곡 (SaaS 랜딩 템플릿 견본)", robots: { index: false } };
const PLANS = [
  { name: "혼자", price: "0", who: "한 사람이 쓰는 작은 가게", has: ["영수증 한 달 50장", "월말 정리표", "파일 내려받기"], cta: "무료로 시작" },
  { name: "함께", price: "9,900", who: "두 명 이상이 함께 쓰는 가게", has: ["영수증 제한 없음", "직원 다섯 명까지", "세무사에게 바로 보내기"], cta: "14일 써 보기", on: true },
];
const ROWS: [string, string, string, string][] = [["12.02", "원두 도매", "재료", "184,000"], ["12.04", "포장 봉투", "소모품", "32,500"], ["12.07", "전기 요금", "공과금", "96,200"], ["12.09", "우유 납품", "재료", "71,400"]];

export default function Saas() {
  return (
    <div className="ss">
      <header className="ss-top"><a href="#top" className="ss-logo"><svg viewBox="0 0 28 28" width="28" aria-hidden="true"><path d="M3 5h22v5H3zM6 12h19v5H6zM9 19h16v5H9z" fill="#0B4FE0" /></svg>차곡</a><nav aria-label="메뉴"><a href="#how">쓰는 법</a><a href="#price">요금</a><a className="ss-btn" href="#price">시작하기</a></nav></header>
      <main id="top">
        <section className="ss-hero">
          <div><h1>영수증을 찍으면 장부가 끝나 있어요</h1><p>차곡은 사진 속 날짜와 금액을 읽어 재료비, 공과금, 소모품으로 나눠 적습니다. 월말에는 정리표 한 장만 확인하세요.</p><p className="ss-acts"><a className="ss-btn" href="#price">무료로 시작</a><a href="#how">어떻게 되는지 보기</a></p></div>
          <div className="ss-show" role="img" aria-label="영수증 한 장이 장부 표로 바뀌는 그림">
            <div className="ss-receipt" aria-hidden="true"><b>원두 도매</b><span>12월 2일</span><i /><i /><i /><strong>184,000</strong></div>
            <div className="ss-ledger" aria-hidden="true"><p><b>12월 장부</b><span>4건</span></p><ul>{ROWS.map((r, n) => <li key={r[1]} className={n ? "" : "new"}><span>{r[0]}</span><b>{r[1]}</b><em data-k={r[2]}>{r[2]}</em><span>{r[3]}</span></li>)}</ul><p className="sum"><span>이번 달 나간 돈</span><b>384,100원</b></p></div>
          </div>
        </section>
        <section id="how" className="ss-how"><h2>하루 1분이면 됩니다</h2><ol>
          <li><h3>찍기</h3><p>받은 자리에서 사진을 찍습니다. 구겨져도 괜찮아요.</p></li><li><h3>확인하기</h3><p>읽은 금액이 맞는지 보고, 틀리면 눌러서 고칩니다.</p></li><li><h3>보내기</h3><p>월말에 정리표를 세무사에게 파일로 보냅니다.</p></li>
        </ol></section>
        <section className="ss-split"><div><h2>숫자가 어디서 왔는지 늘 보입니다</h2><p>장부의 모든 줄에 원본 사진이 붙어 있습니다. 금액을 누르면 그 영수증이 바로 열려요.</p></div>
          <svg viewBox="0 0 520 300" role="img" aria-label="달마다 나간 돈을 보여 주는 막대 그림">{[92, 130, 108, 168, 150, 206].map((h, i) => <g key={i}><rect x={28 + i * 80} y={250 - h} width="52" height={h} rx="6" fill={i === 5 ? "#0B4FE0" : "#B9CEFB"} /><text x={54 + i * 80} y="280" textAnchor="middle" fontSize="18" fill="#33415F">{i + 7}월</text></g>)}</svg></section>
        <section id="price" className="ss-price"><h2>요금</h2><div>{PLANS.map((p) => <article key={p.name} className={p.on ? "on" : ""}><h3>{p.name}</h3><p>{p.who}</p><p className="won"><b>{p.price}</b>원 / 한 달</p><ul>{p.has.map((h) => <li key={h}>{h}</li>)}</ul><a className="ss-btn" href="mailto:hello@example.com">{p.cta}</a></article>)}</div></section>
        <section className="ss-faq"><h2>자주 묻는 것</h2>
          <details open><summary>종이 영수증은 버려도 되나요?</summary><p>보관해야 하는 서류가 있을 수 있어요. 버리기 전에 세무사와 확인해 주세요.</p></details><details><summary>그만 쓰면 자료는 어떻게 되나요?</summary><p>장부와 사진을 한 번에 내려받은 뒤 지울 수 있습니다.</p></details><details><summary>컴퓨터에서도 되나요?</summary><p>폰에서 찍고 컴퓨터에서 정리할 수 있어요. 같은 계정으로 들어오면 됩니다.</p></details></section>
      </main>
      <DemoNote slug="saas" />
    </div>
  );
}
