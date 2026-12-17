import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { kst, mount, tick, contrast, emptied } from "./h"
import * as BA from "../free/BeforeAfter"
import * as PZ from "../free/PhotoZoom"
import * as CT from "../free/CompareTable"
import * as VP from "../free/VariantPick"
import * as SG from "../free/SizeGuide"
import * as PT from "../free/PriceTag"
import * as BS from "../free/BundleSum"
const BeforeAfter = BA.default, PhotoZoom = PZ.default, CompareTable = CT.default, VariantPick = VP.default, SizeGuide = SG.default, PriceTag = PT.default, BundleSum = BS.default
// 처음 값이 비어 있어(지어낸 치수 금지) 모양 시험에는 예시 치수를 넣은 판을 쓴다.
const SG_EX = [{ name: "S", v1: "48", v2: "42", v3: "66", v4: "60", v5: "" }, { name: "M", v1: "51", v2: "44", v3: "69", v4: "61", v5: "" }, { name: "L", v1: "54", v2: "46", v3: "72", v4: "62", v5: "" }]
const SizeGuideEx: any = (p: any) => <SizeGuide {...p} />
SizeGuideEx.defaultProps = { ...(SizeGuide as any).defaultProps, sizes: SG_EX }

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] }); document.body.innerHTML = ""; document.body.style.overflow = ""; localStorage.clear() })
afterEach(() => { vi.useRealTimers(); delete (HTMLElement.prototype as any).clientWidth })
const at = (s: string) => vi.setSystemTime(kst(s))
const key = (el: Element, k: string, extra: any = {}) => act(async () => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...extra })) })
const ptr = (el: Element, type: string, x: number, y = 0) => act(async () => { el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })) })
const click = (el: Element) => act(async () => { (el as HTMLElement).click() })
const setWidth = (w: number) => Object.defineProperty(HTMLElement.prototype, "clientWidth", { get() { return w }, configurable: true })
const all = [BeforeAfter, PhotoZoom, CompareTable, VariantPick, SizeGuide, PriceTag, BundleSum]

describe("공통", () => {
  it("default export 하나만", () => { for (const M of [BA, PZ, CT, VP, SG, PT, BS]) expect(Object.keys(M)).toEqual(["default"]) })
  it("편집 화면에서는 타이머 없음", async () => { at("2026-12-15T10:00"); for (const C of all) { vi.clearAllTimers(); await mount(C, { endDate: "2026-12-31" }, "canvas"); expect(vi.getTimerCount()).toBe(0) } })
  it("설정 칸을 모두 비워도 깨지지 않음(미리보기·편집 화면)", async () => { at("2026-12-15T10:00"); for (const C of all) for (const t of ["preview", "canvas"]) { const m = await mount(C, emptied(C), t); if (C === SizeGuide && t === "preview") expect(m.el.innerHTML).toBe(""); else expect(m.el.innerHTML.length).toBeGreaterThan(10) } })
})

