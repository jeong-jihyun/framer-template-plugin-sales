import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { mount, flush, contrast, emptied } from "./h"
import { controls } from "framer"
import OrderText from "../free/OrderText"
import ReviewSlide from "../free/ReviewSlide"
import RatingSummary from "../free/RatingSummary"
import CountUp from "../free/CountUp"
import LogoRow from "../free/LogoRow"
import Timeline from "../free/Timeline"
import StepFlow from "../free/StepFlow"

let reduce = false
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] })
  document.body.innerHTML = ""
  localStorage.clear()
  reduce = false
  ;(window as any).matchMedia = (q: string) => ({ matches: reduce && q.includes("reduce") })
  ;(window as any).isSecureContext = true
  delete (window as any).IntersectionObserver
})
afterEach(() => vi.useRealTimers())
const click = (el: Element) => act(async () => { (el as HTMLElement).click() })
const btnByLabel = (root: Element, label: string) => root.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement
const is44 = (b: HTMLElement) => (parseInt(b.style.width) >= 44 || parseInt(b.style.minWidth) >= 44 || b.style.width === "100%") && (parseInt(b.style.height) >= 44 || parseInt(b.style.minHeight) >= 44)
// 보이는 곳에 들어오면 알려 주는 IntersectionObserver 흉내
let ioCb: any = null
const fakeIO = () => { (window as any).IntersectionObserver = class { constructor(cb: any) { ioCb = cb } observe() {} disconnect() {} } }
const canvasNoTimers = async (Comp: any, props: any = {}) => { document.body.innerHTML = ""; vi.clearAllTimers(); await mount(Comp, props, "canvas"); expect(vi.getTimerCount()).toBe(0) }

describe("20 주문 글 만들기", () => {
  const want = "주문하고 싶어요.\n아메리카노 2개 (9,000원)\n카페라테 1개 (5,000원)\n합계 14,000원"
  const pick = async (m: any) => { await click(btnByLabel(m.el, "아메리카노 하나 더하기")); await click(btnByLabel(m.el, "아메리카노 하나 더하기")); await click(btnByLabel(m.el, "카페라테 하나 더하기")) }
  it("꼭 통과: '아직 주문이 들어간 것이 아니에요'가 늘 보임(고르기 전·후, 칸을 비워도)", async () => {
    const m = await mount(OrderText); expect(m.text()).toContain("아직 주문이 들어간 것이 아니에요")
    await pick(m); expect(m.text()).toContain("아직 주문이 들어간 것이 아니에요")
    expect((await mount(OrderText, { noticeText: "" })).text()).toContain("아직 주문이 들어간 것이 아니에요")
  })
  it("고른 메뉴로 주문 글을 만들고 복사", async () => {
    const w = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: w }, configurable: true })
    const m = await mount(OrderText); await pick(m)
    expect(m.el.querySelector("pre")!.textContent).toBe(want)
    const copy = [...m.el.querySelectorAll("button")].find((b) => b.textContent === "주문 글 복사")!
    await click(copy); await flush(); expect(w).toHaveBeenCalledWith(want); expect(m.text()).toContain("복사했어요")
  })
  it("아무것도 안 고르고 복사하면 안내만, 복사 안 함", async () => {
    const w = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: w }, configurable: true })
    const m = await mount(OrderText); await click([...m.el.querySelectorAll("button")].find((b) => b.textContent === "주문 글 복사")!); await flush()
    expect(w).not.toHaveBeenCalled(); expect(m.text()).toContain("먼저 메뉴를 골라 주세요")
  })
  it("복사가 막히면 주문 글을 골라 두고, 선택은 버튼에 남음", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }); (document as any).execCommand = () => false
    const m = await mount(OrderText); await pick(m)
    const copy = [...m.el.querySelectorAll("button")].find((b) => b.textContent === "주문 글 복사")!; copy.focus(); await click(copy); await flush()
    expect(window.getSelection()!.toString()).toBe(want); expect(m.text()).toContain("직접 복사"); expect(document.activeElement).toBe(copy)
  })
  it("빼기·0일 때 막힘·값 없는 메뉴는 합계 없음", async () => {
    const m = await mount(OrderText); expect(btnByLabel(m.el, "아메리카노 하나 빼기").disabled).toBe(true)
    await click(btnByLabel(m.el, "아메리카노 하나 더하기")); await click(btnByLabel(m.el, "아메리카노 하나 빼기")); expect(m.el.querySelector("pre")).toBeNull()
    const n = await mount(OrderText, { items: [{ name: "꽃다발", price: 0 }], header: "" }); await click(btnByLabel(n.el, "꽃다발 하나 더하기"))
    expect(n.el.querySelector("pre")!.textContent).toBe("꽃다발 1개")
  })
  it("누르는 것은 button이고 44px 이상", async () => { const m = await mount(OrderText); const bs = [...m.el.querySelectorAll("button")]; expect(bs.length).toBe(7); bs.forEach((b) => expect(is44(b)).toBe(true)) })
  it("편집 화면: 타이머 없음, 비우면 안내 / 게시 화면은 안 보임", async () => {
    await canvasNoTimers(OrderText)
    expect((await mount(OrderText, emptied(OrderText))).el.innerHTML).toBe("")
    expect((await mount(OrderText, emptied(OrderText), "canvas")).text()).toContain("메뉴 이름과 값을 넣어")
  })
})

