import { NextResponse } from "next/server";
import { buyByCode, payBuy } from "@/lib/buy";
import { keys } from "@/lib/pay";
import { toss } from "@/lib/shopserver";
export const dynamic = "force-dynamic";
/** 토스 결제창이 카드 인증 뒤 보내는 곳. 금액은 주소의 값이 아니라 저장된 주문과 맞춰 본다. 새로고침해도 돈은 한 번만 나간다. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, key = q.get("paymentKey") ?? "";
  const go = (path: string) => new NextResponse(null, { status: 303, headers: { location: path, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  const b = await buyByCode(q.get("orderId") ?? "").catch(() => null), k = keys();
  if (!b || !k) return go("/");
  if (b.status === "완료") return go(`/bought/${b.code}`);
  const item = b.lines.find((l) => l.item_id)?.item_id, slugs = b.lines.map((l) => l.slug).filter(Boolean).join(",");
  const fail = (why: string) => go(`/buy?${new URLSearchParams({ ...(item ? { t: item } : {}), ...(slugs ? { p: slugs } : {}), pay: why })}`);
  // 시험 열쇠로 만든 주문을 실제 열쇠로, 또는 그 반대로 끝내지 못한다.
  if (!/^[\w=-]{6,200}$/.test(key) || Number(q.get("amount")) !== b.amount || b.test !== k.test) return fail("changed");
  try {
    let r = await toss(k.secret, "confirm", { paymentKey: key, orderId: b.code, amount: b.amount }, `buy-${b.code}`);
    if (r.data.code === "ALREADY_PROCESSED_PAYMENT") r = await toss(k.secret, encodeURIComponent(key));
    if (r.status !== 200 || r.data.status !== "DONE" || r.data.orderId !== b.code || r.data.totalAmount !== b.amount) { console.error("buy confirm", r.status, r.data.code); return fail("reject"); }
    await payBuy(b, key, r.data.receipt?.url ?? "");
    return go(`/bought/${b.code}`);
  } catch (e) { console.error("buy confirm", e instanceof Error ? e.message : e); return go(`/bought/${b.code}?${new URLSearchParams({ paymentKey: key, amount: String(b.amount) })}`); }
}
