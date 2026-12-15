import { describe, expect, it } from "vitest";
import { scanDemoForPersonalData as find } from "./personal";
import { cleanDemoUrl, isFramerUrl, scanDemo, type Fetcher, type Scan } from "./scan";

import { checkSteps, judgeDemo, judgeReleaseReady } from "./core";
import { items } from "./sample";
import { cleanHex, contrastErrors } from "./validate";

describe("개인정보 찾기", () => {
  it.each(["010-1234-5678", "01012345678", "010 1234 5678", "010.1234.5678", "02-345-6789", "031)123-4567", "070-1234-5678", "0507-1234-5678", "+82 10-1234-5678", "1588-1234", "(415) 682-1234", "+1 415 682 1234", "010–1234–5678", "０１０-１２３４-５６７８"])("전화번호 %s", (s) =>
    expect(find(`문의 ${s} 로`).map((f) => f.kind)).toEqual(["전화번호"]));
  it.each(["hong@naver.com", "Kim.Studio+a@my-shop.co.kr"])("이메일 %s", (s) => expect(find(`메일: ${s}.`).map((f) => f.kind)).toEqual(["이메일"]));
  it("주민등록번호는 전화번호로 겹쳐 세지 않는다", () => expect(find("900101-1234567")).toEqual([{ kind: "주민등록번호", masked: "90****-*******" }]));
  it.each(["010-0000-0000", "hello@example.com", "a@shop.example", "(415) 555-0123", "2019 - 2026", "₩1,200,000", "1800 2000", "v1.2.3", "2026-12-15", "icon@2x.png", "1500-2000", "123456789012", "4.5 12.5 120"])("개인정보가 아님: %s", (s) => expect(find(s)).toEqual([]));
  it("찾은 값은 가려서 돌려준다", () => {
    expect(find("010-1234-5678")[0].masked).toBe("010-****-**78");
    expect(find("hong@naver.com")[0].masked).toBe("h***@naver.com");
  });
});

describe("데모 주소", () => {
  it("Framer 주소만", () => {
    expect(cleanDemoUrl("my-shop.framer.website")).toBe("https://my-shop.framer.website/");
    expect(cleanDemoUrl("http://a.24466.framer.app/#x")).toBe("https://a.24466.framer.app/");
    for (const bad of ["https://example.com", "https://framer.app", "https://evilframer.app", "https://a.framer.app.evil.com", "https://a.framer.app:8443", "https://u:p@a.framer.app", "https://127.0.0.1", "file:///etc/passwd", ""]) expect(cleanDemoUrl(bad)).toBeNull();
    expect(isFramerUrl("http://a.framer.app")).toBe(false);
  });
});

const site = (map: Record<string, string | [number, string?]>): { f: Fetcher; asked: string[] } => {
  const asked: string[] = [];
  return { asked, f: async (u) => {
    asked.push(u);
    const v = map[u.replace("https://d.framer.website", "")];
    if (v === undefined) return new Response("no", { status: 404 });
    if (typeof v === "string") return new Response(v, { headers: { "content-type": "text/html; charset=utf-8" } });
    return new Response(null, { status: v[0], headers: v[1] ? { location: v[1] } : {} });
  } };
};
const D = "https://d.framer.website/";
describe("데모 검사", () => {
  it("깨진 링크·빈 버튼·개인정보를 찾고 밖으로는 나가지 않는다", async () => {
    const { f, asked } = site({
      "/": `<a href="./about">소개</a><a href="./about/">또 소개</a><a href="./gone">없는 곳</a><a href="#">구매</a><a>빈 것</a><a href="#top">위로</a><a href="https://example.com/x">밖</a><a href="mailto:real@naver.com">메일</a><script>var t="010-9999-8888"</script>`,
      "/about": `<p>연락처</p><p>010-<b>1234</b>-5678</p><input placeholder="hello@example.com">`,
    });
    const r = await scanDemo(D, f);
    if (!r.ok) throw new Error(r.message);
    expect(r.scan.pages).toEqual(["/", "/about"]);
    expect(r.scan.broken).toEqual([{ page: "/", to: "/gone", status: 404 }]);
    expect(r.scan.empty.map((e) => e.text)).toEqual(["구매"]);
    expect(r.scan.plain.map((e) => e.text)).toEqual(["빈 것"]);
    expect(r.scan.personal.map((p) => `${p.page} ${p.kind}`)).toEqual(["/ 이메일", "/about 전화번호"]);
    expect(r.scan.external).toBe(1);
    expect(asked.every((u) => u.startsWith(D))).toBe(true);
    expect(JSON.stringify(r.scan)).not.toMatch(/1234|real@/);
  });
  it("다른 도메인으로 넘기면 따라가지 않는다", async () => {
    const { f, asked } = site({ "/": [302, "http://169.254.169.254/latest"] });
    expect((await scanDemo(D, f)).ok).toBe(false);
    expect(asked).toHaveLength(1);
  });
  it("안내용 /404 링크는 깨진 링크가 아니다", async () => {
    const r = await scanDemo(D, site({ "/": `<a href="./404">404 화면 보기</a>` }).f);
    expect(r.ok && r.scan.broken).toEqual([]);
  });
  it("서버 오류는 깨진 링크로 단정하지 않는다", async () => {
    const { f } = site({ "/": `<a href="/busy">x</a>`, "/busy": [503] });
    const r = await scanDemo(D, f);
    expect(r.ok && [r.scan.broken.length, r.scan.unknown]).toEqual([0, ["/busy"]]);
  });
  it("30쪽까지만 읽는다", async () => {
    const { f, asked } = site(Object.fromEntries([["/", Array.from({ length: 50 }, (_, i) => `<a href="/p${i}">p</a>`).join("")], ...Array.from({ length: 50 }, (_, i) => [`/p${i}`, "ok"])]));
    const r = await scanDemo(D, f);
    expect(r.ok && [r.scan.pages.length, r.scan.more]).toEqual([30, true]);
    expect(asked).toHaveLength(30);
  });
});