describe("21 후기 넘겨 보기", () => {
  const R = [
    { text: "친절했어요", author: "김*시", source: "네이버 지도 후기", date: "2026-11-02" },
    { text: "출처 없는 글", author: "누군가", source: "", date: "" },
    { text: "또 올게요", author: "", source: "가게 방명록", date: "" },
    { text: "맛있어요", author: "이*시", source: "카카오맵", date: "" },
  ]
  it("꼭 통과: 기본값이 비어 있음", async () => { expect(ReviewSlide.defaultProps.reviews).toEqual([]); expect((await mount(ReviewSlide)).el.innerHTML).toBe(""); expect((await mount(ReviewSlide, {}, "canvas")).text()).toContain("여기에 실제 후기를 넣어 주세요") })
  it("꼭 통과: 출처 칸을 채운 후기만 보임", async () => {
    const m = await mount(ReviewSlide, { reviews: R }); expect(m.text()).toContain("1 / 3"); expect(m.text()).not.toContain("출처 없는 글")
    for (let i = 0; i < 3; i++) { await click(btnByLabel(m.el, "다음 후기")); expect(m.text()).not.toContain("출처 없는 글") }
    expect((await mount(ReviewSlide, { reviews: [R[1]] })).el.innerHTML).toBe("")
    expect((await mount(ReviewSlide, { reviews: [R[1]] }, "canvas")).text()).toContain("출처 칸이 빈 후기 1개")
  })
  it("쓴 사람·어디서·날짜가 함께 나옴", async () => { expect((await mount(ReviewSlide, { reviews: R })).el.querySelector("figcaption")!.textContent).toBe("김*시 · 네이버 지도 후기 · 2026-11-02") })
  it("버튼·화살표 키·밀기로 넘김, 끝에서 처음으로", async () => {
    const m = await mount(ReviewSlide, { reviews: R }); const fig = () => m.el.querySelector("figure")!
    await click(btnByLabel(m.el, "다음 후기")); expect(fig().getAttribute("aria-label")).toBe("2 / 3"); expect(m.text()).toContain("또 올게요")
    await click(btnByLabel(m.el, "앞 후기")); await click(btnByLabel(m.el, "앞 후기")); expect(fig().getAttribute("aria-label")).toBe("3 / 3")
    const b = btnByLabel(m.el, "다음 후기"); b.focus()
    await act(async () => { b.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })) }); expect(fig().getAttribute("aria-label")).toBe("1 / 3")
    await act(async () => { b.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })) }); expect(fig().getAttribute("aria-label")).toBe("3 / 3")
    const sec = m.el.querySelector("section")!
    const touch = (type: string, x: number) => { const e: any = new Event(type, { bubbles: true }); e.touches = [{ clientX: x }]; e.changedTouches = [{ clientX: x }]; sec.dispatchEvent(e) }
    await act(async () => { touch("touchstart", 200); touch("touchend", 100) }); expect(fig().getAttribute("aria-label")).toBe("1 / 3")
  })
  it("넘김 버튼 44px·이름, 영역 이름과 알림", async () => {
    const m = await mount(ReviewSlide, { reviews: R }); [btnByLabel(m.el, "앞 후기"), btnByLabel(m.el, "다음 후기")].forEach((b) => expect(is44(b)).toBe(true))
    expect(m.el.querySelector("section")!.getAttribute("aria-label")).toBe("손님 후기"); expect(m.el.querySelector('[aria-live="polite"]')).not.toBeNull()
  })
  it("후기 하나면 넘김 버튼 없음, 편집 화면 타이머 없음, 비워도 깨지지 않음", async () => {
    expect((await mount(ReviewSlide, { reviews: [R[0]] })).el.querySelectorAll("button").length).toBe(0)
    await canvasNoTimers(ReviewSlide, { reviews: R })
    expect((await mount(ReviewSlide, emptied(ReviewSlide), "canvas")).text()).toContain("여기에 실제 후기를 넣어 주세요")
  })
})

