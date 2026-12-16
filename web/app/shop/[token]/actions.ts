"use server";
import { revalidatePath } from "next/cache";
import { BASIC, blocked, CARRIERS, inputErrors, moduleOf, type Settings, type Step } from "@/lib/shop";
import { orderByCode, seal, setOrder, shopByToken, tell, testModule, toss, unseal, writeShop, type Shop } from "@/lib/shopserver";

export type Said = { ok: boolean; message: string; errors?: Record<string, string> };
const no = (message: string, errors?: Record<string, string>): Said => ({ ok: false, message, errors });
const GONE = no("이 주소를 찾지 못했어요. 판짜기공방에 새 주소를 요청해 주세요");
async function run(token: string, f: (s: Shop) => Promise<Said>): Promise<Said> {
  try { const s = await shopByToken(String(token)); if (!s) return GONE; const r = await f(s); revalidatePath(`/shop/${s.token}`); return r; }
  catch (e) { console.error("shop action", e instanceof Error ? e.message : e); return no("저장하지 못했어요. 잠시 후 다시 눌러 주세요"); }
}
const pickOf = (raw: Settings, keys: string[]) => Object.fromEntries(keys.map((k) => [k, typeof raw?.[k] === "string" ? raw[k].trim() : ""]));

export async function saveBasic(token: string, raw: Settings): Promise<Said> {
  return run(token, async (s) => {
    const v = pickOf(raw, BASIC.map((i) => i.k)), bad = inputErrors(BASIC, v);
    if (Object.keys(bad).length) return no("표시된 칸을 고쳐 주세요", bad);
    return (await writeShop(s.token, v, null, null)) ? { ok: true, message: "저장했어요. 주문서에 바로 보여요" } : GONE;
  });
}
/** 저장하고 켜기. 업체에 물어봐서 통과해야 켜진다. 실패해도 적은 것은 남긴다. */
export async function turnOn(token: string, slug: string, raw: Settings): Promise<Said> {
  return run(token, async (s) => {
    const m = moduleOf(String(slug));
    if (!m || !s.allowed.includes(m.slug)) return no("이 플러그인은 아직 쓸 수 없어요");
    const all = pickOf(raw, m.inputs.map((i) => i.k)), wait = blocked(m, s.settings);
    if (wait) return no(wait);
    const bad = inputErrors(m.inputs, all, Object.keys(s.secrets));
    if (Object.keys(bad).length) return no("표시된 칸을 고쳐 주세요", bad);
    const hidden = m.inputs.filter((i) => i.secret).map((i) => i.k), open = Object.fromEntries(Object.entries(all).filter(([k]) => !hidden.includes(k)));
    const t = await testModule(m.slug, all, (k) => all[k] || unseal(s.secrets[k]));
    if ("fail" in t) return no(t.fail);
    const boxes = Object.fromEntries(hidden.filter((k) => all[k]).map((k) => [k, seal(all[k])]));
    return (await writeShop(s.token, open, boxes, [...new Set([...s.live, m.slug])])) ? { ok: true, message: t.note } : GONE;
  });
}
export async function turnOff(token: string, slug: string): Promise<Said> {
  return run(token, async (s) => ((await writeShop(s.token, null, null, s.live.filter((x) => x !== slug))) ? { ok: true, message: "껐어요. 적은 것은 그대로 있어요" } : GONE));
}

const NEXT: Record<string, { to: string; step: Step }> = { 접수: { to: "준비", step: "ready" }, 준비: { to: "완료", step: "done" } };
export async function moveOrder(token: string, code: string, from: string, carrier: string, invoice: string): Promise<Said> {
  return run(token, async (s) => {
    const o = await orderByCode(String(code)), n = NEXT[String(from)];
    if (!o || o.token !== s.token || !n || o.status !== from) return no("그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요");
    const send = o.detail.way === "택배" && n.to === "준비", inv = String(invoice ?? "").replace(/[\s-]/g, "");
    if (send && (!/^\d{9,14}$/.test(inv) || !CARRIERS[String(carrier)])) return no("택배 회사를 고르고 송장 번호를 숫자로 적어 주세요");
    if (!(await setOrder(o.code, o.status, { status: n.to, ...(send ? { carrier, invoice: inv } : {}) }))) return no("그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요");
    const sent = await tell(s, o, n.step);
    if (sent.length) await setOrder(o.code, n.to, { log: sent });
    return { ok: true, message: "바꿨어요" };
  });
}
export async function cancelShopOrder(token: string, code: string): Promise<Said> {
  return run(token, async (s) => {
    const o = await orderByCode(String(code));
    if (!o || o.token !== s.token || !["접수", "준비"].includes(o.status)) return no("지금은 취소할 수 없는 주문이에요");
    if (o.paid && o.payment_key) {
      const r = await toss(unseal(s.secrets.tossSecret), `${encodeURIComponent(o.payment_key)}/cancel`, { cancelReason: "가게에서 취소" }, `cancel-${o.code}`);
      if (r.status !== 200 && r.data.code !== "ALREADY_CANCELED_PAYMENT") return no(`돈을 돌려주지 못해 취소하지 않았어요. ${r.data.message ?? "잠시 후 다시 눌러 주세요"}`);
    }
    return (await setOrder(o.code, o.status, { status: "취소", log: [{ at: new Date().toISOString(), text: o.paid ? "취소하고 카드 결제를 돌려줬어요" : "취소했어요", ok: true }] })) ? { ok: true, message: "취소했어요" } : no("그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요");
  });
}
export async function sendAgain(token: string, code: string, what: "talk" | "fax"): Promise<Said> {
  return run(token, async (s) => {
    const o = await orderByCode(String(code));
    if (!o || o.token !== s.token || o.status === "결제 중" || o.status === "취소" || o.log.length > 30) return no("다시 보낼 수 없는 주문이에요");
    const sent = await tell(s, o, what === "fax" ? "new" : o.status === "접수" ? "new" : o.status === "준비" ? "ready" : "done", what === "fax" ? "fax" : "talk");
    if (!sent.length) return no("먼저 설정에서 켜 주세요");
    await setOrder(o.code, o.status, { log: sent });
    return { ok: sent.every((x) => x.ok), message: sent.map((x) => x.text).join(" ") };
  });
}
