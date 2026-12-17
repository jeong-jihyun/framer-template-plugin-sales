import Link from "next/link";
import { PageHead } from "@/components/ui";
import { PlugList } from "@/components/PlugList";
import { publicCatalog } from "@/lib/catalog";
import { NEXT_UP } from "@/lib/showcase";
import { coverUrl, keyOf, priceOf, samplePrice, shelfCover, storeItems, storeSamples } from "@/lib/store";

export const dynamic = "force-dynamic";
const Card = ({ href, name, summary, price, tag, cover, phone }: { href: string; name: string; summary: string; price: string; tag: string; cover: string | null; phone?: string }) => (
  <li><Link className="goods" href={href}>
    <span className="goods-pic">{cover ? <img src={cover} alt="" width={1280} height={800} loading="lazy" /> : <b>{name}</b>}{phone && <img className="goods-phone" src={phone} alt="" width={390} height={760} loading="lazy" />}</span>
    <span className="goods-name"><b>{name}</b><span>{price}</span></span><span>{summary}</span><em className="chip info">{tag}</em>
  </Link></li>
);
export default async function Store() {
  const [items, samples, c] = await Promise.all([storeItems(), storeSamples(), publicCatalog()]);
  return (
    <>
      <PageHead title="글과 사진만 바꾸면 되는 홈페이지 템플릿"><p className="store-lead">Framer에서 바로 고쳐 쓰는 템플릿과 플러그인을 만들어 팝니다. 사기 전에 실제 화면을 직접 눌러 보세요.</p></PageHead>
      <div id="items" className="anchor" />
      {(items === null || samples === null) && <p className="hintbox gap-b" role="alert">상품을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>}
      {!!items?.length && <section className="shelf"><h2>지금 판매 중</h2><ul>{items.map((i) => <Card key={i.id} href={`/t/${i.id}`} name={i.name} summary={i.summary} price={priceOf(i)} tag={i.maker ? `${i.kind} · ${i.maker}` : i.kind} cover={coverUrl(i.cover_path)} />)}</ul></section>}
      {!!samples?.length && <section className="shelf"><h2>홈페이지 템플릿</h2><p className="meta">지금은 견본이에요. 눌러 볼 수 있고, 판매는 Framer 등록을 마친 뒤 시작해요.</p><ul>{samples.map((s) => <Card key={s.id} href={`/t/${keyOf(s)}`} name={s.name} summary={s.summary} price={s.paid && s.price_text ? `예정가 ${s.price_text}` : samplePrice(s)} tag={s.field ? `${s.field} · 견본` : "견본"} cover={shelfCover(s.slug, s.cover_path)} phone={s.slug && !s.cover_path ? `/covers/${s.slug}-phone.webp` : undefined} />)}</ul></section>}
      {!!c?.plugins.length && <section className="shelf"><h2>기능을 더하는 플러그인</h2><p className="meta">홈페이지에 달아 쓰는 기능이에요. 업종별로 묶으면 더 싸요. <Link className="text-link" href="/plugins">추천 묶음 보기</Link></p><PlugList list={c.plugins.slice(0, 6)} />{c.plugins.length > 6 && <Link className="btn quiet more" href="/plugins">플러그인 {c.plugins.length}개 모두 보기</Link>}</section>}
      <section className="card lime ask-band"><div><h2>찾는 업종이 없나요?</h2><p>{NEXT_UP.join(", ")}도 준비하고 있어요. 원하는 대로 새로 만들어 드리기도 해요.</p></div><Link className="btn white" href="/order">만들어 달라고 하기</Link></section>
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
    </>
  );
}