describe("22 별점 요약", () => {
  const ok = { score: 4.6, count: 128, sourceName: "네이버 지도", sourceUrl: "https://example.com/place/1", checkedDate: "2026-12-01" }
  it("꼭 통과: 출처가 없으면 보이지 않음", async () => {
    expect(RatingSummary.defaultProps.score).toBe(0); expect(RatingSummary.defaultProps.count).toBe(0); expect(RatingSummary.defaultProps.sourceUrl).toBe("")
    expect((await mount(RatingSummary)).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, { ...ok, sourceUrl: "" })).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, { ...ok, sourceUrl: "javascript:alert(1)" })).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, { ...ok, sourceUrl: "네이버" })).el.innerHTML).toBe("")
  })
  it("점수나 개수가 비어도 보이지 않음, 편집 화면은 채울 칸 안내", async () => {
    const bar = async (score: number) => Number((await mount(RatingSummary, { ...ok, score })).el.querySelector("clipPath rect")!.getAttribute("width"))
    expect(await bar(3)).toBe(78); expect(await bar(5)).toBe(130); expect(await bar(4.5)).toBe(116) // 별은 앞에서부터 차고 마지막 별만 일부
    expect((await mount(RatingSummary, { ...ok, score: 0 })).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, { ...ok, count: 0 })).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, { ...ok, score: 7 })).el.innerHTML).toBe("")
    expect((await mount(RatingSummary, {}, "canvas")).text()).toContain("출처 주소")
  })
  it("평균·개수·출처 링크·확인 날짜", async () => {
    const m = await mount(RatingSummary, ok); const t = m.text()
    expect(t).toContain("4.6"); expect(t).toContain("5점 만점에 4.6점"); expect(t).toContain("후기 128개"); expect(t).toContain("2026-12-01 확인")
    const a = m.el.querySelector("a")!; expect(a.getAttribute("href")).toBe("https://example.com/place/1"); expect(a.textContent).toBe("네이버 지도에서 보기"); expect(a.getAttribute("rel")).toContain("noopener"); expect(parseInt(a.style.minHeight)).toBeGreaterThanOrEqual(44)
    expect(m.el.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true")
  })
  it("천 단위 쉼표, 편집 화면 타이머 없음, 비워도 깨지지 않음", async () => {
    expect((await mount(RatingSummary, { ...ok, count: 1234 })).text()).toContain("후기 1,234개")
    await canvasNoTimers(RatingSummary, ok)
    expect((await mount(RatingSummary, emptied(RatingSummary))).el.innerHTML).toBe(""); expect((await mount(RatingSummary, emptied(RatingSummary), "canvas")).text()).toContain("실제 별점")
  })
})

