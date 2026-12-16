import { describe, expect, it } from "vitest";
import seed from "../supabase/plugins.seed.json";
import { BASIC, bookingLink, channelId, faxHtml, inputErrors, message, MODULES, moduleOf, products, readOrder, readTrack, TEMPLATES, youtubeId } from "./shop";
const set = { products: "축하화환 | 89,000원 | 3단\n꽃다발 | 45000", way: "가게 배달", ribbon: "받기" };
const form = { items: [{ id: "축하화환#89000", n: 2 }], who: "김예시", phone: "010-0000-0000", when: "2026-12-20T15:00", to: "행복 예식장 2층", toPhone: "", addr: "서울시 예시구 1", from: "예시회사", ribbon: "결혼을 축하합니다", memo: "", agree: true };
describe("가맹점 개통", () => {
  it("등록된 플러그인마다 설정 빈칸이 있다", () => { expect(MODULES.map((m) => m.slug).sort()).toEqual(seed.plugins.filter((p) => p.state === "바로 개통").map((p) => p.slug).sort()); });
  it("주소 읽기", () => {
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("dQw4w9WgXcQ"); expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&x=1")).toBe("dQw4w9WgXcQ"); expect(youtubeId("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(channelId("http://pf.kakao.com/_abCD/chat")).toBe("_abCD"); expect(channelId("https://evil.com/_abCD")).toBeNull(); expect(channelId("javascript:alert(1)")).toBeNull();
    expect(bookingLink("booking.naver.com/booking/13/bizes/1")).toBe("https://booking.naver.com/booking/13/bizes/1"); expect(bookingLink("https://booking.naver.com.evil.io/a")).toBeNull();
  });
  it("빈칸 검사", () => {
    expect(inputErrors(BASIC, set)).toEqual({}); expect(inputErrors(BASIC, { ...set, products: "꽃 | 비쌈" }).products).toContain("1번째 줄");
    const pay = moduleOf("card-pay")!.inputs; expect(Object.keys(inputErrors(pay, { tossClient: "test_gck_a" }))).toEqual(["tossClient", "tossSecret"]); expect(inputErrors(pay, { tossClient: "test_ck_a" }, ["tossSecret"])).toEqual({});
    const talk = moduleOf("alimtalk")!.inputs, base = { solapiKey: "NCS", solapiSecret: "s", solapiFrom: "02-123-4567" }; expect(inputErrors(talk, base)).toEqual({}); expect(Object.keys(inputErrors(talk, { ...base, pfId: "KA" }))).toEqual(["tplNew", "tplReady", "tplDone"]);
  });
  it("금액은 설정으로 계산하고 값이 바뀐 상품은 막는다", () => {
    expect(products(set.products)[0].price).toBe(89000);
    expect(readOrder({ ...form, amount: 1 }, set, "2026-12-17T09:00")).toMatchObject({ errors: null, amount: 178000, phone: "01000000000" });
    expect(readOrder({ ...form, items: [{ id: "축하화환#1000", n: 1 }] }, set, "2026-12-17T09:00").errors).toHaveProperty("items");
    for (const n of [0, -1, 1.5, 100, "2"]) expect(readOrder({ ...form, items: [{ id: "꽃다발#45000", n }] }, set, "2026-12-17T09:00").errors).toHaveProperty("items");
    expect(Object.keys(readOrder({ ...form, when: "2026-12-17T08:00", addr: "", agree: false }, set, "2026-12-17T09:00").errors!)).toEqual(["when", "addr", "agree"]);
    expect(readOrder({ ...form, when: "", to: "", addr: "" }, { ...set, way: "찾아가기" }, "2026-12-17T09:00").errors).toEqual({ when: "날짜와 시각을 골라 주세요" });
  });
  it("문구의 빈칸이 모두 채워지고 발주서는 글자를 그대로 싣는다", () => {
    const r = readOrder({ ...form, memo: "<script>1</script>" }, set, "2026-12-17T09:00"); if (r.errors) throw 0;
    for (const s of ["new", "ready", "done"] as const) { const m = message(s, { shop: "꽃집", no: "1217-1", detail: r.detail, amount: r.amount, link: "https://a.b/o/1" }); expect(m.text).not.toContain("#{"); for (const k of TEMPLATES[s].match(/#\{[^}]+\}/g)!) expect(m.variables).toHaveProperty([k]); }
    const f = faxHtml({ shop: "꽃집", no: "1", phone: "01000000000", detail: r.detail, at: "" }); expect(f).toContain("결혼을 축하합니다"); expect(f).toContain("12월 20일 15:00"); expect(f).not.toContain("<script>");
  });
  it("배송 조회 답", () => { expect(readTrack({ status: false, msg: "없음" })).toBeNull(); expect(readTrack({ level: 6, completeYN: "Y", trackingDetails: [{ timeString: "1", where: "가", kind: "집화" }, { timeString: "2", where: "나", kind: "배달완료" }] })).toMatchObject({ done: true, steps: [{ where: "나" }, { where: "가" }] }); });
});
