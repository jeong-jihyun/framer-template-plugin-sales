import "@fontsource/gowun-batang/400.css";
import "@fontsource/gowun-batang/700.css";
import "./portfolio.css";
import { DemoNote } from "../DemoNote";

export const metadata = { title: "오후 작업실 (포트폴리오 템플릿 견본)", robots: { index: false } };

const art = {
  tea: <><rect width="400" height="500" fill="#F26B4E" /><circle cx="200" cy="230" r="130" fill="#FFE3D6" /><circle cx="200" cy="230" r="96" fill="#8C2F1B" /><path d="M120 250a96 96 0 0 0 160 0c-50-26-110 22-160 0Z" fill="#C9583B" /><path d="M60 420h280" stroke="#2A1B45" strokeWidth="14" /></>,
  moon: <><rect width="400" height="300" fill="#2A1B45" /><circle cx="290" cy="96" r="54" fill="#F7E27B" /><circle cx="268" cy="84" r="50" fill="#2A1B45" /><path d="M0 230c60-50 120-50 180-10s140 40 220-20v100H0Z" fill="#6B57D9" /><path d="M0 262c80-40 150-20 210 4s120 12 190-16v50H0Z" fill="#B9AEFA" /></>,
  grid: <><rect width="400" height="400" fill="#D7F0E4" />{[0, 1, 2, 3].flatMap((y) => [0, 1, 2, 3].map((x) => (x + y) % 3 === 0 ? <circle key={`${x}${y}`} cx={65 + x * 90} cy={65 + y * 90} r="36" fill="#0E6B50" /> : (x * y) % 2 ? <path key={`${x}${y}`} d={`M${29 + x * 90} ${101 + y * 90}v-72h72Z`} fill="#F26B4E" /> : <rect key={`${x}${y}`} x={29 + x * 90} y={29 + y * 90} width="72" height="72" fill="#86CDB2" />))}</>,
  book: <><rect width="400" height="460" fill="#F7E27B" /><path d="M70 90h120c12 0 20 8 20 20v270c0-12-8-20-20-20H70Z" fill="#fff" /><path d="M340 90H230c-12 0-20 8-20 20v270c0-12 8-20 20-20h110Z" fill="#FFF8DB" /><path d="M96 140h84M96 168h70M96 196h84M240 140h74M240 168h60" stroke="#2A1B45" strokeWidth="6" strokeLinecap="round" /><circle cx="278" cy="264" r="36" fill="#6B57D9" /></>,
};
const WORKS: { key: keyof typeof art; box: string; name: string; what: string; year: string }[] = [
  { key: "tea", box: "0 0 400 500", name: "느린 찻집", what: "간판과 메뉴판, 포장지", year: "2026" },
  { key: "moon", box: "0 0 400 300", name: "밤 산책 지도", what: "동네 축제 안내 그림", year: "2026" },
  { key: "grid", box: "0 0 400 400", name: "네모와 동그라미", what: "어린이 놀이 카드", year: "2025" },
  { key: "book", box: "0 0 400 460", name: "한 쪽 소설", what: "문고판 열두 권 표지", year: "2024" },
];

export default function Portfolio() {
  return (
    <div className="pf">
      <header className="pf-top"><a href="#top">오후 작업실</a><nav aria-label="메뉴"><a href="#work">작업</a><a href="#about">소개</a><a href="#mail">연락</a></nav></header>
      <main id="top">
        <section className="pf-hero"><h1>종이 위에서 먼저<br />움직여 보고<br />화면으로 옮깁니다</h1><p>김예시는 작은 가게와 책을 위한 그림과 글자를 만듭니다. 2027년 봄 작업을 받고 있어요.</p></section>
        <section id="work" className="pf-work" aria-label="작업">
          {WORKS.map((w) => <figure key={w.key}><svg viewBox={w.box} role="img" aria-label={`${w.name} 그림`}>{art[w.key]}</svg><figcaption><b>{w.name}</b><span>{w.what}</span><span>{w.year}</span></figcaption></figure>)}
        </section>
        <section id="about" className="pf-about"><h2>소개</h2><div>
          <p className="pf-lead">열두 해 동안 인쇄소 옆 작업실에서 일했습니다. 종이 냄새를 좋아하고, 마감보다 하루 먼저 보내는 편입니다.</p>
          <dl><dt>하는 일</dt><dd>로고와 간판, 책 표지, 안내 그림, 작은 홈페이지</dd><dt>걸리는 시간</dt><dd>로고 3주, 표지 2주, 홈페이지 5주 안팎</dd><dt>일하는 순서</dt><dd>이야기 듣기, 연필 그림 세 장, 고른 한 장 다듬기, 파일 전달</dd></dl>
        </div></section>
        <section id="mail" className="pf-mail"><h2>하고 싶은 작업이<br />있으신가요?</h2><a href="mailto:hello@example.com">hello@example.com</a></section>
      </main>
      <DemoNote slug="portfolio" />
    </div>
  );
}
