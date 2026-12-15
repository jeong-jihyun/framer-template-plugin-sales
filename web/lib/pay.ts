// 주문·결제 받기: 토스페이먼츠 결제창(v2). 가격과 주문 내용은 서버가 정하고, 승인 전에 다시 맞춰 본다. 주문을 따로 저장하지 않는다.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type Item = { id: string; name: string; price: number; note?: string; sold?: boolean };
export type Group = { name: string; items: Item[] };
export const SHOP = {
  name: "모퉁이 커피",
  /** 0=일요일. [여는 시, 닫는 시], 쉬는 날은 null */
  hours: [null, [8, 20], [8, 20], [8, 20], [8, 20], [8, 20], [10, 21]] as ([number, number] | null)[],
  stepMin: 15, leadMin: 15, maxEach: 20, maxAll: 50,
  menu: [
    { name: "커피", items: [{ id: "latte", name: "모퉁이 라테", price: 5500, note: "고소한 원두에 우유를 넉넉히" }, { id: "americano", name: "아메리카노", price: 4500, note: "산미 적은 묵직한 맛" }, { id: "saltcream", name: "소금 크림 커피", price: 6000, note: "짭짤한 크림을 올린 찬 커피" }] },
    { name: "마실 것", items: [{ id: "plum", name: "자두 에이드", price: 6000, note: "여름에 담근 자두청" }, { id: "barley", name: "보리 우유", price: 5000, note: "볶은 보리와 우유, 카페인 없음" }, { id: "yuja", name: "유자차", price: 5500, note: "겨울에만" }] },
    { name: "구운 것", items: [{ id: "toast", name: "버터 식빵 두 쪽", price: 4000, note: "주문하면 바로 구워요" }, { id: "walnut", name: "호두 파이", price: 5800, note: "하루 여덟 조각" }, { id: "cookie", name: "오늘의 쿠키", price: 3000, note: "아침마다 종류가 바뀌어요" }] },
  ] as Group[],
};

const KST = 9 * 3600e3, MIN = 60e3, DAYS = "일월화수목금토";
/** 찾으러 올 수 있는 시간. 오늘 남은 시간이 없으면 다음 여는 날을 준다. 값은 한국 시각 "2026-12-16 08:15" */
export function slots(now = Date.now()): { day: string; times: { value: string; label: string }[] } {
  const base = new Date(now + KST);
  for (let i = 0; i < 8; i++) {
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + i)), h = SHOP.hours[d.getUTCDay()];
    if (!h) continue;
    const date = d.toISOString().slice(0, 10), times = [];
    for (let m = h[0] * 60; m < h[1] * 60; m += SHOP.stepMin) {
      if (d.getTime() + m * MIN - KST < now + SHOP.leadMin * MIN) continue;
      const label = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      times.push({ value: `${date} ${label}`, label });
    }
    if (times.length) return { day: `${i === 0 ? "오늘" : i === 1 ? "내일" : `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`} (${DAYS[d.getUTCDay()]})`, times };
  }
  return { day: "", times: [] };
}

/** 열쇠가 없거나 짝이 안 맞으면 null. 실수로 진짜 돈이 나가지 않게, 실제 열쇠는 PAY_LIVE=1 일 때만 받는다. */
export function keys(env: Record<string, string | undefined> = process.env) {
  const client = env.TOSS_CLIENT_KEY?.trim() ?? "", secret = env.TOSS_SECRET_KEY?.trim() ?? "";
  if (/^test_ck_/.test(client) && /^test_sk_/.test(secret)) return { client, secret, test: true };
  if (env.PAY_LIVE === "1" && /^live_ck_/.test(client) && /^live_sk_/.test(secret)) return { client, secret, test: false };
  return null;
}

