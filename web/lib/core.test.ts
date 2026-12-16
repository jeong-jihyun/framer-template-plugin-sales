import { describe, expect, it } from "vitest";
import { NO_SHELF, aggregateSalesByItem, blockUnlicensedAssets, contrastRatio, judgeReleaseReady, measureTextContrast, recordAssetLicense, remindPendingInquiries } from "./core";
import { assetErrors, goalError, itemNameError, safeNext } from "./validate";
import { cleanBuyUrl, askErrors, shelfErrors } from "./validate";
import { shelfState, soonExpiring } from "./core";
import { replyMail } from "./reply";
import { inquiries, items, sales, SAMPLE_TODAY } from "./sample";

const folio = items[0], shop = items[1];

describe("권리", () => {
  it("근거 없는 자산 1개를 찾는다", () => expect(blockUnlicensedAssets(folio.assets, SAMPLE_TODAY).map((a) => a.name)).toEqual(["카페 사진"]));
  it("공백만 적은 근거는 근거가 아니다", () => expect(blockUnlicensedAssets([{ ...shop.assets[0], evidence: "  " }], SAMPLE_TODAY)).toHaveLength(1));
  it("재배포가 안 되면 막는다", () => expect(blockUnlicensedAssets([{ ...shop.assets[0], redistribute: false }], SAMPLE_TODAY)).toHaveLength(1));
});
describe("권리 자세히", () => {
  const a = shop.assets[0];
  it("글이 없어도 사본이 있으면 근거로 본다", () => expect(recordAssetLicense({ ...a, evidence: "", fileName: "ofl.pdf" }, SAMPLE_TODAY)).toEqual([]));
  it("기한은 당일까지 유효하고 다음 날 막힌다", () => {
    expect(recordAssetLicense({ ...a, expiresAt: "2026-12-15" }, SAMPLE_TODAY)).toEqual([]);
    expect(recordAssetLicense({ ...a, expiresAt: "2026-12-14" }, SAMPLE_TODAY)).toEqual(["기한이 지난 라이선스 갱신"]);
  });
  it("장수까지 세면 자산 17개, 미확인 1개", () => {
    const j = judgeReleaseReady(folio, SAMPLE_TODAY);
    expect([j.assetCount, j.unlicensed]).toEqual([17, 1]);
  });
  it("자산 입력 규칙", () => {
    const ok = { name: "본문 글꼴", qty: "1", license: "OFL", evidence: "https://example.com", expiresAt: "" };
    expect(assetErrors(ok)).toEqual({});
    expect(Object.keys(assetErrors({ ...ok, name: " ", qty: "0", expiresAt: "2026-02-30" }))).toEqual(["name", "qty", "expiresAt"]);
  });
});
describe("대비", () => {
  it("흑백은 21", () => expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21));
  it("4.48은 4.5로 올려 통과시키지 않는다", () => {
    const [c] = measureTextContrast([{ name: "x", fg: "#777777", bg: "#FFFFFF" }]);
    expect(c.pass).toBe(false);
    expect(c.ratio).toBe(4.4);
  });
  it("큰 글자는 3.0 기준", () => expect(measureTextContrast([{ name: "x", fg: "#777777", bg: "#FFFFFF", large: true }])[0].pass).toBe(true));
});
describe("출시 판정", () => {
  it("예시 8개 중 5개가 준비 완료", () => expect(items.filter((i) => judgeReleaseReady(i, SAMPLE_TODAY).ready)).toHaveLength(5));
  it("권리 근거가 없으면 준비 완료가 아니다", () => {
    const j = judgeReleaseReady(folio, SAMPLE_TODAY);
    expect(j.ready).toBe(false);
    expect(j.lights).toEqual({ rights: "bad", check: "ok", version: "ok" });
  });
  it("확인하지 않은 화면·데모·자산 없음·대비 안 잼은 모두 막는다", () => {
    expect(judgeReleaseReady({ ...shop, screens: { ...shop.screens, mobile: "unchecked" } }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, demo: "unchecked" }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, demo: "failed" }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, assets: [] }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, contrast: [] }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, brokenLinks: 1 }, SAMPLE_TODAY).ready).toBe(false);
    expect(judgeReleaseReady({ ...shop, brokenLinks: null }, SAMPLE_TODAY).ready).toBe(false);
  });
});
describe("판매", () => {
  it("15줄에서 겹친 주문을 빼면 13건", () => {
    expect(sales).toHaveLength(15);
    expect(aggregateSalesByItem(sales, "2026-12")).toEqual({ total: 13, byItem: { "small-shop-landing": 9, "afternoon-portfolio": 4 } });
  });
  it("환불 줄이 나중에 와도 그 주문을 뺀다", () => expect(aggregateSalesByItem([sales[0], { ...sales[0], refunded: true }]).total).toBe(0));
  it("다른 달은 세지 않는다", () => expect(aggregateSalesByItem(sales, "2026-11").total).toBe(0));
});
describe("문의", () => {
  it("대기 3건을 오래된 순으로", () => expect(remindPendingInquiries(inquiries, SAMPLE_TODAY).map((q) => q.days)).toEqual([5, 4, 4]));
  it("당일 문의는 아직 알리지 않는다", () => expect(remindPendingInquiries([{ ...inquiries[0], receivedAt: SAMPLE_TODAY }], SAMPLE_TODAY)[0].due).toBe(false));
});

