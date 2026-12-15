import "@fontsource/do-hyeon/400.css";
import "./cafe.css";
import { DemoNote } from "../DemoNote";

export const metadata = { title: "모퉁이 커피 (카페 템플릿 견본)", robots: { index: false } };

const MENU = [
  { group: "커피", items: [["모퉁이 라테", "고소한 원두에 우유를 넉넉히", "5.5"], ["아메리카노", "산미 적은 묵직한 맛", "4.5"], ["소금 크림 커피", "짭짤한 크림을 올린 찬 커피", "6.0"]] },
  { group: "마실 것", items: [["자두 에이드", "여름에 담근 자두청", "6.0"], ["보리 우유", "볶은 보리와 우유, 카페인 없음", "5.0"], ["유자차", "겨울에만", "5.5"]] },
  { group: "구운 것", items: [["버터 식빵 두 쪽", "주문하면 바로 구워요", "4.0"], ["호두 파이", "하루 여덟 조각", "5.8"], ["오늘의 쿠키", "아침마다 종류가 바뀌어요", "3.0"]] },
];

function Corner() {
  return (
    <svg viewBox="0 0 560 520" role="img" aria-label="길모퉁이에 있는 카페 그림">
      <rect y="428" width="560" height="92" fill="#16324A" />
      <path d="M70 120 280 84v344H70Z" fill="#fff" /><path d="M280 84 490 120v308H280Z" fill="#CFE0E8" />
      <path d="M58 108 280 70l222 38v20L280 90 58 128Z" fill="#16324A" />
      <path d="M58 216 280 196v44c-9 14-28 16-37 3-9 15-28 17-37 5-9 14-28 16-37 4-9 15-28 16-37 4-9 14-28 16-37 4-9 13-28 13-37-2Z" fill="#E5482F" />
      <path d="M280 196l222 20v42c-9 15-28 15-37 2-9 12-28 10-37-4-9 12-28 10-37-4-9 12-28 10-37-5-9 12-28 11-37-3-9 13-28 11-37-4Z" fill="#B93420" />
      <path d="M132 209v43c9 11 28 10 37-4v-42ZM206 203v42c9 12 28 10 37-5v-41Z" fill="#fff" opacity=".92" />
      <path d="M354 203v42c9 14 28 16 37 5v-44ZM428 209v43c9 14 28 16 37 4v-45Z" fill="#fff" opacity=".7" />
      <path d="M98 282 178 276v102l-80 2Z" fill="#FFCF5C" /><path d="M138 279v100M98 330l80-3" stroke="#16324A" strokeWidth="5" />
      <path d="M204 274 258 270v158h-54Z" fill="#16324A" /><path d="M214 284l34-3v74l-34 2Z" fill="#FFCF5C" /><circle cx="248" cy="374" r="4" fill="#FFCF5C" />
      <path d="M306 270l156 12v98l-156-4Z" fill="#FFCF5C" /><path d="M384 276v102" stroke="#16324A" strokeWidth="5" />
      <g transform="translate(322 318)"><path d="M0 12h34v20a12 12 0 0 1-12 12H12A12 12 0 0 1 0 32Z" fill="#fff" /><path d="M34 18h6a7 7 0 0 1 0 14h-6" fill="none" stroke="#fff" strokeWidth="5" /></g>
      <g transform="translate(404 322)"><rect width="34" height="40" rx="6" fill="#E5482F" /><path d="M4 12h26" stroke="#fff" strokeWidth="4" /></g>
      <path d="M72 386h32l-5 42H77Z" fill="#E5482F" /><path d="M88 386c-22-10-24-34-12-48 4 14 8 22 12 28 2-18 10-30 22-34 4 22-6 44-22 54Z" fill="#2F7D5B" />
      <circle cx="486" cy="54" r="30" fill="#FFCF5C" />
      <path d="M330 440h150M350 440v34M460 440v34" stroke="#EAF2F6" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

export default function Cafe() {
  return (
    <div className="cf">
      <header className="cf-top"><a href="#top" className="cf-name">모퉁이 커피</a><nav aria-label="메뉴"><a href="#menu">메뉴</a><a href="#visit">오시는 길</a><a href="#order" className="cf-btn">자리 예약</a></nav></header>
      <main id="top">
        <section className="cf-hero">
          <div>
            <h1>골목 끝,<br />불 켜진 집</h1>
            <p>아침 여덟 시부터 원두를 볶고 식빵을 굽습니다. 혼자 오셔도 오래 앉아 계셔도 좋아요.</p>
            <p className="cf-acts"><a className="cf-btn" href="#menu">오늘의 메뉴</a><a href="#visit">지금 여는지 보기</a></p>
          </div>
          <Corner />
        </section>
        <section id="menu" className="cf-menu">
          <h2>메뉴판</h2>
          <div className="cf-board">
            {MENU.map((g) => <div key={g.group}><h3>{g.group}</h3><ul>{g.items.map(([n, d, p]) => <li key={n}><p><b>{n}</b><i /><b>{p}</b></p><span>{d}</span></li>)}</ul></div>)}
          </div>
          <p className="cf-small">단위는 천 원입니다. 우유는 귀리 우유로 바꿀 수 있어요.</p>
        </section>
        <section id="visit" className="cf-visit">
          <div><h2>여는 시간</h2><table><tbody>
            <tr><th scope="row">월–금</th><td>08:00 – 20:00</td></tr><tr><th scope="row">토</th><td>10:00 – 21:00</td></tr><tr><th scope="row">일</th><td>쉬어요</td></tr>
          </tbody></table><p>마지막 주문은 문 닫기 30분 전입니다.</p></div>
          <div><h2>오시는 길</h2><p>큰길 은행을 끼고 돌아 세탁소 두 번째 옆집. 빨간 차양을 찾으세요.</p>
            <svg viewBox="0 0 420 220" role="img" aria-label="은행과 세탁소를 지나면 나오는 카페 약도"><rect width="420" height="220" rx="18" fill="#CFE0E8" /><path d="M0 150h420M250 0v220" stroke="#fff" strokeWidth="36" /><rect x="150" y="66" width="66" height="54" rx="8" fill="#fff" /><rect x="284" y="78" width="56" height="42" rx="8" fill="#fff" /><rect x="284" y="20" width="56" height="46" rx="8" fill="#E5482F" /><g fill="#16324A" fontSize="17" fontWeight="600" textAnchor="middle"><text x="183" y="99">은행</text><text x="312" y="105">세탁소</text></g><text x="312" y="49" fill="#fff" fontSize="17" fontWeight="700" textAnchor="middle">여기</text></svg></div>
        </section>
        <section id="order" className="cf-order"><h2>네 분 이상이면<br />창가 긴 자리를 비워 둘게요</h2><p>오시기 하루 전까지 메일로 날짜와 인원을 알려 주세요.</p><a className="cf-btn" href="mailto:hello@example.com?subject=%EC%9E%90%EB%A6%AC%20%EC%98%88%EC%95%BD">메일로 예약하기</a></section>
      </main>
      <DemoNote slug="cafe" />
    </div>
  );
}