export class PayError extends Error { constructor(message: string, public status = 400) { super(message); } }
export type Summary = { no: string; lines: { name: string; n: number; sum: number }[]; amount: number; pickup: string; who: string };
const mac = (secret: string, s: string) => createHmac("sha256", secret).update(s).digest("base64url");
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** 손님이 보낸 것 중 메뉴 번호와 개수, 시간, 이름만 쓴다. 금액은 받지 않는다. */
export function makeOrder(body: unknown, secret: string, now = Date.now()) {
  const b = (body ?? {}) as { items?: unknown; pickup?: unknown; who?: unknown };
  const all = new Map(SHOP.menu.flatMap((g) => g.items).map((i) => [i.id, i]));
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > all.size) throw new PayError("메뉴를 담아 주세요");
  const seen = new Set<string>();
  const lines = b.items.map((r: { id?: unknown; n?: unknown } | null) => {
    const item = all.get(String(r?.id)), n = r?.n;
    if (!item || seen.has(item.id)) throw new PayError("메뉴가 바뀌었어요. 화면을 새로 열어 주세요");
    if (item.sold) throw new PayError(`${item.name}은(는) 다 팔렸어요`);
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > SHOP.maxEach) throw new PayError(`한 메뉴는 ${SHOP.maxEach}개까지 주문할 수 있어요`);
    seen.add(item.id);
    return { name: item.name, n, sum: item.price * n };
  });
  const count = lines.reduce((s, l) => s + l.n, 0), amount = lines.reduce((s, l) => s + l.sum, 0);
  if (count > SHOP.maxAll) throw new PayError(`한 번에 ${SHOP.maxAll}개까지 주문할 수 있어요`);
  const pickup = String(b.pickup ?? "");
  if (!slots(now).times.some((t) => t.value === pickup)) throw new PayError("찾으러 올 시간을 다시 골라 주세요");
  const who = typeof b.who === "string" ? b.who.replace(/\s+/g, " ").trim() : "";
  if (!who || who.length > 10) throw new PayError("부를 이름을 10자 안으로 적어 주세요");
  const orderId = `cafe_${randomBytes(12).toString("hex")}`, no = String((parseInt(orderId.slice(-6), 16) % 900) + 100);
  const order = JSON.stringify({ no, lines, amount, pickup, who } satisfies Summary);
  const orderName = `${no}번 ${lines[0].name}${lines.length > 1 ? ` 외 ${lines.length - 1}건` : ` ${lines[0].n}개`} ${pickup.slice(5)}`;
  const head = Buffer.from(JSON.stringify({ i: orderId, a: amount, x: now + 40 * MIN, h: mac(secret, `${orderName}\n${order}`) })).toString("base64url");
  return { orderId, orderName, amount, order, token: `${head}.${mac(secret, head)}` };
}

type Payment = { status?: string; orderId?: string; orderName?: string; totalAmount?: number; metadata?: { order?: string } | null; receipt?: { url?: string } | null; message?: string; code?: string };
async function toss(path: string, secret: string, body?: object): Promise<{ ok: boolean; data: Payment }> {
  const r = await fetch(`https://api.tosspayments.com/v1/payments/${path}`, {
    method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(20_000),
    headers: { authorization: `Basic ${Buffer.from(`${secret}:`).toString("base64")}`, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { ok: r.ok, data: (await r.json().catch(() => ({}))) as Payment };
}

/** 승인. 새로고침으로 두 번 불려도 돈은 한 번만 나가고 같은 결과를 준다. */
export async function confirmOrder(body: unknown, secret: string, now = Date.now()): Promise<{ summary: Summary; receipt: string; first: boolean }> {
  const b = (body ?? {}) as { paymentKey?: unknown; token?: unknown };
  const key = String(b.paymentKey ?? ""), [head = "", sig = ""] = String(b.token ?? "").split(".");
  if (!/^[\w=-]{6,200}$/.test(key) || !head || !same(sig, mac(secret, head))) throw new PayError("주문을 확인할 수 없어요. 결제되지 않았어요");
  const t = JSON.parse(Buffer.from(head, "base64url").toString()) as { i: string; a: number; x: number; h: string };
  const seen = await toss(encodeURIComponent(key), secret);
  if (!seen.ok) throw new PayError("결제 내용을 찾지 못했어요. 결제되지 않았어요");
  const p = seen.data, order = p.metadata?.order ?? "";
  if (p.orderId !== t.i || p.totalAmount !== t.a || !same(mac(secret, `${p.orderName}\n${order}`), t.h)) throw new PayError("주문 내용이 결제 도중 바뀌어 멈췄어요. 결제되지 않았어요");
  const summary = JSON.parse(order) as Summary;
  if (p.status === "DONE") return { summary, receipt: p.receipt?.url ?? "", first: false };
  if (p.status !== "IN_PROGRESS" || now > t.x) throw new PayError("결제 시간이 지났어요. 결제되지 않았으니 다시 주문해 주세요");
  const done = await toss("confirm", secret, { paymentKey: key, orderId: t.i, amount: t.a });
  if (done.ok && done.data.status === "DONE") return { summary, receipt: done.data.receipt?.url ?? "", first: true };
  if (done.data.code === "ALREADY_PROCESSED_PAYMENT") return { summary, receipt: "", first: false };
  throw new PayError(done.data.message ? `${done.data.message} (결제되지 않았어요)` : "결제가 승인되지 않았어요");
}
