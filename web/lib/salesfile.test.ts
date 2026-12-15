import { describe, expect, it } from "vitest";
import { decodeFile, guessColumns, guessDateOrder, importSalesExport, isRefund, parseCsv, readDate } from "./salesfile";
import { compareVersions, versionErrors } from "./validate";
import { referralUrl } from "./referral";

describe("CSV", () => {
  it("따옴표·쉼표·줄바꿈·빈 줄", () => expect(parseCsv('a,b\r\n"x, 1","두 ""줄""\n글"\r\n\r\n3,4')).toEqual({ headers: ["a", "b"], rows: [["x, 1", '두 "줄"\n글'], ["3", "4"]] }));
  it("탭과 세미콜론", () => { expect(parseCsv("a\tb\n1\t2").rows).toEqual([["1", "2"]]); expect(parseCsv("a;b\n1,5;2").rows).toEqual([["1,5", "2"]]); });
  it("엑셀 한글(CP949)과 BOM", () => {
    expect(decodeFile(new Uint8Array([0xbb, 0xf3, 0xc7, 0xb0]).buffer)).toBe("상품");
    expect(decodeFile(new TextEncoder().encode("﻿상품").buffer as ArrayBuffer)).toBe("상품");
  });
  it.each([
    [["Order ID", "Date", "Product", "Amount", "Status"], { order: 0, date: 1, item: 2, refund: 4 }],
    [["주문번호", "결제일시", "상품명", "환불여부"], { order: 0, date: 1, item: 2, refund: 3 }],
    [["Created at", "Template name", "Customer name", "Email"], { order: -1, date: 0, item: 1, refund: -1 }],
  ])("칸 짐작 %j", (h, want) => expect(guessColumns(h)).toEqual(want));
});
describe("날짜", () => {
  it.each([["2026-12-03", "2026-12-03"], ["2026. 12. 3.", "2026-12-03"], ["2026/12/3 14:20", "2026-12-03"], ["2026년 12월 3일", "2026-12-03"], ["Dec 3, 2026", "2026-12-03"], ["3 December 2026", "2026-12-03"], ["12/03/2026", "2026-12-03"], ["2026-11-30T16:00:00Z", "2026-12-01"], ["2026-02-30", null], ["어제", null], ["", null]])("%s", (a, b) => expect(readDate(a)).toBe(b));
  it("월·일 순서", () => {
    expect(readDate("03/12/2026", "dmy")).toBe("2026-12-03");
    expect(guessDateOrder(["03/12/2026", "15/12/2026"])).toEqual({ order: "dmy", unsure: false });
    expect(guessDateOrder(["12/15/2026"])).toEqual({ order: "mdy", unsure: false });
    expect(guessDateOrder(["03/12/2026"]).unsure).toBe(true);
    expect(guessDateOrder(["2026-12-03"]).unsure).toBe(false);
  });
});
describe("합치기", () => {
  it.each([["refunded", true], ["환불", true], ["Yes", true], ["-49.00", true], ["$49", true], ["paid", false], ["completed", false], ["미환불", false], ["not refunded", false], ["no", false], ["0", false], ["0.00", false], ["", false], ["false", false]])("환불 %s", (a, b) => expect(isRefund(a)).toBe(b));
  const col = { order: 0, date: 1, item: 2, refund: 3 };
  it("겹친 번호는 하나, 환불은 나중 줄에 있어도 안다", () => {
    const r = importSalesExport([["1", "2026-12-01", "A", ""], ["1", "2026-12-01", "A", "refunded"], ["2", "2026-12-02", "B", ""], ["3", "x", "A", ""]], col, { A: "id-a" }, "mdy");
    expect(r).toEqual({ rows: [{ o: "1", i: "id-a", d: "2026-12-01", r: true }], repeated: 1, refunded: 1, skipped: 1, badDates: 1 });
  });
  it("번호 칸이 없어도 같은 파일을 다시 올리면 같은 번호가 된다", () => {
    const rows = [["", "2026-12-01", "A", ""], ["", "2026-12-01", "A", ""]];
    const once = importSalesExport(rows, { ...col, order: -1 }, { A: "a" }, "mdy").rows.map((x) => x.o);
    expect(new Set(once).size).toBe(2);
    expect(importSalesExport([...rows, ["", "2026-12-02", "A", ""]], { ...col, order: -1 }, { A: "a" }, "mdy").rows.map((x) => x.o).slice(0, 2)).toEqual(once);
  });
});
describe("버전", () => {
  it("숫자로 비교한다", () => { expect(compareVersions("1.10", "1.9")).toBeGreaterThan(0); expect(compareVersions("1.0", "1")).toBe(0); });
  it("이전보다 큰 번호만", () => {
    const v = { number: "1.4", date: "2026-12-15", changes: "메뉴 고침", notice: "" };
    expect(versionErrors(v, "1.3")).toEqual({});
    expect(versionErrors(v, "1.4").number).toBe("이전 버전(1.4)보다 큰 번호를 적어 주세요");
    expect(Object.keys(versionErrors({ ...v, number: "v1", changes: "" }, null))).toEqual(["number", "changes"]);
  });
});
describe("추천 링크 주소", () => {
  it("Framer 주소만", () => {
    expect(referralUrl("framer.link/abc")).toBe("https://framer.link/abc");
    expect(referralUrl("https://www.framer.com/?via=me")).toBe("https://www.framer.com/?via=me");
    for (const bad of ["https://evil.com/framer.com", "https://evilframer.com", "https://framer.com.evil.com", "javascript:alert(1)", "https://framer.com:99/", ""]) expect(referralUrl(bad)).toBeNull();
  });
});