describe("입력 규칙", () => {
  it("상품 이름 1~40자", () => {
    expect(itemNameError("  ")).toBeTruthy();
    expect(itemNameError("가".repeat(40))).toBeNull();
    expect(itemNameError("가".repeat(41))).toBeTruthy();
  });
  it("목표 건수", () => {
    for (const bad of ["", "0", "-1", "1.5", "십", "100001"]) expect(goalError(bad)).toBeTruthy();
    expect(goalError("30")).toBeNull();
  });
  it("로그인 뒤 다른 사이트로 보내지 않는다", () => {
    for (const bad of ["https://x.com", "//x.com", "/\\x.com", "", null]) expect(safeNext(bad)).toBe("/admin");
    expect(safeNext("/admin/items")).toBe("/admin/items");
  });
});

describe("상점", () => {
  const item = items[1];
  const shelf = { ...NO_SHELF, published: true, summary: "", detail: "", buyUrl: "", coverPath: null };
  it("구매 주소는 정해 둔 곳만", () => {
    expect(cleanBuyUrl("gumroad.com/l/a")).toBe("https://gumroad.com/l/a");
    expect(cleanBuyUrl("http://shop.lemonsqueezy.com/b")).toBe("https://shop.lemonsqueezy.com/b");
    expect(cleanBuyUrl(" ")).toBe("");
    for (const bad of ["https://evil.com", "https://gumroad.com.evil.com", "https://x@gumroad.com", "javascript:alert(1)", "https://notgumroad.com"]) expect(cleanBuyUrl(bad)).toBeNull();
    expect(shelfErrors({ summary: "가".repeat(81), detail: "", has: "", note: "", buyUrl: "" }).summary).toBeTruthy();
  });
  it("권리가 빠지거나 기한이 지나면 내려간다", () => {
    expect(shelfState(item, "2026-12-16")).toBe("off");
    expect(shelfState({ ...item, shelf }, "2026-12-16")).toBe("on");
    expect(shelfState({ ...item, shelf, assets: [] }, "2026-12-16")).toBe("hidden");
    expect(shelfState({ ...item, shelf, assets: [{ ...item.assets[0], expiresAt: "2026-12-15" }] }, "2026-12-16")).toBe("hidden");
  });
  it("30일 안에 끝나는 라이선스만 알린다", () => {
    const at = (d: string) => ({ ...item, assets: [{ ...item.assets[0], expiresAt: d }] });
    expect(soonExpiring([at("2027-01-15"), at("2026-12-16"), at("2027-01-16"), at("2026-12-15")], "2026-12-16").map((x) => x.days)).toEqual([0, 30]);
  });
  it("문의는 메일·내용·동의가 모두 있어야 한다", () => {
    expect(Object.keys(askErrors({ email: "a", body: " ", agree: false }))).toEqual(["email", "body", "agree"]);
    expect(askErrors({ email: "a@b.co", body: "가", agree: true })).toEqual({});
  });
  it("메일 주소에 섞인 글자로 받는 사람을 늘리지 못한다", () => {
    expect(replyMail({ email: "a@b.co?bcc=x@y.z", refund: false, summary: "&" }, "카페")).toMatch(/^mailto:a@b\.co%3Fbcc%3Dx%40y\.z\?subject=/);
  });
});