describe("13 전후 비교", () => {
  const slider = (m: any) => m.el.querySelector('[role="slider"]') as HTMLElement
  it("시작 위치·슬라이더 속성", async () => {
    const m = await mount(BeforeAfter); const s = slider(m)
    expect(s.getAttribute("aria-valuenow")).toBe("50"); expect(s.tabIndex).toBe(0); expect(s.getAttribute("aria-label")).toBe("전후 비교 선 옮기기")
    expect(s.style.width).toBe("44px"); expect(s.style.height).toBe("44px"); expect(s.getAttribute("aria-valuetext")).toBe("전 50% · 후 50%")
    expect(slider(await mount(BeforeAfter, { start: 30 })).getAttribute("aria-valuenow")).toBe("30")
    expect(slider(await mount(BeforeAfter, { start: 250 })).getAttribute("aria-valuenow")).toBe("100")
  })
  it("꼭 통과: 화살표 키로도 움직인다", async () => {
    const m = await mount(BeforeAfter); const s = slider(m); const layer = m.el.querySelector('[data-part="before"]') as HTMLElement
    await key(s, "ArrowRight"); expect(s.getAttribute("aria-valuenow")).toBe("55"); expect(layer.style.clipPath).toBe("inset(0 45% 0 0)")
    await key(s, "ArrowLeft"); await key(s, "ArrowLeft"); expect(s.getAttribute("aria-valuenow")).toBe("45")
    await key(s, "ArrowUp"); expect(s.getAttribute("aria-valuenow")).toBe("50"); await key(s, "ArrowDown"); expect(s.getAttribute("aria-valuenow")).toBe("45")
    await key(s, "PageUp"); expect(s.getAttribute("aria-valuenow")).toBe("55")
    await key(s, "End"); expect(s.getAttribute("aria-valuenow")).toBe("100"); await key(s, "ArrowRight"); expect(s.getAttribute("aria-valuenow")).toBe("100")
    await key(s, "Home"); expect(s.getAttribute("aria-valuenow")).toBe("0"); expect(layer.style.clipPath).toBe("inset(0 100% 0 0)")
  })
  it("끌어서 옮김, 편집 화면에서는 끌리지 않음", async () => {
    for (const t of ["preview", "canvas"]) {
      const m = await mount(BeforeAfter, {}, t); const s = slider(m); const box = s.parentElement as HTMLElement
      box.getBoundingClientRect = () => ({ left: 100, width: 200, top: 0, height: 150, right: 300, bottom: 150, x: 100, y: 0, toJSON() {} }) as any
      await ptr(box, "pointerdown", 150); await ptr(box, "pointermove", 250)
      expect(s.getAttribute("aria-valuenow")).toBe(t === "preview" ? "75" : "50")
      await ptr(box, "pointerup", 250); await ptr(box, "pointermove", 120); expect(s.getAttribute("aria-valuenow")).toBe(t === "preview" ? "75" : "50")
    }
  })
  it("사진이 없으면 회색 판과 안내, 있으면 사진", async () => {
    expect((await mount(BeforeAfter)).text()).toContain("전 사진을 넣어 주세요")
    const m = await mount(BeforeAfter, { before: "https://example.com/a.jpg", after: "https://example.com/b.jpg", caption: "거실 벽지" })
    const imgs = m.el.querySelectorAll("img"); expect(imgs.length).toBe(2); expect(imgs[1].getAttribute("alt")).toBe("거실 벽지 전 사진"); expect(m.text()).toContain("거실 벽지")
  })
  it("기본 색 대비", () => { const d = BeforeAfter.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.labelTextColor, d.labelColor)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.handleIconColor, d.handleColor)).toBeGreaterThanOrEqual(4.5); expect(contrast("#24281C", "#E3E6DA")).toBeGreaterThanOrEqual(4.5) })
})

