import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { products } from "@/lib/shop";
import { shopByPub } from "@/lib/shopserver";
import { ShopOrderForm } from "./ShopOrderForm";
export const dynamic = "force-dynamic";
type P = { params: Promise<{ pub: string }>; searchParams: Promise<{ pay?: string; code?: string }> };
export async function generateMetadata({ params }: P) { const s = await shopByPub((await params).pub).catch(() => null); return { title: s ? `${s.name} 주문` : "주문", robots: { index: false } }; }
const WHY: Record<string, string> = { changed: "결제 금액이 주문과 달라 멈췄어요. 돈은 나가지 않았어요.", reject: "카드 회사가 결제를 받아 주지 않았어요. 돈은 나가지 않았어요.", fail: "결제를 마치지 않았어요. 돈은 나가지 않았어요." };
export default async function Page({ params, searchParams }: P) {
  const s = await shopByPub((await params).pub), q = await searchParams;
  if (!s) notFound();
  const v = s.settings, list = products(v.products ?? ""), on = s.open && !!list.length && s.live.some((x) => ["card-pay", "alimtalk", "fax-order", "tracking"].includes(x)), card = s.live.includes("card-pay");
  return <div className="store"><main id="main" className="main"><PageHead title={`${s.name} 주문하기`}>{v.notice && <p className="store-lead pre">{v.notice}</p>}</PageHead>
    {q.pay && <p className="hintbox gap-b" role="alert">{WHY[q.pay] ?? WHY.fail}</p>}
    {on ? <ShopOrderForm pub={s.pub} shop={s.name} list={list} way={v.way} ribbon={v.ribbon === "받기"} card={card} test={card && s.pub !== "demo" && v.tossClient?.startsWith("test_")} /> : <section className="card"><h2>지금은 주문을 받지 않아요</h2><p className="gap">가게에 직접 연락해 주세요.</p></section>}
  </main></div>;
}