describe("데모 판정", () => {
  const base: Scan = { at: "", pages: ["/"], more: false, external: 0, embeddable: true, broken: [], unknown: [], empty: [], plain: [], personal: [] };
  const all = { name: true, photo: true, brand: true };
  it("개인정보가 있으면 직접 확인을 다 해도 막힌다", () => expect(judgeDemo({ ...base, personal: [{ kind: "전화번호", masked: "", page: "/" }] }, all).demo).toBe("failed"));
  it("깨끗하고 세 가지를 확인해야 통과", () => {
    expect(judgeDemo(base, all)).toEqual({ brokenLinks: 0, demo: "passed" });
    expect(judgeDemo(base, { name: true, photo: true }).demo).toBe("unchecked");
    expect(judgeDemo(null, all)).toEqual({ brokenLinks: null, demo: "unchecked" });
  });
  it("연결 없는 글자는 사람이 확인해야 통과", () => {
    const plain = [{ page: "/", text: "Client" }];
    expect(judgeDemo({ ...base, plain }, all).brokenLinks).toBeNull();
    expect(judgeDemo({ ...base, plain }, { ...all, plain: true }).brokenLinks).toBe(0);
  });
  it("못 읽은 페이지가 있으면 통과시키지 않는다", () => expect(judgeDemo({ ...base, unknown: ["/x"] }, all)).toEqual({ brokenLinks: null, demo: "unchecked" }));
});
describe("색 입력", () => {
  it("세 글자와 # 없는 값도 받는다", () => { expect(cleanHex("fff")).toBe("#FFFFFF"); expect(cleanHex(" #4a2a3f ")).toBe("#4A2A3F"); });
  it("이상한 색은 막는다", () => expect(Object.keys(contrastErrors({ name: "버튼", fg: "red", bg: "#12345" }))).toEqual(["fg", "bg"]));
});

describe("데모 없는 플러그인", () => {
  const p = { ...items[6], demo: "unchecked" as const, brokenLinks: null, screens: { desktop: "unchecked", tablet: "unchecked", mobile: "unchecked" } as const };
  it("데모 점검을 건너뛴다", () => { expect(judgeReleaseReady(p, "2026-12-15").ready).toBe(true); expect(checkSteps(p).demo).toBeNull(); });
  it("주소를 적었으면 개인정보까지 검사한다", () => expect(judgeReleaseReady({ ...p, demoUrl: "https://a.framer.app/", demo: "failed" }, "2026-12-15").reasons.some((r) => r.text.includes("개인정보"))).toBe(true));
  it("템플릿은 건너뛸 수 없다", () => expect(judgeReleaseReady({ ...p, kind: "템플릿" }, "2026-12-15").ready).toBe(false));
});
