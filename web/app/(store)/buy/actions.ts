"use server";
import { buyByCode, cartOf, newBuy, payBuy, testMode } from "@/lib/buy";
import { keys } from "@/lib/pay";
import { moduleOf } from "@/lib/shop";
import { ready, site } from "@/lib/shopserver";
import { EMAIL_RE } from "@/lib/validate";

export type Started = { ok: true; code: string; pay: { client: string; amount: number; name: string; success: string; fail: string } | "free" | "pretend" } | { ok: false; message: string; errors?: Record<string, string> };
const no = (message: string, errors?: Record<string, string>): Started => ({ ok: false, message, errors });
export async function startBuy(raw: { t: string; plugins: string[]; email: string; shop: string; agree: boolean; total: number; website: string }): Promise<Started> {
  try {
    if (!ready() || raw.website) return no("지금은 여기에서 살 수 없어요. 문의를 남겨 주세요");
    const email = String(raw.email).trim(), shop = String(raw.shop).replace(/\s+/g, " ").trim(), want = Array.isArray(raw.plugins) ? raw.plugins.map(String).slice(0, 30) : [], e: Record<string, string> = {};
    const c = await cartOf(String(raw.t), want);
    if (!c) return no("상품을 불러오지 못했어요. 잠시 후 다시 눌러 주세요");
    const needShop = c.bill.picked.some((p) => moduleOf(p.slug));
    if (!EMAIL_RE.test(email) || email.length > 200) e.email = "이메일 주소를 다시 확인해 주세요";
    if (needShop && (!shop || [...shop].length > 40)) e.shop = "가게 이름을 40자 안으로 적어 주세요";
    if (!raw.agree) e.agree = "동의해 주셔야 살 수 있어요";
    if (Object.keys(e).length) return no("표시된 칸을 고쳐 주세요", e);
    if ((raw.t && !c.item) || c.bill.picked.length !== new Set(want).size || c.total !== raw.total) return no("그사이 상품이나 값이 바뀌었어요. 화면을 새로 열어 확인해 주세요");
    const lines = [...(c.item ? [{ item: c.item.id, price: c.item.site_price }] : []), ...c.bill.picked.map((p) => ({ slug: p.slug, price: p.price }))];
    if (!lines.length) return no("살 것을 골라 주세요");
    const free = c.total === 0, made = await newBuy({ email, shop: needShop ? shop : "", amount: c.total, monthly: c.bill.monthly, pack: c.bill.pack, test: !free && testMode(), lines });
    if (made?.say !== "ok" || !made.code) return no(made?.say === "busy" ? "짧은 시간에 주문이 많이 들어왔어요. 한 시간 뒤에 다시 해 주세요" : made ? "그사이 상품이나 값이 바뀌었어요. 화면을 새로 열어 확인해 주세요" : "지금은 여기에서 살 수 없어요. 문의를 남겨 주세요");
    if (free) { const b = await buyByCode(made.code); if (!b || !(await payBuy(b, "", ""))) throw new Error("free buy"); return { ok: true, code: made.code, pay: "free" }; }
    const k = keys(), name = c.item?.name ?? c.bill.picked[0].name, more = lines.length - 1, back = new URLSearchParams({ ...(c.item ? { t: c.item.id } : {}), ...(c.bill.picked.length ? { p: c.bill.picked.map((p) => p.slug).join(",") } : {}) });
    return { ok: true, code: made.code, pay: k ? { client: k.client, amount: c.total, name: `${name}${more ? ` 외 ${more}개` : ""}`.slice(0, 90), success: `${site()}/api/buy/confirm`, fail: `${site()}/buy?${back}&pay=fail` } : "pretend" };
  } catch (x) { console.error("startBuy", x instanceof Error ? x.message : x); return no("주문을 만들지 못했어요. 잠시 후 다시 눌러 주세요"); }
}
/** 결제 회사 열쇠를 아직 넣지 않았을 때만 쓰는 시험 결제 */
export async function pretendPay(code: string): Promise<{ ok: boolean }> {
  try { const b = keys() ? null : await buyByCode(String(code)); return { ok: !!b?.test && (await payBuy(b, "", "")) }; }
  catch (x) { console.error("pretendPay", x instanceof Error ? x.message : x); return { ok: false }; }
}
