import Link from "next/link";
import { Logo } from "./icons";
import { ScrollFx } from "./ScrollFx";
/** own: 로그인한 상점 주인이 볼 때만 true. 손님이 받는 화면에는 관리 주소가 아예 들어가지 않는다. */
export function StoreShell({ own = false, children }: { own?: boolean; children: React.ReactNode }) {
  return (
    <div className="store">
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="store-top"><Link href="/" aria-label="판짜기공방 상점 첫 화면"><Logo /></Link><nav aria-label="상점 메뉴"><Link href="/#items">상품</Link><Link href="/plugins">플러그인</Link><Link href="/order">의뢰</Link><Link href="/ask">문의</Link></nav></header>
      {own && <div className="own-bar"><span>주인에게만 보여요</span><Link className="btn" href="/admin">관리 화면 열기</Link></div>}
      <main id="main" className="main">{children}</main>
      <ScrollFx />
      <footer className="store-foot"><p>판짜기공방 LAYOUT BENCH는 Framer 홈페이지 템플릿과 플러그인을 만들어 팔아요. Framer가 운영하는 곳은 아니에요.</p><Link href="/maker">제작자로 함께 팔기</Link></footer>
    </div>
  );
}
