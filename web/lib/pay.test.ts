import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmOrder, GROUPS, keys, makeOrder, makeSummary, SHOP, slots } from "./pay";
const S = "test_sk_x", NOW = Date.parse("2026-12-16T09:07:00+09:00");
const good = { items: [{ id: "latte", n: 2 }, { id: "cookie", n: 1 }], pickup: "2026-12-16 09:30", who: "지현", place: "포장" };
const paid = (o: ReturnType<typeof makeOrder>, x = {}) => ({ status: "IN_PROGRESS", orderId: o.orderId, orderName: o.orderName, totalAmount: o.amount, metadata: { order: o.order }, ...x });
const api = (first: object, second: object = { status: "DONE" }, ok = true) => { const f = vi.fn().mockResolvedValueOnce(Response.json(first)).mockResolvedValueOnce(Response.json(second, { status: ok ? 200 : 400 })); vi.stubGlobal("fetch", f); return f; };
afterEach(() => vi.unstubAllGlobals());

describe("찾으러 올 시간", () => {
  it("지금부터 15분 뒤부터", () => expect(slots(NOW).times[0].label).toBe("09:30"));
  it("밤에는 다음 날", () => expect(slots(Date.parse("2026-12-16T20:00:00+09:00")).times[0].value).toBe("2026-12-17 08:00"));
  it("토요일 밤에는 일요일을 건너뛴다", () => expect(slots(Date.parse("2026-12-19T21:00:00+09:00")).times[0].value).toBe("2026-12-21 08:00"));
  it("새벽에는 오늘 여는 시각", () => expect(slots(Date.parse("2026-12-16T00:10:00+09:00"))).toMatchObject({ day: "오늘 (수)" }));
});
describe("주문", () => {
  it("금액은 서버 가격으로 계산하고 손님이 보낸 금액은 무시한다", () => expect(makeOrder({ ...good, amount: 1, items: [{ id: "latte", n: 2, price: 1 }, { id: "cookie", n: 1 }] }, S, NOW).amount).toBe(14000));
  it.each([[{ ...good, items: [] }], [{ ...good, items: [{ id: "latte", n: -1 }] }], [{ ...good, items: [{ id: "latte", n: 1.5 }] }], [{ ...good, items: [{ id: "latte", n: "2" }] }], [{ ...good, items: [{ id: "없음", n: 1 }] }], [{ ...good, items: [{ id: "berry", n: 1 }] }], [{ ...good, items: [{ id: "latte", n: 1, opts: { warm: "warm" } }] }], [{ ...good, items: [{ id: "latte", n: 1, opts: { size: "xxl" } }] }], [{ ...good, place: "배달" }], [{ ...good, memo: "가".repeat(61) }], [{ ...good, pickup: "2026-12-16 09:00" }], [{ ...good, who: " " }], [null]])("잘못된 주문 거절 %#", (b) => expect(() => makeOrder(b, S, NOW)).toThrow());
  it("옵션 값이 서버에서 더해지고 고른 것만 적힌다", () => {
    const s = makeSummary({ ...good, items: [{ id: "latte", n: 2, opts: { temp: "hot", size: "l", shot: "plus", milk: "oat" } }, { id: "latte", n: 1 }, { id: "croissant", n: 1, opts: { warm: "warm" } }] }, NOW);
    expect(s.lines).toEqual([{ name: "모퉁이 라테", opt: "뜨겁게, 크게, 샷 추가, 귀리 우유", n: 2, sum: 14400 }, { name: "모퉁이 라테", opt: "차갑게", n: 1, sum: 5500 }, { name: "버터 크루아상", opt: "따뜻하게", n: 1, sum: 4200 }]); expect(s.amount).toBe(24100);
  });
  it("가장 긴 주문도 결제 회사의 2,000자 한도 안", () => {
    const items = Array.from({ length: SHOP.maxLines }, () => ({ id: "matcha", n: 4, opts: { temp: "hot", size: "l", milk: "oat", sweet: "no" } }));
    expect(makeOrder({ ...good, items, memo: "가".repeat(60) }, S, NOW).order.length).toBeLessThan(2000);
  });
  it("메뉴판 점검: 번호가 겹치지 않고 모르는 옵션이 없다", () => { const all = SHOP.menu.flatMap((g) => g.items); expect(new Set(all.map((i) => i.id)).size).toBe(all.length); expect(all.flatMap((i) => i.groups).filter((g) => !GROUPS.some((x) => x.id === g))).toEqual([]); });
  it("주문 이름은 100자, 번호는 64자 안", () => { const o = makeOrder(good, S, NOW); expect(o.orderName.length).toBeLessThan(100); expect(o.orderId).toMatch(/^[\w=-]{6,64}$/); });
});
describe("승인", () => {
  const o = makeOrder(good, S, NOW), b = { paymentKey: "pay_12345", token: o.token };
  it("맞으면 승인", async () => { const f = api(paid(o)); expect((await confirmOrder(b, S, NOW)).first).toBe(true); expect(JSON.parse(f.mock.calls[1][1].body)).toEqual({ paymentKey: "pay_12345", orderId: o.orderId, amount: 14000 }); });
  it("새로고침은 다시 승인하지 않는다", async () => { const f = api(paid(o, { status: "DONE" })); expect((await confirmOrder(b, S, NOW)).first).toBe(false); expect(f).toHaveBeenCalledTimes(1); });
  it.each([[{ totalAmount: 100 }], [{ orderId: "other" }], [{ orderName: "라테 100개" }], [{ metadata: { order: o.order.replace('"n":2', '"n":20') } }], [{ metadata: null }], [{ status: "EXPIRED" }]])("바뀐 주문은 승인하지 않는다 %#", async (x) => { const f = api(paid(o, x)); await expect(confirmOrder(b, S, NOW)).rejects.toThrow("결제되지 않았"); expect(f).toHaveBeenCalledTimes(1); });
  it("서명이 다르면 부르지도 않는다", async () => { const f = api({}); await expect(confirmOrder({ ...b, token: `${o.token}x` }, S, NOW)).rejects.toThrow(); expect(f).not.toHaveBeenCalled(); });
  it("카드 거절", async () => { api(paid(o), { code: "REJECT_CARD_COMPANY", message: "한도 초과" }, false); await expect(confirmOrder(b, S, NOW)).rejects.toThrow("한도 초과"); });
});
describe("열쇠", () => {
  it("시험 열쇠", () => expect(keys({ TOSS_CLIENT_KEY: "test_ck_a", TOSS_SECRET_KEY: " test_sk_b " })?.test).toBe(true));
  it("실제 열쇠는 따로 켜야 한다", () => { const e = { TOSS_CLIENT_KEY: "live_ck_a", TOSS_SECRET_KEY: "live_sk_b" }; expect(keys(e)).toBeNull(); expect(keys({ ...e, PAY_LIVE: "1" })?.test).toBe(false); });
  it("섞이거나 종류가 다르면 끈다", () => { expect(keys({ TOSS_CLIENT_KEY: "test_ck_a", TOSS_SECRET_KEY: "live_sk_b", PAY_LIVE: "1" })).toBeNull(); expect(keys({ TOSS_CLIENT_KEY: "test_gck_a", TOSS_SECRET_KEY: "test_gsk_b" })).toBeNull(); });
});