describe("23 숫자로 보기", () => {
  const I = [{ value: 1200, unit: "명", label: "다녀간 손님", basis: "2026년 11월 장부" }, { value: 4.5, unit: "년", label: "함께한 시간", basis: "사업자 등록일" }, { value: 99, unit: "%", label: "근거 없음", basis: "" }]
  it("꼭 통과: 움직임 줄이기에서는 바로 끝 숫자", async () => {
    reduce = true; fakeIO(); ioCb = null
    const m = await mount(CountUp, { items: I }); expect(m.text()).toContain("1,200명"); expect(m.text()).toContain("4.5년"); expect(ioCb).toBeNull(); expect(vi.getTimerCount()).toBe(0)
  })
  it("보통은 화면에 들어오면 0부터 올라가 끝 숫자에서 멈춤", async () => {
    fakeIO(); const m = await mount(CountUp, { items: I }); const big = () => m.el.querySelector("li div")!.textContent
    expect(big()).toBe("0명"); await act(async () => { vi.advanceTimersByTime(3000) }); expect(big()).toBe("0명") // 보이기 전에는 그대로
    await act(async () => { ioCb([{ isIntersecting: true }]) }); await act(async () => { vi.advanceTimersByTime(700) })
    const mid = parseInt(big()!.replace(/[^0-9]/g, "")); expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1200)
    await act(async () => { vi.advanceTimersByTime(2000) }); expect(big()).toBe("1,200명"); expect(vi.getTimerCount()).toBe(0)
  })
  it("화면 낭독기에는 늘 끝 숫자", async () => { fakeIO(); const m = await mount(CountUp, { items: I }); expect(m.el.querySelector("li div")!.getAttribute("aria-hidden")).toBe("true"); expect(m.el.querySelector("li span[style*='position: absolute']")!.textContent).toBe("1,200명") })
  it("근거 칸이 빈 숫자는 안 보이고 근거가 함께 보임", async () => { const m = await mount(CountUp, { items: I }); expect(m.text()).not.toContain("근거 없음"); expect(m.text()).toContain("근거: 2026년 11월 장부"); expect(m.el.querySelectorAll("li").length).toBe(2) })
  it("IntersectionObserver가 없는 브라우저·시간 0은 끝 숫자", async () => { expect((await mount(CountUp, { items: I })).text()).toContain("1,200명"); fakeIO(); expect((await mount(CountUp, { items: I, duration: 0 })).text()).toContain("1,200명") })
  it("꼭 통과 보조: 기본값 비어 있음, 편집 화면은 끝 숫자·타이머 없음, 비워도 깨지지 않음", async () => {
    expect(CountUp.defaultProps.items).toEqual([]); expect((await mount(CountUp)).el.innerHTML).toBe("")
    fakeIO(); document.body.innerHTML = ""; vi.clearAllTimers(); const c = await mount(CountUp, { items: I }, "canvas"); expect(c.text()).toContain("1,200명"); expect(vi.getTimerCount()).toBe(0)
    expect((await mount(CountUp, emptied(CountUp), "canvas")).text()).toContain("실제 숫자와 그 근거")
  })
})

