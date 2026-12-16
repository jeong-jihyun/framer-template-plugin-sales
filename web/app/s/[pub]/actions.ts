"use server";
import { readOrder, titleOf } from "@/lib/shop";
import { kstNow, newOrder, orderByCode, setOrder, shopByPub, site, tell } from "@/lib/shopserver";

export type Placed = { ok: true; code: string; pay?: { client: string; amount: number; name: string; success: string; fail: string } } | { ok: false; message: string; errors?: Record<string, string> };
export async function placeOrder(pub: string, raw: unknown, card: boolean): Promise<Placed> {
  try {
    const s = await shopByPub(String(pub));
    if (!s?.open || !s.live.some((x) => ["card-pay", "alimtalk", "fax-order", "tracking"].includes(x))) return { ok: false, message: "지금은 주문을 받지 않아요" };
    if (card && !s.live.includes("card-pay")) return { ok: false, message: "지금은 카드로 결제할 수 없어요. 가게에서 결제를 골라 주세요" };
    const r = readOrder(raw, s.settings, kstNow());
    if (r.errors) return { ok: false, message: "표시된 칸을 고쳐 주세요", errors: r.errors };
    if (s.pub === "demo") return { ok: true, code: "demo" };
    const made = await newOrder(s.pub, { status: card ? "결제 중" : "접수", amount: r.amount, phone: r.phone, detail: r.detail });
    if (made?.say !== "ok" || !made.code) return { ok: false, message: made?.say === "busy" ? "주문이 너무 많이 들어왔어요. 가게에 전화로 주문해 주세요" : "지금은 주문을 받지 않아요" };
    if (card) return { ok: true, code: made.code, pay: { client: s.settings.tossClient, amount: r.amount, name: titleOf(r.detail).slice(0, 90), success: `${site()}/api/shop/confirm`, fail: `${site()}/s/${s.pub}?pay=fail` } };
    const o = await orderByCode(made.code);
    if (o) { const sent = await tell(s, o, "new"); if (sent.length) await setOrder(o.code, "접수", { log: sent }); }
    return { ok: true, code: made.code };
  } catch (e) { console.error("placeOrder", e instanceof Error ? e.message : e); return { ok: false, message: "주문을 보내지 못했어요. 잠시 후 다시 눌러 주세요" }; }
}
