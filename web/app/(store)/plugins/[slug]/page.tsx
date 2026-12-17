import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CodeCopy } from "@/components/CodeCopy";
import { Icon } from "@/components/icons";
import { PartDemo } from "@/components/PartDemo";
import { PluginIcon } from "@/components/PluginIcon";
import { PageHead } from "@/components/ui";
import { publicCatalog } from "@/lib/catalog";
import { won } from "@/lib/order";
import { canBuy, openPack, partOf } from "@/lib/plugins";
import { faxHtml, message, moduleOf } from "@/lib/shop";
import { DEMO_ORDER, DEMO_SHOP } from "@/lib/shopserver";
export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };
async function find(slug: string) { const c = await publicCatalog(); if (!c) throw new Error("플러그인을 불러오지 못했습니다"); return { c, p: c.plugins.find((x) => x.slug === slug) }; }
export async function generateMetadata({ params }: P): Promise<Metadata> { const { p } = await find((await params).slug); return p ? { title: p.name, description: p.summary } : {}; }
/** 폰 폭에서도 읽히게 견본만 작게. 실제 팩스에는 넣지 않는다. */
const SMALL = "<style>@media(max-width:700px){body{margin:14px!important;font-size:14px!important}h1{font-size:26px!important}th{width:84px!important}th,td{padding:8px!important}.big{font-size:17px!important}}</style>";
function Try({ slug, name, demo }: { slug: string; name: string; demo: string }) {
  if (demo.startsWith("/parts/")) return <PartDemo src={demo} name={name} />;
  if (demo) return <iframe className="try tall" title={`${name} 견본`} src={demo} />;
  if (slug === "alimtalk") return <div className="talk">{(["new", "ready", "done"] as const).map((k) => <p key={k} className="pre">{message(k, { shop: DEMO_SHOP.name, no: DEMO_ORDER.no, amount: DEMO_ORDER.amount, detail: DEMO_ORDER.detail, link: "https://example.com/o/0000" }).text}</p>)}</div>;
  if (slug === "fax-order") return <iframe className="try tall" title="발주서 견본" sandbox="" srcDoc={SMALL + faxHtml({ shop: DEMO_SHOP.name, no: DEMO_ORDER.no, phone: "010-0000-0000", at: "2026년 12월 17일 10:00", detail: { ...DEMO_ORDER.detail, when: "2026-12-20T15:00" } })} />;
  if (slug === "tracking") return <iframe className="try tall" title="배송 조회 견본" src="/o/demo" />;
  if (slug === "card-pay") return <iframe className="try tall" title="주문서 견본" src="/s/demo" />;
  return <iframe className={`try ${slug === "map" ? "mid" : slug === "intro-video" ? "wide" : "low"}`} title={`${name} 견본`} src={`/w/demo/${slug}`} />;
}
export default async function Page({ params }: P) {
  const { c, p } = await find((await params).slug);
  if (!p) notFound();
  const part = partOf(p), m = moduleOf(p.slug), packs = c.packages.filter((k) => k.plugins.includes(p.slug) && openPack(k, c.plugins)?.saved);
  return <><PageHead title={p.name} back={{ href: "/plugins", label: "플러그인 모두 보기" }}><p className="store-lead">{p.summary}</p></PageHead>
    <div className="product even">
      <div className="stack">
        {(m || p.demo) && <section className="card"><h2>직접 눌러 보기</h2><p className="meta gap">견본이라 실제로 보내거나 결제하지 않아요.</p><div className="gap"><Try slug={p.slug} name={p.name} demo={p.demo} /></div></section>}
        <section className="card"><h2>홈페이지에서 하는 일</h2><p className="gap pre">{p.detail}</p><ul className="has">{p.does.map((x) => <li key={x}><Icon name="ok" size={20} />{x}</li>)}</ul></section>
      </div>
      <div className="stack">
        <section className="card lime buy"><PluginIcon slug={p.slug} /><p className="price"><span>{p.price ? "예정가" : "값"}</span><b>{p.price ? won(p.price) : "무료"}</b></p>
          {p.price ? <p>처음 한 번 내요. {p.monthly ? `서버 관리비는 달마다 ${won(p.monthly)}이고, 여러 개를 달아도 한 번만 내요.` : "달마다 내는 돈은 없어요."}</p> : <p>{part ? "아래 코드로 직접 넣거나, 홈페이지를 의뢰하면 함께 달아 드려요." : "홈페이지를 의뢰하면 함께 달아 드려요."}</p>}
          {p.price > 0 && packs.length > 0 && <p>{packs.map((k) => k.field).join(", ")} 추천 묶음으로 하면 더 싸요.</p>}
          {canBuy(p) && <Link className="btn" href={`/buy?p=${p.slug}`}>{p.price ? "직접 달기: 바로 사기" : "직접 달기: 무료로 받기"}</Link>}
          <Link className={canBuy(p) ? "btn white" : "btn"} href={`/order?plugins=${p.slug}`}>이 플러그인으로 의뢰하기</Link></section>
        {part && <section className="card form"><h2>내 Framer에 직접 넣기</h2><ol className="num"><li>아래 버튼으로 코드를 복사해요.</li><li>Framer의 Assets에서 Code를 고르고 Create Code File을 눌러요.</li><li>들어 있던 글을 모두 지우고 복사한 코드를 붙여 넣어 저장해요.</li><li>Assets에 생긴 부품을 화면에 끌어다 놓고 오른쪽에서 글과 색을 바꿔요.</li></ol><CodeCopy src={`/parts/src/${part}.txt`} /></section>}
        <section className="card"><h2>여는 순서</h2><p className="gap">{m ? "사거나 의뢰하시면 가게 전용 설정 주소를 드려요. 거기에서 아래대로 하면 돼요." : "홈페이지에 달아 드린 뒤 아래대로 하면 돼요."}</p><ol className="num">{p.todo.map((x) => <li key={x}>{x}</li>)}</ol></section>
        <section className="card"><h2>가게가 업체에 직접 내는 돈</h2><p className="gap">{p.vendor_cost || "없어요"}</p>{p.src_url && <a className="filelink" href={p.src_url} target="_blank" rel="noopener noreferrer">{p.src_name || "요금 보기"}<Icon name="out" size={18} /></a>}{p.note && <p className="hintbox gap">{p.note}</p>}</section>
      </div>
    </div></>;
}