describe("24 거래처 로고 띠", () => {
  const L = [{ name: "예시회사 하나", image: { src: "https://example.com/a.png", alt: "" } }, { name: "예시회사 둘" }]
  const track = (el: Element) => el.querySelector(".lbf-logos-track") as HTMLElement | null
  it("꼭 통과: 설정 설명에 '허락받은 로고만'이 적혀 있음", () => { expect(controls.LogoRow.logos.description).toContain("허락받은 로고만") })
  it("로고가 흐르고 멈춤 버튼으로 멈췄다 다시 흐름", async () => {
    const m = await mount(LogoRow, { logos: L }); expect(track(m.el)!.style.animation).toContain("lbf-logos-move")
    const b = m.el.querySelector("button")!; expect(b.getAttribute("aria-label")).toBe("로고 흐름 멈추기"); expect(is44(b)).toBe(true)
    await click(b); expect(track(m.el)!.style.animationPlayState).toBe("paused"); expect(b.getAttribute("aria-label")).toBe("로고 다시 흐르기")
    await click(b); expect(track(m.el)!.style.animationPlayState).toBe("running")
  })
  it("이어 붙인 벌은 낭독기에서 숨김, 그림에는 회사 이름, 그림 없으면 글자", async () => {
    const m = await mount(LogoRow, { logos: L }); const uls = m.el.querySelectorAll("ul"); expect(uls.length).toBe(2); expect(uls[1].getAttribute("aria-hidden")).toBe("true")
    expect(uls[0].querySelector("img")!.getAttribute("alt")).toBe("예시회사 하나"); expect(uls[0].textContent).toContain("예시회사 둘")
  })
  it("움직임 줄이기·편집 화면에서는 멈춘 줄, 버튼 없음, 타이머 없음", async () => {
    reduce = true; const r = await mount(LogoRow, { logos: L }); expect(track(r.el)).toBeNull(); expect(r.el.querySelector("button")).toBeNull(); expect(r.el.querySelectorAll("ul").length).toBe(1)
    reduce = false; const c = await mount(LogoRow, { logos: L }, "canvas"); expect(track(c.el)).toBeNull(); expect(c.el.querySelector("button")).toBeNull()
    await canvasNoTimers(LogoRow, { logos: L })
    expect(r.el.querySelector("style")!.textContent).toContain("prefers-reduced-motion")
  })
  it("기본값 비어 있음, 비워도 깨지지 않음", async () => {
    expect(LogoRow.defaultProps.logos).toEqual([]); expect((await mount(LogoRow)).el.innerHTML).toBe("")
    expect((await mount(LogoRow, emptied(LogoRow), "canvas")).text()).toContain("허락받은")
    expect((await mount(LogoRow, { ...emptied(LogoRow), logos: L })).el.querySelectorAll("li").length).toBeGreaterThan(1)
  })
})

describe("25 연혁", () => {
  it("꼭 통과: 폰에서 한 줄로 읽힘(한 줄 목록, 좌우로 엇갈리지 않음, 연도→제목→글 차례)", async () => {
    const m = await mount(Timeline); const ol = m.el.querySelector("ol")!; const lis = [...ol.children] as HTMLElement[]
    expect(lis.length).toBe(3); expect(ol.style.display).not.toBe("grid"); expect(ol.style.gridTemplateColumns).toBe("")
    lis.forEach((li) => { expect(li.tagName).toBe("LI"); expect(li.style.display).toBe("block"); expect(li.style.paddingLeft).toBe("28px"); expect(["0", "0px"]).toContain(li.style.minWidth); expect(li.style.flexDirection).toBe("") })
    const kids = [...lis[0].children].filter((k) => k.getAttribute("aria-hidden") !== "true").map((k) => k.textContent)
    expect(kids).toEqual(["2020", "가게 문을 열었어요", "예시 글이에요. 실제 연혁으로 바꿔 주세요."])
    lis.forEach((li) => expect(li.querySelector("h3")!.style.overflowWrap).toBe("anywhere"))
  })
  it("그림은 있을 때만, 대체 글은 제목", async () => {
    const m = await mount(Timeline, { items: [{ year: "2021", title: "새 가게", text: "", image: { src: "https://example.com/x.jpg", alt: "" } }, { year: "2022", title: "그림 없음" }] })
    const imgs = m.el.querySelectorAll("img"); expect(imgs.length).toBe(1); expect(imgs[0].getAttribute("alt")).toBe("새 가게"); expect(imgs[0].style.width).toBe("100%")
  })
  it("편집 화면 타이머 없음, 비워도 깨지지 않음", async () => { await canvasNoTimers(Timeline); expect((await mount(Timeline, emptied(Timeline))).el.innerHTML).toBe(""); expect((await mount(Timeline, emptied(Timeline), "canvas")).text()).toContain("연도와 있었던 일") })
})

