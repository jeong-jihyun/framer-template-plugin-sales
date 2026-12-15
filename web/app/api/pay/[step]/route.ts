import { NextResponse } from "next/server";
import { confirmOrder, GROUPS, keys, makeOrder, makeSummary, PayError, SHOP, slots, type Summary } from "@/lib/pay";
export const dynamic = "force-dynamic";

// Framer 홈페이지에서 부르므로 다른 주소의 요청을 받는다. 쿠키를 쓰지 않는다.
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST,OPTIONS", "cache-control": "no-store" };
const json = (data: object, status = 200) => NextResponse.json(data, { status, headers: CORS });
type C = { params: Promise<{ step: string }> };
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: CORS });

export async function GET(_: Request, { params }: C) {
  if ((await params).step !== "menu") return json({ error: "없는 주소예요" }, 404);
  const k = keys();
  return json({ shop: SHOP.name, menu: SHOP.menu, groups: GROUPS, slots: slots(), lead: SHOP.leadMin, maxEach: SHOP.maxEach, pay: k ? (k.test ? "test" : "live") : "off" });
}

// 가게에 알리기(선택). 알림이 실패해도 주문과 결제는 그대로다.
async function notify(s: Summary, paid: boolean) {
  if (!process.env.ORDER_NOTIFY_URL) return;
  await fetch(process.env.ORDER_NOTIFY_URL, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ ...s, paid }), signal: AbortSignal.timeout(5000) }).then((x) => { if (!x.ok) throw x.status; }).catch((e) => console.error("order notify", e));
}

export async function POST(req: Request, { params }: C) {
  const { step } = await params;
  if (step !== "order" && step !== "confirm" && step !== "store") return json({ error: "없는 주소예요" }, 404);
  const text = await req.text();
  if (text.length > 8000) return json({ error: "내용이 너무 길어요" }, 413);
  try {
    const body = JSON.parse(text || "{}");
    // 가게에서 결제: 돈을 받지 않으므로 열쇠가 없어도 된다.
    if (step === "store") { const s = makeSummary(body); await notify(s, false); return json({ ...s, paid: false, receipt: "", test: true }); }
    const k = keys();
    if (!k) return json({ error: "아직 결제를 연결하지 않았어요" }, 503);
    if (step === "order") return json({ ...makeOrder(body, k.secret), clientKey: k.client });
    const r = await confirmOrder(body, k.secret);
    if (r.first) await notify(r.summary, true);
    return json({ ...r.summary, paid: true, receipt: r.receipt, test: k.test });
  } catch (e) {
    if (e instanceof PayError) return json({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return json({ error: "잘못된 요청이에요" }, 400);
    console.error("pay", step, e);
    return json({ error: "결제 회사와 연결하지 못했어요. 잠시 후 다시 눌러 주세요", retry: true }, 502);
  }
}
