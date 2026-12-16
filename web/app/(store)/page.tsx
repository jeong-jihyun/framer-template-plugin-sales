import Link from "next/link";
import { PageHead } from "@/components/ui";
import { NEXT_UP, SHOWCASE } from "@/lib/showcase";
import { coverUrl, priceOf, storeItems } from "@/lib/store";

export const dynamic = "force-dynamic";
const Card = ({ href, name, summary, price, tag, cover, phone }: { href: string; name: string; summary: string; price: string; tag: string; cover: string | null; phone?: string }) => (
  <li><Link className="goods" href={href}>
    <span className="goods-pic">{cover ? <img src={cover} alt="" width={1280} height={800} loading="lazy" /> : <b>{name}</b>}{phone && <img className="goods-phone" src={phone} alt="" width={390} height={760} loading="lazy" />}</span>
    <span className="goods-name"><b>{name}</b><span>{price}</span></span><span>{summary}</span><em className="chip info">{tag}</em>
  </Link></li>
);
export default async function Store() {
  const items = await storeItems();
  const samples = (kind: string) => SHOWCASE.filter((s) => s.kind === kind).map((s) => <Card key={s.slug} href={`/t/${s.slug}`} name={s.name} summary={s.summary} price={`예정가 ${s.price}`} tag={`${s.field} · 견본`} cover={`/covers/${s.slug}.webp`} phone={`/covers/${s.slug}-phone.webp`} />);
  return (
    <>
      <PageHead title="글과 사진만 바꾸면 되는 홈페이지 템플릿"><p className="store-lead">Framer에서 바로 고쳐 쓰는 템플릿과 플러그인을 만들어 팝니다. 사기 전에 실제 화면을 직접 눌러 보세요.</p></PageHead>
      <div id="items" className="anchor" />
      {items === null && <p className="hintbox gap-b" role="alert">판매 중인 상품을 불러오지 못했어요. 잠시 후 다시 열어 주세요. 견본은 그대로 볼 수 있어요.</p>}
      {!!items?.length && <section className="shelf"><h2>지금 판매 중</h2><ul>{items.map((i) => <Card key={i.id} href={`/t/${i.id}`} name={i.name} summary={i.summary} price={priceOf(i)} tag={i.kind} cover={coverUrl(i.cover_path)} />)}</ul></section>}
      <section className="shelf"><h2>홈페이지 템플릿</h2><p className="meta">지금은 견본이에요. 눌러 볼 수 있고, 판매는 Framer 등록을 마친 뒤 시작해요.</p><ul>{samples("템플릿")}</ul></section>
      <section className="shelf"><h2>기능을 더하는 플러그인</h2><p className="meta">이미 있는 홈페이지에 끌어다 놓아요. 결제, 알림톡, 지도처럼 <Link className="text-link" href="/plugins">설정만 하면 열리는 플러그인</Link>도 있어요.</p><ul>{samples("플러그인")}</ul></section>
      <section className="card lime ask-band"><div><h2>찾는 업종이 없나요?</h2><p>{NEXT_UP.join(", ")}도 준비하고 있어요. 원하는 대로 새로 만들어 드리기도 해요.</p></div><Link className="btn white" href="/order">만들어 달라고 하기</Link></section>
      <section id="how" className="how"><h2>사는 법</h2><ol>
        <li><b>눌러 보고 고르기</b><p>PC와 폰 화면을 모두 확인하세요.</p></li>
        <li><b>구매 화면에서 결제하기</b><p>결제는 Framer 마켓플레이스나 결제 서비스에서 해요. 이 사이트는 카드 정보를 받지 않아요.</p></li>
        <li><b>내 Framer로 복사해 고치기</b><p>받은 링크를 열면 내 계정에 사본이 생겨요. 글과 사진을 바꾸고 게시하면 끝이에요.</p></li>
      </ol></section>
      <section className="faq"><h2>사기 전에 많이 묻는 것</h2>
        <details><summary>코딩을 몰라도 되나요?</summary><p>네. 글과 사진, 색은 Framer 화면에서 눌러서 바꿔요.</p></details>
        <details><summary>Framer 요금도 따로 내나요?</summary><p>템플릿 가격에는 Framer 이용료가 들어 있지 않아요. 내 도메인을 연결하는 등 필요한 요금제는 Framer에서 확인해 주세요.</p></details>
        <details><summary>환불할 수 있나요?</summary><p>환불은 결제한 곳의 규정에 따라요. 구매한 곳의 주문 내역에서 신청해 주세요. 어려운 점이 있으면 <Link className="text-link" href="/ask?topic=%ED%99%98%EB%B6%88">문의</Link>를 남겨 주세요.</p></details>
        <details><summary>몇 개의 사이트에 쓸 수 있나요?</summary><p>상품마다 달라요. 상품 설명의 &lsquo;사용 조건&rsquo;을 봐 주세요.</p></details>
      </section>
    </>
  );
}
