import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { PackCard } from "@/components/PluginPack";
import { Preview } from "@/components/Preview";
import { PageHead } from "@/components/ui";
import { publicCatalog } from "@/lib/catalog";
import { ready } from "@/lib/shopserver";
import { coverUrl, keyOf, priceOf, samplePrice, shelfCover, storeItems, storeSamples } from "@/lib/store";

/** 12단계에 플러그인으로 옮긴 옛 주소 */
const MOVED: Record<string, string> = { booking: "booking", calculator: "calculator", order: "card-pay" };
type P = { params: Promise<{ slug: string }> };
async function find(slug: string) {
  const [samples, items] = await Promise.all([storeSamples(), storeItems()]), sample = samples?.find((s) => keyOf(s) === slug || s.id === slug);
  if (sample) return { sample, item: null };
  if (items === null || samples === null) throw new Error("상품을 불러오지 못했습니다");
  return { sample: null, item: items.find((i) => i.id === slug) ?? null };
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { sample, item } = await find((await params).slug);
  const x = sample ?? item, img = sample ? shelfCover(sample.slug, sample.cover_path) : coverUrl(item?.cover_path ?? null);
  return x ? { title: x.name, description: x.summary, openGraph: { title: x.name, description: x.summary, ...(img ? { images: [img] } : {}) } } : {};
}
const Has = ({ list }: { list: string[] }) => <ul className="has">{list.map((h) => <li key={h}><Icon name="ok" size={20} />{h}</li>)}</ul>;

export default async function Page({ params }: P) {
  const { slug } = await params;
  if (MOVED[slug]) redirect(`/plugins/${MOVED[slug]}`);
  const { sample, item } = await find(slug);
  const back = { href: "/#items", label: "상품 모두 보기" };
  const c = sample ? await publicCatalog() : null, pack = c?.packages.find((k) => k.field === sample?.field), pic = sample && shelfCover(sample.slug, sample.cover_path);
  if (sample) return (
    <>
      <PageHead title={sample.name} back={back}><p className="store-lead">{sample.summary}</p></PageHead>
      <div className="product">
        {sample.slug ? <Preview src={`/demo/${sample.slug}`} name={sample.name} /> : <div className="preview">{pic && <img className="cover" src={pic} alt={`${sample.name} 화면`} />}{sample.demo_url && <a className="btn quiet" href={sample.demo_url} target="_blank" rel="noopener noreferrer">실제 화면 열어 보기<Icon name="out" size={18} /></a>}</div>}
        <div className="stack">
          <section className="card lime buy"><p className="price"><span>예정가</span><b>{samplePrice(sample)}</b></p><p>아직 살 수 없는 견본이에요. 비슷하게 만들어 달라고 의뢰하실 수 있어요.</p><Link className="btn" href={`/order?like=${keyOf(sample)}`}>이런 것으로 만들어 주세요</Link></section>
          <section className="card"><h2>이런 상품이에요</h2><p className="gap pre">{sample.detail}</p><Has list={sample.has} />{sample.note && <p className="hintbox gap">{sample.note}</p>}</section>
          {c && pack && <PackCard pack={pack} plugins={c.plugins} title="추천 풀 패키지" after={`템플릿 값${sample.paid && sample.price_text ? `(예정가 ${sample.price_text})` : ""}은 따로예요. 결제 수수료처럼 업체에 내는 돈도 들어 있지 않아요.`} />}
        </div>
      </div>
    </>
  );
  if (!item) notFound();
  const cover = coverUrl(item.cover_path), here = item.site_price !== null && ready(), cat = item.field ? await publicCatalog() : null, pk = cat?.packages.find((k) => k.field === item.field);
  return (
    <>
      <PageHead title={item.name} back={back}><p className="store-lead">{item.summary}</p></PageHead>
      <div className="product">
        <div className="preview">{cover && <img className="cover" src={cover} alt={`${item.name} 화면`} />}{item.demo_url && <a className="btn quiet" href={item.demo_url} target="_blank" rel="noopener noreferrer">실제 화면 열어 보기<Icon name="out" size={18} /></a>}</div>
        <div className="stack">
          <section className="card lime buy"><p className="price"><span>가격</span><b>{priceOf(item)}</b></p>
            {here && <><Link className="btn" href={`/buy?t=${item.id}`}>{item.paid ? "여기서 바로 사기" : "무료로 받기"}</Link><p className="meta">{item.paid ? "결제하면 내 Framer로 복사하는 링크를 바로 드려요." : "이메일만 적으면 복사 링크를 바로 드려요."}</p></>}
            {item.buy_url ? <><a className={here ? "btn white" : "btn"} href={item.buy_url} target="_blank" rel="noopener">{here ? "Framer 쪽에서 사기" : item.paid ? "구매하러 가기" : "무료로 받기"}<Icon name="out" size={18} /></a><p className="meta">{new URL(item.buy_url).hostname.replace(/^www\./, "")}에서 {item.paid ? `${here && item.price_text ? `${item.price_text}에 ` : ""}결제해요` : "받아요"}.</p></> : !here && <p>구매 방법은 문의로 알려 드려요.</p>}
            <Link className={item.buy_url || here ? "btn white" : "btn"} href={`/ask?t=${item.id}`}>문의하기</Link></section>
          <section className="card"><h2>이런 상품이에요</h2><p className="gap pre">{item.detail}</p>{item.has.length > 0 && <Has list={item.has} />}{item.note && <p className="hintbox gap">{item.note}</p>}
            <dl>{item.maker && <><dt>만든 이</dt><dd>{item.maker}</dd></>}<dt>종류</dt><dd>{item.kind}{item.pages ? ` · ${item.pages}페이지` : ""}</dd>{item.version && <><dt>버전</dt><dd>{item.version}</dd></>}{item.compat && <><dt>호환</dt><dd>{item.compat}</dd></>}{item.license_text && <><dt>사용 조건</dt><dd>{item.license_text}</dd></>}</dl></section>
          {cat && pk && <PackCard pack={pk} plugins={cat.plugins} title="추천 풀 패키지" item={here ? item.id : undefined} after="상품 값은 따로예요. 결제 수수료처럼 업체에 내는 돈도 들어 있지 않아요." />}
        </div>
      </div>
    </>
  );
}
