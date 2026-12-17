import Link from "next/link";
import { PageHead } from "@/components/ui";
import { cartOf, testMode } from "@/lib/buy";
import { MODULES } from "@/lib/shop";
import { ready } from "@/lib/shopserver";
import { BuyForm } from "./BuyForm";
export const metadata = { title: "사기", robots: { index: false } };
export const dynamic = "force-dynamic";
const PAY: Record<string, string> = { fail: "결제를 마치지 못했어요. 돈은 나가지 않았어요. 다시 해 주세요", reject: "카드 회사가 결제를 받아 주지 않았어요. 다른 카드로 해 주세요", changed: "결제 금액이 주문과 달라 멈췄어요. 돈은 나가지 않았어요. 다시 해 주세요" };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string; p?: string; pay?: string }> }) {
  const q = await searchParams, t = String(q.t ?? ""), want = String(q.p ?? "").split(",").filter(Boolean), c = await cartOf(t, want);
  const stop = (title: string, text: string) => <><PageHead title="바로 사기" /><section className="card form"><h2>{title}</h2><p>{text}</p><Link className="btn" href="/">상품 보기</Link><Link className="btn quiet" href="/ask">문의하기</Link></section></>;
  if (!c) return stop("상품을 불러오지 못했어요", "잠시 후 다시 열어 주세요.");
  if (!ready()) return stop("지금은 여기에서 살 수 없어요", "문의를 남겨 주시면 사는 방법을 알려 드려요.");
  if (t && !c.item) return stop("지금은 팔지 않는 상품이에요", "상품이 바뀌었거나 내려갔어요. 다른 상품을 골라 주세요.");
  return <><PageHead title="바로 사기" back={c.item ? { href: `/t/${c.item.id}`, label: c.item.name } : { href: "/plugins", label: "플러그인 모두 보기" }}><p className="store-lead">결제를 마치면 내 Framer로 복사하는 링크와 플러그인 설정 주소를 바로 드려요.</p></PageHead>
    <BuyForm item={c.item && { id: c.item.id, name: c.item.name, price: c.item.site_price!, maker: c.item.maker }} shelf={c.shelf.map((p) => p.slug)} catalog={{ plugins: c.catalog.plugins.filter((p) => c.shelf.includes(p) || c.catalog.packages.some((k) => k.plugins.includes(p.slug))), packages: c.catalog.packages }} first={c.bill.picked.map((p) => p.slug)} modules={MODULES.map((m) => m.slug)} test={testMode()} start={PAY[q.pay ?? ""] ?? ""} /></>;
}