describe("26 만드는 과정", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ title: `단계 제목 ${i + 1}`, text: "글", days: i % 2 ? "2~3일" : "" }))
  it.each([3, 8])("꼭 통과: 단계가 %i개여도 모양이 무너지지 않음", async (n) => {
    const m = await mount(StepFlow, { steps: many(n) }); const ol = m.el.querySelector("ol")!
    expect(ol.style.display).toBe("grid"); expect(ol.style.gridTemplateColumns).toBe("repeat(auto-fit, minmax(min(100%, 200px), 1fr))")
    const lis = [...ol.querySelectorAll("li")] as HTMLElement[]; expect(lis.length).toBe(n)
    lis.forEach((li, i) => { expect(["0", "0px"]).toContain(li.style.minWidth); expect(li.style.boxSizing).toBe("border-box"); expect(li.style.overflowWrap).toBe("anywhere"); expect(li.querySelector('[aria-hidden="true"]')!.textContent).toBe(String(i + 1)); expect(li.querySelector("h3")!.textContent).toBe(`${i + 1}단계 단계 제목 ${i + 1}`) })
    expect(m.text()).toContain("걸리는 날: 2~3일")
  })
  it("카드 폭 설정·편집 화면 타이머 없음·비워도 깨지지 않음", async () => {
    expect((await mount(StepFlow, { cardWidth: 260 })).el.querySelector("ol")!.style.gridTemplateColumns).toContain("260px")
    expect((await mount(StepFlow, { cardWidth: 0 })).el.querySelector("ol")!.style.gridTemplateColumns).toContain("200px")
    await canvasNoTimers(StepFlow)
    expect((await mount(StepFlow, emptied(StepFlow))).el.innerHTML).toBe(""); expect((await mount(StepFlow, emptied(StepFlow), "canvas")).text()).toContain("단계 제목과 글")
    expect((await mount(StepFlow, { ...emptied(StepFlow), steps: many(3) })).text()).toContain("걸리는 날: 2~3일")
  })
})

describe("g3 기본 색 대비 4.5 이상", () => {
  it.each([
    [OrderText, "textColor", "color"], [OrderText, "buttonTextColor", "buttonColor"],
    [ReviewSlide, "textColor", "color"], [ReviewSlide, "textColor", "cardColor"], [ReviewSlide, "buttonTextColor", "buttonColor"],
    [RatingSummary, "textColor", "color"], [RatingSummary, "linkColor", "color"], [RatingSummary, "starColor", "color"],
    [CountUp, "textColor", "color"], [CountUp, "numberColor", "color"],
    [LogoRow, "textColor", "color"], [LogoRow, "textColor", "nameBoxColor"], [LogoRow, "buttonTextColor", "buttonColor"],
    [Timeline, "textColor", "color"], [Timeline, "yearColor", "color"],
    [StepFlow, "textColor", "color"], [StepFlow, "textColor", "cardColor"], [StepFlow, "badgeTextColor", "badgeColor"],
  ] as any)("%#", (Comp: any, fg: string, bg: string) => { expect(contrast(Comp.defaultProps[fg], Comp.defaultProps[bg])).toBeGreaterThanOrEqual(4.5) })
  it("별 색과 빈 별 색은 3 이상으로 구분", () => { expect(contrast(RatingSummary.defaultProps.starColor, RatingSummary.defaultProps.starEmptyColor)).toBeGreaterThanOrEqual(3) })
})

describe("g3 공통: default export 하나, 바깥 import 없음", () => {
  const fs = require("fs")
  it.each(["OrderText", "ReviewSlide", "RatingSummary", "CountUp", "LogoRow", "Timeline", "StepFlow"])("%s", (n) => {
    const src: string = fs.readFileSync(`../free/${n}.tsx`, "utf8")
    expect(src.split("\n")[0]).toMatch(/\(LAYOUT BENCH 무료 플러그인\) v1\.0$/)
    expect((src.match(/^export /gm) || []).length).toBe(1); expect(src).toMatch(new RegExp(`^export default function ${n}\\(`, "m"))
    for (const m of src.matchAll(/^import .* from "([^"]+)"/gm)) expect(["react", "framer"]).toContain(m[1])
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|apiKey|api_key/i)
  })
})
