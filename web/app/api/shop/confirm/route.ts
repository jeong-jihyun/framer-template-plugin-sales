import { NextResponse } from "next/server";
import { orderByCode, setOrder, shopByPub, tell, toss, unseal } from "@/lib/shopserver";
export const dynamic = "force-dynamic";
/** 토스 결제창이 카드 인증 뒤 보내는 곳. 금액은 주소의 값이 아니라 저장된 주문과 맞춰 본다. 새로고침해도 돈은 한 번만 나간다. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, code = q.get("orderId") ?? "", key = q.get("paymentKey") ?? "";
  const go = (path: string) => new NextResponse(null, { status: 303, headers: { location: path, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  const o = await orderByCode(code).catch(() => null);
  if (!o) return go("/");
  const fail = (why: string) => go(`/s/${o.pub}?pay=${why}`);
  if (o.status !== "결제 중") return go(`/o/${o.code}`);
  if (!/^[\w=-]{6,200}$/.test(key) || Number(q.get("amount")) !== o.amount) return fail("changed");
  try {
    const s = await shopByPub(o.pub);
    if (!s) return fail("fail");
    const sk = unseal(s.secrets.tossSecret);
    let r = await toss(sk, "confirm", { paymentKey: key, orderId: o.code, amount: o.amount }, `confirm-${o.code}`);
    if (r.data.code === "ALREADY_PROCESSED_PAYMENT") r = await toss(sk, encodeURIComponent(key));
    if (r.status !== 200 || r.data.status !== "DONE" || r.data.orderId !== o.code || r.data.totalAmount !== o.amount) { console.error("shop confirm", r.status, r.data.code); return fail("reject"); }
    if (await setOrder(o.code, "결제 중", { status: "접수", paid: true, payment_key: key, receipt: r.data.receipt?.url ?? "" })) { const sent = await tell(s, o, "new"); if (sent.length) await setOrder(o.code, "접수", { log: sent }); }
    return go(`/o/${o.code}`);
  } catch (e) { console.error("shop confirm", e instanceof Error ? e.message : e); return go(`/o/${o.code}?wait=1&${new URLSearchParams({ paymentKey: key, orderId: o.code, amount: String(o.amount) })}`); }
}
