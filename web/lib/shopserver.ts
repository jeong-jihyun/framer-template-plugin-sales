import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { faxHtml, isMobile, message, readTrack, type Detail, type Settings, type Step, type Track } from "./shop";
import { anon } from "./store";
import { supabaseServer } from "./supabase/server";

export type Shop = { id: string; token: string; pub: string; name: string; allowed: string[]; live: string[]; settings: Settings; secrets: Record<string, string>; open: boolean };
export type ShopOrder = { code: string; no: string; status: "결제 중" | "접수" | "준비" | "완료" | "취소"; amount: number; paid: boolean; payment_key: string; receipt: string; phone: string; detail: Detail; carrier: string; invoice: string; log: { at: string; text: string; ok: boolean }[]; created_at: string };
/** 설명 화면에서 눌러 보는 견본 가게. 이름과 주소는 지어낸 것이고 아무 데도 보내지 않는다. */
export const DEMO_SHOP: Shop = { id: "demo", token: "", pub: "demo", name: "들꽃 작업실", open: true, secrets: {}, allowed: [], live: ["card-pay", "map", "naver-booking", "kakao-chat", "intro-video", "alimtalk", "fax-order", "tracking"], settings: { products: "축하화환 | 89000 | 3단, 리본 포함\n꽃다발 | 45000 | 제철 꽃으로 묶어요\n작은 화분 | 28000 | 물 주는 법 카드 포함", way: "가게 배달", ribbon: "받기", notice: "견본이에요. 주문하고 결제해도 실제로 보내지 않아요.", addr: "예시시 예시구 예시로 12", bookingText: "", chatText: "", videoTitle: "1분 작업실 소개" } };
export const DEMO_ORDER: ShopOrder & { pub: string; token: string } = { code: "demo", pub: "demo", token: "", no: "1217-1", status: "준비", amount: 89000, paid: true, payment_key: "", receipt: "", phone: "01000000000", carrier: "04", invoice: "000000000000", log: [], created_at: "2026-12-17T01:00:00Z", detail: { lines: [{ name: "축하화환", n: 1, sum: 89000 }], way: "택배", who: "김예시", when: "", to: "예시 예식장 2층", toPhone: "", addr: "예시시 예시구 예시로 34", from: "예시회사", ribbon: "결혼을 축하합니다", memo: "" } };
const DEMO_TRACK: Track = { done: false, level: 4, steps: [{ at: "12월 17일 10:20", where: "예시 터미널", what: "이동 중" }, { at: "12월 17일 07:10", where: "예시 영업소", what: "택배 회사가 받음" }] };
const sha = (s: string) => createHash("sha256").update(s);
const root = () => process.env.SHOP_KEY ?? "";
/** DB 함수에 보이는 열쇠. 암호용 열쇠와 다르게 만들어, 하나가 새도 다른 하나는 안전하다. */
const dbKey = () => sha(`db:${root()}`).digest("hex");
export const ready = () => root().length >= 32;
/** 로그인한 상점 주인이 관리 화면을 열 때 서버 열쇠의 지문을 DB에 한 번 적는다. */
export async function claim(): Promise<"ok" | "none" | "changed" | "no"> {
  if (!ready()) return "none";
  const { data, error } = await (await supabaseServer()).rpc("bench_server_claim", { p_key: dbKey() });
  if (error) { console.error("bench_server_claim", error.message); return "no"; }
  return data;
}
export function seal(text: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", sha(`enc:${root()}`).digest(), iv);
  return Buffer.concat([iv, c.update(text, "utf8"), c.final(), c.getAuthTag()]).toString("base64");
}
export function unseal(box: string | undefined): string {
  if (!box) return "";
  const b = Buffer.from(box, "base64"), d = createDecipheriv("aes-256-gcm", sha(`enc:${root()}`).digest(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8");
}
export async function call<T>(fn: string, args: object): Promise<T> {
  const { data, error } = await anon().rpc(fn, { p_key: dbKey(), ...args });
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}
export const HEX32 = /^[0-9a-f]{32}$/;
export const shopByToken = cache(async (t: string) => (HEX32.test(t) ? call<Shop | null>("bench_shop_read", { p_token: t, p_pub: null }) : null));
export const shopByPub = cache(async (p: string) => (p === "demo" ? DEMO_SHOP : /^[0-9a-f]{10}$/.test(p) ? call<Shop | null>("bench_shop_read", { p_token: null, p_pub: p }) : null));
export const writeShop = (token: string, settings: Settings | null, secrets: Record<string, string> | null, live: string[] | null) => call<boolean>("bench_shop_write", { p_token: token, p_settings: settings, p_secrets: secrets, p_live: live });
export const newOrder = (pub: string, order: object) => call<{ say: string; code?: string } | null>("bench_shop_order_new", { p_pub: pub, p_order: order });
export const orderByCode = (c: string) => (c === "demo" ? Promise.resolve(DEMO_ORDER) : HEX32.test(c) ? call<(ShopOrder & { pub: string; token: string }) | null>("bench_shop_order_read", { p_code: c }) : Promise.resolve(null));
export const ordersOf = (token: string) => call<ShopOrder[]>("bench_shop_order_list", { p_token: token });
export const setOrder = (code: string, from: string, set: object) => call<boolean>("bench_shop_order_set", { p_code: code, p_from: from, p_set: set });
export const site = () => process.env.SITE_ORIGIN ?? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`;
export const kstNow = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16);

const T = () => AbortSignal.timeout(12_000);
async function solapi(key: string, secret: string, path: string, body?: object): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const { createHmac } = await import("node:crypto"), date = new Date().toISOString(), salt = randomBytes(16).toString("hex");
  const r = await fetch(`https://api.solapi.com/${path}`, { method: body ? "POST" : "GET", cache: "no-store", signal: T(), headers: { authorization: `HMAC-SHA256 apiKey=${key}, date=${date}, salt=${salt}, signature=${createHmac("sha256", secret).update(date + salt).digest("hex")}`, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
}
export async function toss(secret: string, path: string, body?: object, idem?: string): Promise<{ status: number; data: { code?: string; message?: string; status?: string; orderId?: string; totalAmount?: number; receipt?: { url?: string } | null } }> {
  const r = await fetch(`https://api.tosspayments.com/v1/payments/${path}`, { method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(20_000), headers: { authorization: `Basic ${Buffer.from(`${secret}:`).toString("base64")}`, "content-type": "application/json", ...(idem ? { "idempotency-key": idem } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
async function sweet(key: string, path: string, q: Record<string, string> = {}): Promise<Record<string, unknown>> {
  const r = await fetch(`https://info.sweettracker.co.kr/api/v1/${path}?${new URLSearchParams({ t_key: key, ...q })}`, { cache: "no-store", signal: T() });
  return r.json().catch(() => ({}));
}

/** 켜기 전에 업체에 실제로 물어본다. 문제가 없으면 null, 있으면 가게가 할 일을 적은 글. */
export async function testModule(slug: string, v: Settings, secret: (k: string) => string): Promise<{ fail: string } | { note: string }> {
  try {
    if (slug === "card-pay") {
      const live = v.tossClient.startsWith("live_"), sk = secret("tossSecret");
      if (live !== sk.startsWith("live_")) return { fail: "두 키의 종류가 달라요. 시험 키끼리, 실제 키끼리 넣어 주세요" };
      if (live && process.env.PAY_LIVE !== "1") return { fail: "지금은 시험 키만 켤 수 있어요. 실제 결제는 판짜기공방에 요청해 주세요" };
      const r = await toss(sk, "orders/layoutbench-check");
      if (r.status === 401 || r.status === 403) return { fail: "토스페이먼츠가 시크릿 키를 받아 주지 않아요. 다시 복사해 넣어 주세요" };
      if (r.status !== 404 && r.status !== 200) return { fail: "토스페이먼츠가 지금 답하지 않아요. 잠시 후 다시 켜 주세요" };
      return { note: live ? "실제 결제가 켜졌어요. 내 카드로 한 번 결제하고 취소해 보세요" : "시험 결제가 켜졌어요. 돈은 나가지 않아요" };
    }
    if (slug === "alimtalk" || slug === "fax-order") {
      const r = await solapi(v.solapiKey, secret("solapiSecret"), "cash/v1/balance");
      if (!r.ok) return { fail: "솔라피가 열쇠를 받아 주지 않아요. API Key와 Secret을 다시 복사해 넣어 주세요" };
      const left = Number(r.data.balance ?? 0) + Number(r.data.point ?? 0);
      return { note: `솔라피와 연결됐어요. 남은 금액 ${Math.floor(left).toLocaleString("ko-KR")}원${left < 100 ? ". 보내려면 충전해 주세요" : ""}` };
    }
    if (slug === "tracking") { const r = await sweet(secret("trackKey"), "companylist"); return Array.isArray(r.Company) ? { note: "스마트택배와 연결됐어요" } : { fail: "스마트택배가 키를 받아 주지 않아요. 다시 복사해 넣어 주세요" }; }
    return { note: "켜졌어요" };
  } catch (e) { console.error("testModule", slug, e instanceof Error ? e.message : e); return { fail: "업체와 연결하지 못했어요. 잠시 후 다시 켜 주세요" }; }
}

type Sent = { at: string; text: string; ok: boolean };
const log = (text: string, ok: boolean): Sent => ({ at: new Date().toISOString(), text, ok });
const why = (d: Record<string, unknown>) => { const f = (d.failedMessageList as { statusMessage?: string }[] | undefined)?.[0]; return String(f?.statusMessage ?? d.errorMessage ?? "까닭을 알 수 없어요").slice(0, 120); };
/** 손님 알림과 발주 팩스. 실패해도 주문은 그대로 두고 까닭을 주문에 남긴다. */
export async function tell(shop: Shop, o: Pick<ShopOrder, "code" | "no" | "amount" | "phone" | "detail" | "created_at">, step: Step, only?: "talk" | "fax"): Promise<Sent[]> {
  const s = shop.settings, out: Sent[] = [], jobs: Promise<void>[] = [], key = () => [s.solapiKey, unseal(shop.secrets.solapiSecret)] as const;
  if (only !== "fax" && shop.live.includes("alimtalk") && isMobile(o.phone)) jobs.push((async () => {
    const name = step === "new" ? "접수" : step === "ready" ? "준비·발송" : "완료", talk = !!s.pfId;
    try {
      const m = message(step, { shop: shop.name, no: o.no, detail: o.detail, amount: o.amount, link: `${site()}/o/${o.code}` });
      const r = await solapi(...key(), "messages/v4/send-many/fast", { messages: [{ to: o.phone, from: s.solapiFrom.replace(/\D/g, ""), text: m.text, ...(talk ? { kakaoOptions: { pfId: s.pfId, templateId: step === "new" ? s.tplNew : step === "ready" ? s.tplReady : s.tplDone, variables: m.variables, disableSms: false } } : {}) }] });
      const bad = !r.ok || !!(r.data.failedMessageList as unknown[] | undefined)?.length;
      out.push(log(bad ? `${name} 알림을 못 보냈어요: ${why(r.data)}` : `${name} ${talk ? "알림톡" : "문자"}을 맡겼어요`.replace("문자을", "문자를"), !bad));
    } catch { out.push(log(`${name} 알림을 못 보냈어요: 솔라피와 연결되지 않아요`, false)); }
  })());
  if (only !== "talk" && step === "new" && shop.live.includes("fax-order")) jobs.push((async () => {
    try {
      const html = faxHtml({ shop: shop.name, no: o.no, phone: o.phone, detail: o.detail, at: new Date(o.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) });
      const up = await solapi(...key(), "storage/v1/files", { file: Buffer.from(html).toString("base64"), type: "FAX", name: `order-${o.no}.html` });
      if (!up.ok || !up.data.fileId) { out.push(log(`발주서 팩스를 못 보냈어요: ${why(up.data)}`, false)); return; }
      const r = await solapi(...key(), "messages/v4/send-many/fast", { messages: [{ to: s.faxTo.replace(/\D/g, ""), from: s.solapiFrom.replace(/\D/g, ""), type: "FAX", faxOptions: { fileIds: [up.data.fileId] } }] });
      const bad = !r.ok || !!(r.data.failedMessageList as unknown[] | undefined)?.length;
      out.push(log(bad ? `발주서 팩스를 못 보냈어요: ${why(r.data)}` : "발주서 팩스를 맡겼어요", !bad));
    } catch { out.push(log("발주서 팩스를 못 보냈어요: 솔라피와 연결되지 않아요", false)); }
  })());
  await Promise.all(jobs);
  return out;
}

const seen = new Map<string, { t: number; v: Track | null }>();
/** 같은 송장은 하루 조회 횟수가 정해져 있어 10분 동안 다시 묻지 않는다. */
export async function trackOf(shop: Shop, carrier: string, invoice: string): Promise<Track | null> {
  if (shop.pub === "demo") return DEMO_TRACK;
  if (!shop.live.includes("tracking") || !invoice) return null;
  const k = `${shop.id}/${carrier}/${invoice}`, hit = seen.get(k);
  if (hit && Date.now() - hit.t < 600_000) return hit.v;
  const v = await sweet(unseal(shop.secrets.trackKey), "trackingInfo", { t_code: carrier, t_invoice: invoice }).then(readTrack).catch(() => null);
  if (seen.size > 500) seen.clear();
  seen.set(k, { t: Date.now(), v });
  return v;
}
