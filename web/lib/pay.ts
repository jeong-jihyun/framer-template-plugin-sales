// 주문·결제 받기: 토스페이먼츠 결제창(v2). 가격과 주문 내용은 서버가 정하고, 승인 전에 다시 맞춰 본다. 주문을 따로 저장하지 않는다.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type Group = { id: string; name: string; choices: { id: string; name: string; add?: number }[] };
export type Item = { id: string; name: string; price: number; note: string; img: string; allergy: string; groups: string[]; hot?: boolean; best?: boolean; sold?: boolean };
export type Section = { name: string; items: Item[] };
const photo = (id: string) => `https://images.unsplash.com/photo-${id}`;
/** 고르는 것마다 첫 번째가 기본값이다. 새 옵션은 여기에 더하고 메뉴의 groups에 이름을 적는다. */
export const GROUPS: Group[] = [
  { id: "temp", name: "온도", choices: [{ id: "ice", name: "차갑게" }, { id: "hot", name: "뜨겁게" }] },
  { id: "size", name: "크기", choices: [{ id: "m", name: "보통" }, { id: "l", name: "크게", add: 700 }] },
  { id: "shot", name: "커피 진하기", choices: [{ id: "n", name: "보통" }, { id: "light", name: "연하게" }, { id: "plus", name: "샷 추가", add: 500 }] },
  { id: "milk", name: "우유", choices: [{ id: "n", name: "보통 우유" }, { id: "low", name: "저지방" }, { id: "oat", name: "귀리 우유", add: 500 }] },
  { id: "sweet", name: "단맛", choices: [{ id: "n", name: "보통" }, { id: "less", name: "덜 달게" }, { id: "no", name: "시럽 빼기" }] },
  { id: "warm", name: "데우기", choices: [{ id: "n", name: "그대로" }, { id: "warm", name: "따뜻하게" }] },
];
/** 가게 이름, 메뉴, 값은 모두 지어낸 견본이다. 사진: Unsplash(상업 이용 가능, 출처 표시는 선택) */
export const SHOP = {
  name: "모퉁이 커피",
  /** 0=일요일. [여는 시, 닫는 시], 쉬는 날은 null */
  hours: [null, [8, 20], [8, 20], [8, 20], [8, 20], [8, 20], [10, 21]] as ([number, number] | null)[],
  stepMin: 15, leadMin: 15, maxEach: 20, maxAll: 50, maxLines: 12,
  menu: [
    { name: "커피", items: [
      { id: "latte", name: "모퉁이 라테", price: 5500, note: "고소한 원두에 우유를 넉넉히", img: photo("1641659736749-8bbae305e475"), allergy: "우유", groups: ["temp", "size", "shot", "milk"], best: true },
      { id: "americano", name: "아메리카노", price: 4500, note: "산미 적은 묵직한 맛", img: photo("1517959105821-eaf2591984ca"), allergy: "없음", groups: ["temp", "size", "shot"] },
      { id: "saltcream", name: "소금 크림 커피", price: 6000, note: "짭짤한 크림을 올린 찬 커피", img: photo("1680327284937-1e1cb66c3ac7"), allergy: "우유", groups: ["size", "shot", "sweet"], best: true },
      { id: "cappuccino", name: "카푸치노", price: 5500, note: "우유 거품을 도톰하게 올린 따뜻한 커피", img: photo("1485808191679-5f86510681a2"), allergy: "우유", groups: ["size", "shot", "milk"] },
    ] },
    { name: "마실 것", items: [
      { id: "matcha", name: "말차 라테", price: 6000, note: "쌉싸름한 말차와 부드러운 우유", img: photo("1582785513054-8d1bf9d69c1a"), allergy: "우유", groups: ["temp", "size", "milk", "sweet"] },
      { id: "lemon", name: "레몬 에이드", price: 6000, note: "직접 담근 레몬청과 탄산, 카페인 없음", img: photo("1621263764928-df1444c5e859"), allergy: "없음", groups: ["size", "sweet"], best: true },
      { id: "berry", name: "딸기 우유", price: 6500, note: "딸기를 으깨 넣은 우유, 카페인 없음", img: photo("1579954115545-a95591f28bfc"), allergy: "우유", groups: ["size", "milk"], sold: true },
    ] },
    { name: "구운 것", items: [
      { id: "croissant", name: "버터 크루아상", price: 4200, note: "아침에 구워 겹겹이 바삭해요", img: photo("1600521853186-93b88b3a07b0"), allergy: "밀, 우유, 달걀", groups: ["warm"], best: true },
      { id: "choco", name: "초콜릿 페이스트리", price: 4800, note: "안에 다크 초콜릿 두 줄", img: photo("1613929231151-d7571591259e"), allergy: "밀, 우유, 달걀, 대두", groups: ["warm"] },
      { id: "cheese", name: "치즈 케이크", price: 6800, note: "묵직하게 구운 한 조각", img: photo("1702925614886-50ad13c88d3f"), allergy: "밀, 우유, 달걀", groups: [] },
      { id: "cookie", name: "초코칩 쿠키", price: 3000, note: "가운데가 촉촉한 큰 쿠키", img: photo("1607114910421-a7c2b982d497"), allergy: "밀, 우유, 달걀", groups: ["warm"] },
    ] },
  ] as Section[],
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
export type Summary = { no: string; lines: { name: string; opt: string; n: number; sum: number }[]; amount: number; place: "포장" | "매장"; pickup: string; who: string; memo: string };
const mac = (secret: string, s: string) => createHmac("sha256", secret).update(s).digest("base64url");
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

const oneLine = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
/** 손님이 보낸 것 중 메뉴·옵션 번호, 개수, 시간, 이름, 요청만 쓴다. 금액은 받지 않고 여기서 계산한다. */
export function makeSummary(body: unknown, now = Date.now()): Summary {
  const b = (body ?? {}) as Record<string, unknown>;
  const all = new Map(SHOP.menu.flatMap((g) => g.items).map((i) => [i.id, i]));
  if (!Array.isArray(b.items) || !b.items.length) throw new PayError("메뉴를 담아 주세요");
  if (b.items.length > SHOP.maxLines) throw new PayError(`한 번에 ${SHOP.maxLines}가지까지 주문할 수 있어요. 나눠서 주문해 주세요`);
  const lines = b.items.map((r: { id?: unknown; n?: unknown; opts?: Record<string, unknown> } | null) => {
    const item = all.get(String(r?.id)), n = r?.n, picked = r?.opts ?? {};
    if (!item || typeof picked !== "object" || Object.keys(picked).some((k) => !item.groups.includes(k))) throw new PayError("메뉴가 바뀌었어요. 화면을 새로 열어 주세요");
    if (item.sold) throw new PayError(`${item.name}은(는) 다 팔렸어요. 장바구니에서 빼 주세요`);
    if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > SHOP.maxEach) throw new PayError(`한 메뉴는 ${SHOP.maxEach}개까지 주문할 수 있어요`);
    let one = item.price; const names: string[] = [];
    for (const g of GROUPS.filter((x) => item.groups.includes(x.id))) {
      const c = g.choices.find((x) => x.id === (picked[g.id] ?? g.choices[0].id));
      if (!c) throw new PayError("옵션이 바뀌었어요. 다시 골라 주세요");
      one += c.add ?? 0;
      if (g.id === "temp" || c !== g.choices[0]) names.push(g.id === "size" || g.id === "temp" || c.name.length > 2 ? c.name : `${g.name} ${c.name}`);
    }
    return { name: item.name, opt: names.join(", "), n, sum: one * n };
  });
  const count = lines.reduce((s, l) => s + l.n, 0), amount = lines.reduce((s, l) => s + l.sum, 0);
  if (count > SHOP.maxAll) throw new PayError(`한 번에 ${SHOP.maxAll}개까지 주문할 수 있어요`);
  const pickup = String(b.pickup ?? "");
  if (!slots(now).times.some((t) => t.value === pickup)) throw new PayError("받을 시간을 다시 골라 주세요");
  const who = oneLine(b.who), memo = oneLine(b.memo);
  if (!who || who.length > 10) throw new PayError("부를 이름을 10자 안으로 적어 주세요");
  if (memo.length > 60) throw new PayError("요청 사항을 60자 안으로 적어 주세요");
  if (b.place !== "포장" && b.place !== "매장") throw new PayError("포장인지 매장인지 골라 주세요");
  return { no: String(100 + (randomBytes(2).readUInt16BE() % 900)), lines, amount, place: b.place, pickup, who, memo };
}
/** 결제창에 넘길 주문. 서명한 표(token)로 승인 때 다시 맞춰 본다. */
export function makeOrder(body: unknown, secret: string, now = Date.now()) {
  const s = makeSummary(body, now), { no, lines, amount, pickup } = s;
  const orderId = `cafe_${randomBytes(12).toString("hex")}`, order = JSON.stringify(s);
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
