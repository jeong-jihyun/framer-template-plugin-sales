import Link from "next/link";
import { Icon } from "@/components/icons";
import { PlugList } from "@/components/PlugList";
import { publicCatalog } from "@/lib/catalog";
import { MAKE_FROM, NEXT_UP } from "@/lib/showcase";
import { coverUrl, keyOf, priceOf, samplePrice, shelfCover, storeItems, storeSamples } from "@/lib/store";

export const dynamic = "force-dynamic";
const Card = ({ href, name, summary, price, tag, cover, phone }: { href: string; name: string; summary: string; price: string; tag: string; cover: string | null; phone?: string }) => (
  <li><Link className="goods" href={href}>
    <span className="goods-pic">{cover ? <img src={cover} alt="" width={1280} height={800} loading="lazy" /> : <b>{name}</b>}{phone && <img className="goods-phone" src={phone} alt="" width={390} height={760} loading="lazy" />}</span>
    <span className="goods-name"><b>{name}</b><span>{price}</span></span><span>{summary}</span><em className="chip info">{tag}</em>
  </Link></li>
);
export default async function Store() {
  const [items, samples, c] = await Promise.all([storeItems(), storeSamples(), publicCatalog()]), from = samples?.find((s) => s.price_text.endsWith("원"))?.price_text;
  return (
    <>
      <section className="hero home-wide">
        <picture><source media="(min-width: 700px)" srcSet="/photos/hero.webp" /><img src="/photos/hero-phone.webp" alt="카페 테이블에 놓인 노트북에 모퉁이 커피 홈페이지가 떠 있다" width={941} height={1672} fetchPriority="high" /></picture>
        <div className="hero-text">
          <h1>글과 사진만 바꾸면 우리 가게 홈페이지</h1>
          <p>업종에 맞는 템플릿을 골라 직접 고쳐 쓰세요. 어려우면 저희가 만들어 드려요.</p>
          <div className="hero-go"><Link className="btn" href="#items">템플릿 둘러보기</Link><Link className="btn ghost" href="/order">제작 맡기기</Link></div>
        </div>
      </section>
      <section className="two-ways home-wide"><h2>직접 할까요, 맡길까요?</h2>
        <div className="ways">
          <div className="way"><h3>직접 고쳐 쓰기</h3><ul>
            <li><Icon name="ok" size={22} />사기 전에 PC와 폰 화면을 눌러 봐요</li><li><Icon name="ok" size={22} />내 Framer로 복사해 글과 사진을 바꿔요</li><li><Icon name="ok" size={22} />코딩을 몰라도 괜찮아요</li></ul>
            <p className="sum">{from ? <>예정가<br /><b>{from}</b></> : <b>템플릿마다 달라요</b>}</p><Link className="btn" href="#items">템플릿 둘러보기</Link></div>
          <div className="way dark"><h3>맡겨서 만들기</h3><ul>
            <li><Icon name="ok" size={22} />필요한 것만 적어 주시면 돼요</li><li><Icon name="ok" size={22} />기획안과 견적을 먼저 보내 드려요</li><li><Icon name="ok" size={22} />동의하시기 전에는 돈이 들지 않아요</li></ul>
            <p className="sum">제작비<br /><b>{MAKE_FROM}</b></p><Link className="btn white" href="/order">제작 맡기기</Link></div>
        </div>
      </section>
      <div className="home-body"><div id="items" className="anchor" />
      {(items === null || samples === null) && <p className="hintbox gap-b" role="alert">상품을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>}
      {!!items?.length && <section className="shelf"><h2>지금 판매 중</h2><ul>{items.map((i) => <Card key={i.id} href={`/t/${i.id}`} name={i.name} summary={i.summary} price={priceOf(i)} tag={i.maker ? `${i.kind} · ${i.maker}` : i.kind} cover={coverUrl(i.cover_path)} />)}</ul></section>}
      {!!samples?.length && <section className="shelf"><h2>홈페이지 템플릿</h2><p className="meta">지금은 견본이에요. 눌러 볼 수 있고, 판매는 Framer 등록을 마친 뒤 시작해요.</p><ul>{samples.map((s) => <Card key={s.id} href={`/t/${keyOf(s)}`} name={s.name} summary={s.summary} price={s.paid && s.price_text ? `예정가 ${s.price_text}` : samplePrice(s)} tag={s.field ? `${s.field} · 견본` : "견본"} cover={shelfCover(s.slug, s.cover_path)} phone={s.slug && !s.cover_path ? `/covers/${s.slug}-phone.webp` : undefined} />)}</ul></section>}
      {!!c?.plugins.length && <section className="shelf"><h2>기능을 더하는 플러그인</h2><p className="meta">홈페이지에 달아 쓰는 기능이에요. 업종별로 묶으면 더 싸요. <Link className="text-link" href="/plugins">추천 묶음 보기</Link></p><PlugList list={c.plugins.slice(0, 6)} />{c.plugins.length > 6 && <Link className="btn quiet more" href="/plugins">플러그인 {c.plugins.length}개 모두 보기</Link>}</section>}
      <section className="make home-wide"><h2>맡기시면 이렇게 만들어요</h2><ol>
        <li><b>의뢰 적기</b><p>업종과 필요한 기능을 골라 주세요.</p></li><li><b>기획안과 견적 확인</b><p>보시고 마음에 들 때만 시작해요.</p></li><li><b>제작과 시험</b><p>시험 주소에서 직접 눌러 보세요.</p></li><li><b>인수</b><p>완성된 홈페이지를 넘겨 드려요.</p></li></ol>
        <p>{NEXT_UP.slice(0, 4).join(", ")} 템플릿도 준비하고 있어요. 먼저 필요하시면 말씀해 주세요.</p><Link className="btn white gap" href="/order">제작 맡기기</Link></section>
      <section id="how" className="how"><h2>사는 법</h2><ol>
        <li><b>눌러 보고 고르기</b><p>PC와 폰 화면을 모두 확인하세요.</p></li>
        <li><b>구매 화면에서 결제하기</b><p>상품마다 Framer 마켓플레이스나 이 사이트에서 사요. 이 사이트에서도 카드 정보는 결제 회사가 받아요.</p></li>
        <li><b>내 Framer로 복사해 고치기</b><p>받은 링크를 열면 내 계정에 사본이 생겨요. 글과 사진을 바꾸고 게시하면 끝이에요.</p></li>
      </ol></section>
      <section className="faq"><h2>사기 전에 많이 묻는 것</h2>
        <details><summary>코딩을 몰라도 되나요?</summary><p>네. 글과 사진, 색은 Framer 화면에서 눌러서 바꿔요.</p></details>
        <details><summary>Framer 요금도 따로 내나요?</summary><p>템플릿 가격에는 Framer 이용료가 들어 있지 않아요. 내 도메인을 연결하는 등 필요한 요금제는 Framer에서 확인해 주세요.</p></details>
        <details><summary>환불할 수 있나요?</summary><p>Framer에서 샀으면 Framer의 주문 내역에서 신청해 주세요. 이 사이트에서 샀거나 어려운 점이 있으면 <Link className="text-link" href="/ask?topic=%ED%99%98%EB%B6%88">문의</Link>를 남겨 주세요.</p></details>
        <details><summary>몇 개의 사이트에 쓸 수 있나요?</summary><p>상품마다 달라요. 상품 설명의 &lsquo;사용 조건&rsquo;을 봐 주세요.</p></details>
      </section>
      </div>
      <div className="talk-bar"><Link className="btn quiet" href="/ask">문의하기</Link><Link className="btn" href="/order">제작 맡기기</Link></div>
    </>
  );
}