describe("14 사진 크게 보기", () => {
  const imgs = { photos: [{ image: "https://example.com/1.jpg", caption: "하나" }, { image: "https://example.com/2.jpg", caption: "둘" }, { image: "", caption: "셋" }] }
  const dlg = () => document.querySelector('[role="dialog"]') as HTMLElement | null
  it("누르면 크게 열리고 닫기 단추로 선택이 감", async () => {
    const m = await mount(PhotoZoom, imgs); const thumbs = m.el.querySelectorAll("button")
    expect(thumbs.length).toBe(3); expect(thumbs[0].getAttribute("aria-label")).toBe("하나 크게 보기"); expect(thumbs[0].getAttribute("aria-haspopup")).toBe("dialog")
    await click(thumbs[1]); const d = dlg()!
    expect(d.getAttribute("aria-modal")).toBe("true"); expect(d.textContent).toContain("2 / 3"); expect(d.querySelector("img")!.getAttribute("src")).toBe("https://example.com/2.jpg")
    expect(thumbs[1].getAttribute("aria-expanded")).toBe("true"); expect(document.activeElement!.getAttribute("aria-label")).toBe("닫기"); expect(document.body.style.overflow).toBe("hidden")
    expect(d.style.padding).toContain("env(safe-area-inset-bottom)")
    for (const b of Array.from(d.querySelectorAll("button"))) { expect((b as HTMLElement).style.width).toBe("44px"); expect((b as HTMLElement).style.height).toBe("44px") }
  })
  it("꼭 통과: 폰에서 밀어서 넘어감", async () => {
    const m = await mount(PhotoZoom, imgs); await click(m.el.querySelectorAll("button")[0]); const stage = dlg()!.querySelector('[data-part="stage"]')!
    await ptr(stage, "pointerdown", 300, 100); await ptr(stage, "pointerup", 120, 110); expect(dlg()!.textContent).toContain("2 / 3")
    await ptr(stage, "pointerdown", 300, 100); await ptr(stage, "pointerup", 100, 100); expect(dlg()!.textContent).toContain("3 / 3"); expect(dlg()!.textContent).toContain("사진을 넣어 주세요")
    await ptr(stage, "pointerdown", 300, 100); await ptr(stage, "pointerup", 100, 100); expect(dlg()!.textContent).toContain("1 / 3")
    await ptr(stage, "pointerdown", 100, 100); await ptr(stage, "pointerup", 300, 100); expect(dlg()!.textContent).toContain("3 / 3")
    await ptr(stage, "pointerdown", 100, 100); await ptr(stage, "pointerup", 120, 100); expect(dlg()!.textContent).toContain("3 / 3") // 조금 움직인 것은 넘기지 않음
    await ptr(stage, "pointerdown", 100, 100); await ptr(stage, "pointerup", 160, 400); expect(dlg()!.textContent).toContain("3 / 3") // 세로로 민 것은 넘기지 않음
  })
  it("꼭 통과: Esc로 닫히고 연 사진 단추로 선택이 돌아감", async () => {
    const m = await mount(PhotoZoom, imgs); const thumbs = m.el.querySelectorAll("button"); await click(thumbs[2]); expect(dlg()).not.toBeNull()
    await key(document.activeElement!, "Escape"); expect(dlg()).toBeNull(); expect(document.activeElement).toBe(thumbs[2]); expect(document.body.style.overflow).toBe(""); expect(thumbs[2].getAttribute("aria-expanded")).toBe("false")
  })
  it("화살표 키·닫기 단추·창 안에서만 도는 Tab", async () => {
    const m = await mount(PhotoZoom, imgs); const thumbs = m.el.querySelectorAll("button"); await click(thumbs[0])
    await key(document.body, "ArrowRight"); expect(dlg()!.textContent).toContain("2 / 3"); await key(document.body, "ArrowLeft"); await key(document.body, "ArrowLeft"); expect(dlg()!.textContent).toContain("3 / 3")
    const bs = Array.from(dlg()!.querySelectorAll("button")) as HTMLElement[]; bs[bs.length - 1].focus(); await key(bs[bs.length - 1], "Tab"); expect(document.activeElement).toBe(bs[0])
    await key(bs[0], "Tab", { shiftKey: true }); expect(document.activeElement).toBe(bs[bs.length - 1])
    await click(bs.find((b) => b.getAttribute("aria-label") === "다음 사진")!); expect(dlg()!.textContent).toContain("1 / 3")
    await click(bs[0]); expect(dlg()).toBeNull(); expect(document.activeElement).toBe(thumbs[0])
  })
  it("사진 한 장이면 넘기기 단추가 없음", async () => { const m = await mount(PhotoZoom, { photos: [{ image: "", caption: "" }] }); await click(m.el.querySelector("button")!); expect(dlg()!.querySelectorAll("button").length).toBe(1) })
  it("편집 화면에서는 창이 뜨지 않음", async () => { const m = await mount(PhotoZoom, imgs, "canvas"); await click(m.el.querySelector("button")!); expect(dlg()).toBeNull() })
  it("비우면 안내", async () => { expect((await mount(PhotoZoom, emptied(PhotoZoom))).text()).toContain("사진을 넣어") })
  it("기본 색 대비", () => { const d = PhotoZoom.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.overlayTextColor, d.overlayColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("15 상품 견주기 표", () => {
  it("꼭 통과: 폰(좁은 폭)에서는 표 대신 하나씩 골라 봄", async () => {
    setWidth(320); const m = await mount(CompareTable)
    expect(m.el.querySelector("table")).toBeNull(); expect(m.el.firstElementChild!.getAttribute("data-mode")).toBe("pick")
    const tabs = m.el.querySelectorAll('[role="tab"]'); expect(tabs.length).toBe(3); expect(tabs[0].getAttribute("aria-selected")).toBe("true")
    const panel = m.el.querySelector('[role="tabpanel"]')!; expect(panel.textContent).toContain("작음"); expect(panel.textContent).not.toContain("보통")
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0].id)
    for (const t of Array.from(tabs)) { expect((t as HTMLElement).style.minHeight).toBe("44px"); expect(t.tagName).toBe("BUTTON") }
    const box = m.el.firstElementChild as HTMLElement; expect(box.style.maxWidth).toBe("100%"); expect(box.style.overflow).toBe("hidden")
    expect((m.el.querySelector('[role="tablist"]') as HTMLElement).style.flexWrap).toBe("wrap")
  })
  it("화살표 키로 상품을 옮김", async () => {
    const m = await mount(CompareTable); const tabs = () => m.el.querySelectorAll('[role="tab"]')
    ;(tabs()[0] as HTMLElement).focus(); await key(tabs()[0], "ArrowRight"); expect(tabs()[1].getAttribute("aria-selected")).toBe("true"); expect(document.activeElement).toBe(tabs()[1]); expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("1.5kg")
    await key(tabs()[1], "ArrowLeft"); await key(tabs()[0], "ArrowLeft"); expect(tabs()[2].getAttribute("aria-selected")).toBe("true"); expect((tabs()[2] as HTMLElement).tabIndex).toBe(0); expect((tabs()[0] as HTMLElement).tabIndex).toBe(-1)
    await click(tabs()[0]); expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("작음")
  })
  it("넓은 화면에서는 나란히 표, 폭이 바뀌면 따라 바뀜", async () => {
    setWidth(800); const m = await mount(CompareTable); const table = m.el.querySelector("table")!
    expect(table.style.tableLayout).toBe("fixed"); expect(table.style.width).toBe("100%"); expect(m.el.querySelectorAll("thead th").length).toBe(4); expect(m.el.querySelectorAll('tbody th[scope="row"]').length).toBe(3)
    setWidth(390); await act(async () => { window.dispatchEvent(new Event("resize")) }); expect(m.el.querySelector("table")).toBeNull()
  })
  it("상품 2개·빈 칸 표시", async () => {
    const m = await mount(CompareTable, { name3: "", rows: [{ label: "값", v1: "1", v2: "" }] }); expect(m.el.querySelectorAll('[role="tab"]').length).toBe(2)
    await click(m.el.querySelectorAll('[role="tab"]')[1]); expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("—")
  })
  it("비우면 안내", async () => { expect((await mount(CompareTable, emptied(CompareTable))).text()).toContain("상품 이름과 항목을 넣어") })
  it("기본 색 대비", () => { const d = CompareTable.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.headTextColor, d.headColor)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.pickTextColor, d.pickColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("16 색·종류 고르기", () => {
  it("꼭 통과: 색 이름이 글자로 나오고, 고르면 사진과 값이 바뀜", async () => {
    const variants = [{ name: "올리브", swatch: "#6B7A3A", image: "https://example.com/o.jpg", price: 0 }, { name: "먹색", swatch: "#2B2B2B", image: "https://example.com/k.jpg", price: 27000 }]
    const m = await mount(VariantPick, { variants }); const bs = m.el.querySelectorAll("button")
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("색상: 올리브"); expect(m.el.querySelector('[data-part="price"]')!.textContent).toBe("25,000원")
    expect(bs[0].textContent).toBe("올리브"); expect(bs[1].textContent).toBe("먹색"); expect(bs[0].getAttribute("aria-pressed")).toBe("true")
    expect(m.el.querySelector("img")!.getAttribute("src")).toBe("https://example.com/o.jpg"); expect(m.el.querySelector("img")!.getAttribute("alt")).toBe("상품 이름 올리브")
    await click(bs[1])
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("색상: 먹색"); expect(m.el.querySelector('[data-part="price"]')!.textContent).toBe("27,000원")
    expect(m.el.querySelector("img")!.getAttribute("src")).toBe("https://example.com/k.jpg"); expect(bs[1].getAttribute("aria-pressed")).toBe("true"); expect(bs[0].getAttribute("aria-pressed")).toBe("false")
  })
  it("사진이 없으면 회색 판, 단추 44px, 값 0이면 값 안 보임", async () => {
    const m = await mount(VariantPick); expect(m.text()).toContain("올리브 · 사진을 넣어 주세요")
    for (const b of Array.from(m.el.querySelectorAll("button"))) { expect((b as HTMLElement).style.minHeight).toBe("44px"); expect((b as HTMLElement).style.minWidth).toBe("44px") }
    expect((await mount(VariantPick, { basePrice: 0, variants: [{ name: "하나", price: 0 }] })).el.querySelector('[data-part="price"]')).toBeNull()
  })
  it("비우면 안내", async () => { expect((await mount(VariantPick, emptied(VariantPick))).text()).toContain("색이나 종류를 넣어") })
  it("기본 색 대비", () => { const d = VariantPick.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.priceColor, d.color)).toBeGreaterThanOrEqual(4.5) })
})

describe("17 크기표", () => {
  const cells = (m: any) => Array.from(m.el.querySelectorAll('[data-part="value"]')).map((e: any) => e.textContent)
  it("꼭 통과: cm 단위가 모든 칸에 분명함(폰 카드)", async () => {
    setWidth(320); const m = await mount(SizeGuideEx); expect(m.el.firstElementChild!.getAttribute("data-mode")).toBe("cards")
    const c = cells(m); expect(c.length).toBe(12); for (const t of c) expect(t).toMatch(/^\d+(\.\d+)?cm$/)
    expect(m.text()).toContain("모든 치수의 단위는 cm예요.")
  })
  it("꼭 통과: cm 단위가 모든 칸에 분명함(넓은 표)", async () => {
    setWidth(900); const m = await mount(SizeGuideEx); expect(m.el.querySelector("table")).not.toBeNull(); expect((m.el.querySelector("table") as HTMLElement).style.tableLayout).toBe("fixed")
    const c = cells(m); expect(c.length).toBe(12); for (const t of c) expect(t).toMatch(/cm$/)
    for (const th of Array.from(m.el.querySelectorAll("thead th")).slice(1)) expect(th.textContent).toContain("(cm)")
    expect(m.el.querySelector("caption")!.textContent).toContain("cm")
  })
  it("단위 겹치지 않음·범위·빈 칸", async () => {
    const m = await mount(SizeGuideEx, { sizes: [{ name: "M", v1: "48cm", v2: "48~50", v3: "48.5", v4: "" }] }); expect(cells(m)).toEqual(["48cm", "48~50cm", "48.5cm", "—"])
    expect((await mount(SizeGuideEx, { unit: "" })).el.querySelector('[data-part="value"]')!.textContent).toBe("48cm")
  })
  it("재는 법 그림·글", async () => { const m = await mount(SizeGuideEx, { howImage: "https://example.com/how.png" }); expect(m.el.querySelector("img")!.getAttribute("alt")).toBe("재는 법 그림"); expect(m.text()).toContain("평평하게") })
  it("비우면 안내(편집 화면), 손님 화면은 숨김", async () => { expect((await mount(SizeGuide, emptied(SizeGuide), "canvas")).text()).toContain("잴 곳과 크기별 치수를 넣어"); expect((await mount(SizeGuide, emptied(SizeGuide))).el.innerHTML).toBe("") })
  it("처음 값: 지어낸 치수가 손님에게 안 보이고 편집 화면에서만 예시", async () => { setWidth(900); expect((await mount(SizeGuide)).el.innerHTML).toBe(""); const c = await mount(SizeGuide, {}, "canvas"); expect(c.text()).toContain("48cm"); expect(c.text()).toContain("예시 치수예요") })
  it("기본 색 대비", () => { const d = SizeGuide.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.headTextColor, d.headColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("18 할인 값 표시", () => {
  const price = (m: any) => m.el.querySelector('[data-part="price"]')!.textContent
  it("할인율 자동 계산", async () => {
    at("2026-12-15T10:00"); const m = await mount(PriceTag)
    expect(m.el.querySelector('[data-part="percent"]')!.textContent).toBe("20% 할인"); expect(m.el.querySelector("del")!.textContent).toBe("원래 값 30,000원"); expect(price(m)).toBe("할인 값 24,000원")
    expect((await mount(PriceTag, { original: 10000, sale: 6667 })).el.querySelector('[data-part="percent"]')!.textContent).toBe("33% 할인") // 33.33 → 33 (내림)
  })
  it("꼭 통과: 기간이 끝나면 원래 값만 보임", async () => {
    at("2026-12-20T23:59"); const m = await mount(PriceTag, { endDate: "2026-12-20" }); expect(price(m)).toBe("할인 값 24,000원"); expect(m.text()).toContain("12월 20일까지 할인")
    await tick(61000); expect(m.el.querySelector("del")).toBeNull(); expect(m.el.querySelector('[data-part="percent"]')).toBeNull(); expect(price(m)).toBe("30,000원"); expect(m.text()).not.toContain("할인")
    at("2026-12-21T10:00"); expect(price(await mount(PriceTag, { endDate: "2026-12-20" }))).toBe("30,000원")
    at("2026-12-15T10:00"); expect(price(await mount(PriceTag, { startDate: "2026-12-16" }))).toBe("30,000원")
    expect(price(await mount(PriceTag, { startDate: "2026-12-15", endDate: "2026-12-15" }))).toBe("할인 값 24,000원")
  })
  it("한국 날짜로 판단(손님 기기는 뉴욕)", async () => { at("2026-12-21T08:00"); expect(new Date().getDate()).toBe(20); expect(price(await mount(PriceTag, { endDate: "2026-12-20" }))).toBe("30,000원") })
  it("할인 값이 원래 값 이상이면 원래 값만, 편집 화면에 안내", async () => {
    at("2026-12-15T10:00"); expect(price(await mount(PriceTag, { sale: 30000 }))).toBe("30,000원"); expect(price(await mount(PriceTag, { sale: 0 }))).toBe("30,000원")
    expect((await mount(PriceTag, { sale: 40000 }, "canvas")).text()).toContain("원래 값보다 작아야"); expect((await mount(PriceTag, { endDate: "2026-12-01" }, "canvas")).text()).toContain("할인 기간이 아니라서")
  })
  it("비우면 안내", async () => { expect((await mount(PriceTag, emptied(PriceTag))).text()).toContain("원래 값을 넣어") })
  it("기본 색 대비", () => { const d = PriceTag.defaultProps as any; for (const [f, b] of [["textColor", "color"], ["saleColor", "color"], ["oldColor", "color"], ["badgeTextColor", "badgeColor"]]) expect(contrast(d[f], d[b])).toBeGreaterThanOrEqual(4.5) })
})

describe("19 묶음 할인 계산", () => {
  const res = (m: any) => m.el.querySelector('[data-part="result"]')!.textContent
  const btn = (m: any, l: string) => m.el.querySelector(`button[aria-label="${l}"]`) as HTMLElement
  it("개수별 할인 계산", async () => {
    const m = await mount(BundleSum); expect(res(m)).toBe("1개 · 10,000원")
    await click(btn(m, "하나 더하기")); await click(btn(m, "하나 더하기")); expect(res(m)).toContain("3개 · 28,500원"); expect(res(m)).toContain("30,000원 5% 할인으로 1,500원 아껴요")
    await click(btn(m, "하나 더하기")); await click(btn(m, "하나 더하기")); expect(res(m)).toContain("5개 · 45,000원"); expect(res(m)).toContain("10% 할인으로 5,000원 아껴요")
    expect(m.text()).toContain("3개 이상 5% 할인"); expect(m.text()).toContain("5개 이상 10% 할인")
  })
  it("꼭 통과: 개수 0일 때 안내가 나온다", async () => {
    const m = await mount(BundleSum); await click(btn(m, "하나 빼기")); expect(res(m)).toBe("몇 개 살지 골라 주세요.")
    expect(btn(m, "하나 빼기").getAttribute("aria-disabled")).toBe("true"); await click(btn(m, "하나 빼기")); expect((m.el.querySelector("input") as HTMLInputElement).value).toBe("0")
    expect(res(await mount(BundleSum, { startCount: 0 }))).toBe("몇 개 살지 골라 주세요.")
    expect(res(await mount(BundleSum, { startCount: 0, zeroText: "" }))).toBe("몇 개 살지 골라 주세요.")
  })
  it("직접 적기·최대 개수·잘못된 할인 줄", async () => {
    const m = await mount(BundleSum, { maxCount: 10 }); const input = m.el.querySelector("input") as HTMLInputElement
    expect(document.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("상품 개수")
    const setVal = (v: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, v); input.dispatchEvent(new Event("input", { bubbles: true })) })
    await setVal("4"); expect(res(m)).toContain("4개 · 38,000원"); await setVal("50"); expect(input.value).toBe("10"); expect(btn(m, "하나 더하기").getAttribute("aria-disabled")).toBe("true")
    const n = await mount(BundleSum, { tiers: [{ count: 0, percent: 50 }, { count: 2, percent: 120 }, { count: 2, percent: 0 }], startCount: 2 }); expect(res(n)).toBe("2개 · 20,000원")
    expect((await mount(BundleSum, { tiers: [{ count: 0, percent: 50 }] }, "canvas")).text()).toContain("빼고 계산해요")
  })
  it("단추 44px·키보드 단추", async () => { const m = await mount(BundleSum); for (const b of Array.from(m.el.querySelectorAll("button"))) { expect((b as HTMLElement).style.width).toBe("44px"); expect((b as HTMLElement).style.height).toBe("44px") }; expect((m.el.querySelector("input") as HTMLElement).style.height).toBe("44px") })
  it("비우면 안내", async () => { expect((await mount(BundleSum, emptied(BundleSum))).text()).toContain("상품 값을 넣어") })
  it("기본 색 대비", () => { const d = BundleSum.defaultProps as any; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.buttonTextColor, d.buttonColor)).toBeGreaterThanOrEqual(4.5) })
})
