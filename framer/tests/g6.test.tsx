import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { kst, mount as baseMount, flush, contrast, emptied } from "./h"
import { controls } from "./framer-mock"
import Seasonal from "../free/Seasonal"
import BackToTop from "../free/BackToTop"
import TextSize from "../free/TextSize"
import ThemeSwitch from "../free/ThemeSwitch"
import ReadProgress from "../free/ReadProgress"
import TableOfContents from "../free/TableOfContents"
import ShareLinks from "../free/ShareLinks"

// 앞 시험의 부품이 남아 페이지를 계속 듣지 않게 시험마다 모두 내린다.
let mounted: any[] = []
const mount = async (C: any, p: any = {}, t = "preview") => { const m = await baseMount(C, p, t); mounted.push(m); return m }
// 기기 설정 흉내: 넘긴 질의만 맞음. change 듣는 함수를 모아 둔다.
let mqListeners: any[] = []
const media = (on: Record<string, boolean> = {}) => {
  mqListeners = []
  ;(window as any).matchMedia = (q: string) => ({ matches: !!on[q], media: q, addEventListener: (_: string, f: any) => mqListeners.push(f), removeEventListener: vi.fn() })
}
const setProp = (o: any, k: string, v: any) => Object.defineProperty(o, k, { value: v, configurable: true, writable: true })
const scrollTo = (y: number) => act(async () => { setProp(window, "scrollY", y); window.dispatchEvent(new Event("scroll")) })
const page = (height: number, view: number) => { setProp(document.documentElement, "scrollHeight", height); setProp(window, "innerHeight", view) }
const resetRoot = () => {
  const r = document.documentElement
  ;["data-lb-text-size", "data-lb-theme", "style"].forEach((a) => r.removeAttribute(a))
  document.head.innerHTML = ""
  document.body.removeAttribute("data-framer-theme")
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] })
  document.body.innerHTML = ""; localStorage.clear(); resetRoot(); media()
  setProp(window, "innerWidth", 1024); setProp(navigator, "hardwareConcurrency", 8)
  setProp(window, "scrollY", 0); page(768, 768); (window as any).scrollTo = vi.fn()
  vi.setSystemTime(kst("2026-12-15T10:00"))
})
afterEach(async () => { for (const m of mounted) await m.unmount(); mounted = []; vi.useRealTimers() })

const flakes = (el: Element) => el.querySelectorAll(".lbf-season-fx span").length

describe("41 눈·꽃잎 내리기", () => {
  it("움직임 줄이기에서는 아무것도 나오지 않음", async () => {
    media({ "(prefers-reduced-motion: reduce)": true })
    const m = await mount(Seasonal); expect(m.el.innerHTML).toBe("")
  })
  it("CSS로도 움직임 줄이기에서 숨김", async () => { const m = await mount(Seasonal); expect(m.el.querySelector("style")!.textContent).toMatch(/prefers-reduced-motion: reduce\)\{\.lbf-season-fx\{display:none/) })
  it("폰이 느려지지 않음: 조각 수 상한, 폰·느린 기기에서 절반, 자바스크립트 반복 없음", async () => {
    const raf = vi.fn(); (window as any).requestAnimationFrame = raf
    expect(flakes((await mount(Seasonal)).el)).toBe(24)
    expect(flakes((await mount(Seasonal, { amount: "many" })).el)).toBe(40)
    expect(flakes((await mount(Seasonal, { amount: "few" })).el)).toBe(12)
    setProp(window, "innerWidth", 390); expect(flakes((await mount(Seasonal, { amount: "many" })).el)).toBe(20)
    setProp(window, "innerWidth", 1024); setProp(navigator, "hardwareConcurrency", 4); expect(flakes((await mount(Seasonal)).el)).toBe(12)
    expect(flakes((await mount(Seasonal, { amount: "엉뚱한 값" })).el)).toBeLessThanOrEqual(40)
    expect(vi.getTimerCount()).toBe(0); expect(raf).not.toHaveBeenCalled()
    const span = document.querySelector(".lbf-season-fx span") as HTMLElement
    expect(span.style.animation).toContain("lbf-fall"); expect(span.style.willChange).toBe("transform") // transform만 움직임
  })
  it("화면을 가리지 않음: 누름이 지나가고 화면 읽기에서 숨김", async () => {
    const fx = (await mount(Seasonal)).el.querySelector(".lbf-season-fx") as HTMLElement
    expect(fx.style.pointerEvents).toBe("none"); expect(fx.getAttribute("aria-hidden")).toBe("true"); expect(fx.style.position).toBe("fixed")
  })
  it("손님이 끄면 사라지고 다음에 와도 꺼져 있음, 다시 켤 수 있음", async () => {
    const m = await mount(Seasonal); const b = m.el.querySelector("button")!
    expect(b.getAttribute("aria-pressed")).toBe("true"); expect(b.textContent).toContain("꾸밈 끄기")
    await act(async () => { b.click() }); expect(flakes(m.el)).toBe(0); expect(b.textContent).toContain("꾸밈 켜기")
    const m2 = await mount(Seasonal); expect(flakes(m2.el)).toBe(0); expect(m2.el.querySelector("button")!.getAttribute("aria-pressed")).toBe("false")
    await act(async () => { m2.el.querySelector("button")!.click() }); expect(flakes(m2.el)).toBe(24)
  })
  it("기간 안에서만, 한국 날짜 기준", async () => {
    expect(flakes((await mount(Seasonal, { startDate: "2026-12-10", endDate: "2026-12-15" })).el)).toBe(24)
    expect((await mount(Seasonal, { startDate: "2026-12-16" })).el.innerHTML).toBe("")
    vi.setSystemTime(kst("2026-12-16T00:30")) // 뉴욕은 아직 15일
    expect((await mount(Seasonal, { endDate: "2026-12-15" })).el.innerHTML).toBe("")
  })
  it("꽃잎 모양·색", async () => { const s = (await mount(Seasonal, { kind: "petal" })).el.querySelector(".lbf-season-fx span") as HTMLElement; expect(s.style.borderRadius).toBe("100% 0 100% 0") })
  it("단추 44px 이상, 아래 안전 여백, 저장이 막혀도 움직임", async () => {
    const b = (await mount(Seasonal)).el.querySelector("button")!; expect(b.style.minHeight).toBe("44px"); expect(b.style.bottom).toContain("safe-area-inset-bottom")
    const g = Storage.prototype.getItem; Storage.prototype.getItem = () => { throw new Error("blocked") }
    try { expect(flakes((await mount(Seasonal)).el)).toBe(24) } finally { Storage.prototype.getItem = g }
  })
  it("편집 화면: 움직임·타이머·고정 없음", async () => {
    vi.clearAllTimers(); const m = await mount(Seasonal, {}, "canvas"); expect(vi.getTimerCount()).toBe(0)
    expect(m.el.querySelector(".lbf-season-fx")).toBeNull(); m.el.querySelectorAll("span[style]").forEach((s: any) => expect(s.style.animation === "" || s.style.animation.startsWith("none")).toBe(true))
    expect(m.el.querySelector("button")!.style.position).toBe("")
    expect((await mount(Seasonal, { endDate: "12월 31일" }, "canvas")).text()).toContain("2026-12-25처럼")
  })
  it("비워도 깨지지 않음", async () => { expect(flakes((await mount(Seasonal, emptied(Seasonal))).el)).toBe(24); expect((await mount(Seasonal, emptied(Seasonal), "canvas")).el.innerHTML.length).toBeGreaterThan(10) })
})

describe("42 맨 위로", () => {
  it("내려가면 나타남", async () => {
    page(5000, 800); const m = await mount(BackToTop); expect(m.el.querySelector("button")).toBeNull()
    await scrollTo(401); const b = m.el.querySelector("button")!; expect(b).not.toBeNull(); expect(b.getAttribute("aria-label")).toBe("맨 위로")
    await scrollTo(100); expect(m.el.querySelector("button")).toBeNull()
  })
  it("누르면 화면과 키보드 선택이 함께 맨 위로", async () => {
    page(5000, 800); const before = document.createElement("a"); before.href = "#x"; before.textContent = "맨 처음 링크"; document.body.prepend(before)
    const m = await mount(BackToTop); await scrollTo(1200); const b = m.el.querySelector("button")!; b.focus(); expect(document.activeElement).toBe(b)
    await act(async () => { b.click() })
    expect((window as any).scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "smooth" })
    expect(document.activeElement).toBe(document.body); expect(document.body.getAttribute("tabindex")).toBe("-1")
    document.body.blur(); document.body.dispatchEvent(new FocusEvent("blur")); expect(document.body.hasAttribute("tabindex")).toBe(false)
  })
  it("정한 곳(아이디)으로 선택이 감, 움직임 줄이기는 바로 이동", async () => {
    media({ "(prefers-reduced-motion: reduce)": true }); page(5000, 800)
    const head = document.createElement("header"); head.id = "top-menu"; document.body.prepend(head)
    const m = await mount(BackToTop, { targetId: "#top-menu" }); await scrollTo(900); await act(async () => { m.el.querySelector("button")!.click() })
    expect((window as any).scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "auto" }); expect(document.activeElement).toBe(head)
  })
  it("처음 자리는 왼쪽 아래(30번 문의 단추와 겹치지 않게)", async () => {
    page(5000, 800); setProp(window, "scrollY", 1000)
    const b = (await mount(BackToTop)).el.querySelector("button")!; expect(b.style.left).toBe("16px"); expect(b.style.right).toBe("")
    expect((await mount(BackToTop, { position: "right" })).el.querySelector("button")!.style.right).toBe("16px")
  })
  it("단추 48px, 글 보이기, 자리, 안전 여백", async () => {
    page(5000, 800); setProp(window, "scrollY", 1000)
    const b = (await mount(BackToTop, { showLabel: true, position: "left" })).el.querySelector("button")!
    expect(b.style.minWidth).toBe("48px"); expect(b.style.minHeight).toBe("48px"); expect(b.textContent).toBe("맨 위로"); expect(b.hasAttribute("aria-label")).toBe(false)
    expect(b.style.left).toBe("16px"); expect(b.style.bottom).toContain("safe-area-inset-bottom")
  })
  it("편집 화면: 늘 보이고 고정·타이머 없음", async () => { vi.clearAllTimers(); const m = await mount(BackToTop, {}, "canvas"); expect(m.el.querySelector("button")!.style.position).toBe(""); expect(vi.getTimerCount()).toBe(0); expect(m.text()).toContain("400px") })
  it("비워도 깨지지 않음", async () => { page(5000, 800); setProp(window, "scrollY", 10); const m = await mount(BackToTop, emptied(BackToTop)); expect(m.el.querySelector("button")!.getAttribute("aria-label")).toBe("맨 위로") })
})

describe("43 글자 크게", () => {
  const root = () => document.documentElement
  it("세 단계, 누르면 사이트 전체에 적용되고 다음에 와도 기억", async () => {
    const m = await mount(TextSize); const bs = m.el.querySelectorAll("button"); expect(bs.length).toBe(3)
    expect(m.el.querySelector('[role="group"]')!.getAttribute("aria-label")).toBe("글자 크기")
    expect(bs[0].getAttribute("aria-pressed")).toBe("true")
    await act(async () => { bs[2].click() })
    expect(root().getAttribute("data-lb-text-size")).toBe("xlarge"); expect(root().style.getPropertyValue("--lb-text-scale")).toBe("1.3"); expect(root().style.fontSize).toBe("130%")
    expect(bs[2].getAttribute("aria-pressed")).toBe("true"); expect(localStorage.getItem("lb-text-size")).toBe("xlarge")
    document.body.innerHTML = ""; resetRoot()
    const m2 = await mount(TextSize); expect(root().getAttribute("data-lb-text-size")).toBe("xlarge"); expect(m2.el.querySelectorAll("button")[2].getAttribute("aria-pressed")).toBe("true")
    await act(async () => { m2.el.querySelectorAll("button")[0].click() }); expect(root().hasAttribute("data-lb-text-size")).toBe(false); expect(root().style.fontSize).toBe("")
  })
  it("아주 크게에서도 넘치지 않게: 긴 낱말 줄바꿈, 배율 상한 1.6, 겹친 글 상자도 한 번만 곱함", async () => {
    const m = await mount(TextSize, { xlargeScale: 3 }); await act(async () => { m.el.querySelectorAll("button")[2].click() })
    expect(root().style.getPropertyValue("--lb-text-scale")).toBe("1.6")
    const css = document.getElementById("lb-text-size-style")!.textContent!
    expect(css).toContain("overflow-wrap:anywhere"); expect(css).toContain("calc(var(--framer-font-size, 16px) * var(--lb-text-scale, 1))")
    expect(css).not.toMatch(/font-size:\s*[\d.]+em/) // em으로 곱하면 겹친 글 상자에서 두 번 커진다
    // 이 부품 자신도 줄바꿈되고 넘치지 않는다
    const row = m.el.querySelector("button")!.parentElement as HTMLElement; expect(row.style.flexWrap).toBe("wrap")
    m.el.querySelectorAll("button").forEach((b) => { expect(b.style.maxWidth).toBe("100%"); expect(b.style.overflowWrap).toBe("anywhere") })
    expect((m.el.firstElementChild as HTMLElement).style.fontSize).toBe("24px") // 15px × 1.6
  })
  it("단추가 여러 개여도 같은 상태", async () => { const a = await mount(TextSize); const b = await mount(TextSize); await act(async () => { a.el.querySelectorAll("button")[1].click() }); expect(b.el.querySelectorAll("button")[1].getAttribute("aria-pressed")).toBe("true") })
  it("저장이 막혀도 바뀜", async () => {
    const s = Storage.prototype.setItem; const g = Storage.prototype.getItem; Storage.prototype.setItem = () => { throw new Error("x") }; Storage.prototype.getItem = () => { throw new Error("x") }
    try { const m = await mount(TextSize); await act(async () => { m.el.querySelectorAll("button")[1].click() }); expect(root().getAttribute("data-lb-text-size")).toBe("large") } finally { Storage.prototype.setItem = s; Storage.prototype.getItem = g }
  })
  it("단추 44px, 편집 화면에서는 페이지를 건드리지 않음", async () => {
    vi.clearAllTimers(); const m = await mount(TextSize, {}, "canvas"); expect(vi.getTimerCount()).toBe(0); m.el.querySelectorAll("button").forEach((b) => expect(b.style.minHeight).toBe("44px"))
    await act(async () => { m.el.querySelectorAll("button")[2].click() }); expect(root().hasAttribute("data-lb-text-size")).toBe(false); expect(document.getElementById("lb-text-size-style")).toBeNull()
  })
  it("비워도 깨지지 않음", async () => { const m = await mount(TextSize, emptied(TextSize)); expect(m.text()).toContain("아주 크게"); await act(async () => { m.el.querySelectorAll("button")[2].click() }); expect(root().style.getPropertyValue("--lb-text-scale")).toBe("1.3") })
})

describe("44 밝게·어둡게", () => {
  const darkSheet = () => { const s = document.createElement("style"); s.textContent = "body{--token-bg:#fff}@media (prefers-color-scheme: dark){body{--token-bg:#000}}@media (min-width: 810px) and (prefers-color-scheme: dark){.a{color:red}}"; document.head.appendChild(s); return s.sheet as CSSStyleSheet }
  const mediaText = (sh: CSSStyleSheet, i: number) => (sh.cssRules[i] as CSSMediaRule).media.mediaText
  it("처음에는 손님 기기 설정(어둡게)을 따름 → Framer 어두운 색이 늘 쓰이게 바뀜", async () => {
    media({ "(prefers-color-scheme: dark)": true }); const sh = darkSheet()
    const m = await mount(ThemeSwitch)
    expect(document.documentElement.getAttribute("data-lb-theme")).toBe("dark"); expect(document.body.getAttribute("data-framer-theme")).toBe("dark")
    expect(mediaText(sh, 1)).toBe("(min-width: 0px)"); expect(mediaText(sh, 2)).toContain("(min-width: 810px)"); expect(mediaText(sh, 2)).toContain("(min-width: 0px)")
    expect(m.text()).toContain("밝게 보기"); expect(document.documentElement.style.colorScheme).toBe("dark")
  })
  it("처음에는 손님 기기 설정(밝게)을 따름", async () => { media({}); await mount(ThemeSwitch); expect(document.documentElement.getAttribute("data-lb-theme")).toBe("light") })
  it("누르면 바뀌고 기억, 기기 설정보다 손님 선택이 먼저", async () => {
    media({ "(prefers-color-scheme: dark)": true }); const sh = darkSheet()
    const m = await mount(ThemeSwitch); await act(async () => { m.el.querySelector("button")!.click() })
    expect(document.documentElement.getAttribute("data-lb-theme")).toBe("light"); expect(mediaText(sh, 1)).toBe("(max-width: 0px)"); expect(localStorage.getItem("lb-theme")).toBe("light")
    expect(document.getElementById("lb-theme-style")!.textContent).toContain('html[data-lb-theme="light"] body{background:#FFFFFF;color:#24281C}')
    document.body.innerHTML = ""; await mount(ThemeSwitch); expect(document.documentElement.getAttribute("data-lb-theme")).toBe("light")
  })
  it("고르기 전에는 기기 설정이 바뀌면 따라감, 고른 뒤에는 안 따라감", async () => {
    media({}); const m = await mount(ThemeSwitch); await act(async () => { mqListeners.forEach((f) => f({ matches: true })) }); expect(document.documentElement.getAttribute("data-lb-theme")).toBe("dark")
    await act(async () => { m.el.querySelector("button")!.click() }); await act(async () => { mqListeners.forEach((f) => f({ matches: true })) }); expect(document.documentElement.getAttribute("data-lb-theme")).toBe("light")
  })
  it("그림만 보일 때 이름과 눌림 상태, 44px", async () => {
    const b = (await mount(ThemeSwitch, { showText: false })).el.querySelector("button")!
    expect(b.getAttribute("aria-label")).toBe("어둡게 보기"); expect(b.getAttribute("aria-pressed")).toBe("false"); expect(b.style.minWidth).toBe("44px"); expect(b.style.minHeight).toBe("44px")
  })
  it("편집 화면에서는 페이지를 건드리지 않음", async () => { media({ "(prefers-color-scheme: dark)": true }); vi.clearAllTimers(); const sh = darkSheet(); const m = await mount(ThemeSwitch, {}, "canvas"); expect(vi.getTimerCount()).toBe(0); await act(async () => { m.el.querySelector("button")!.click() }); expect(document.documentElement.hasAttribute("data-lb-theme")).toBe(false); expect(mediaText(sh, 1)).toBe("(prefers-color-scheme: dark)") })
  it("저장이 막혀도 바뀜", async () => { const g = Storage.prototype.getItem; const s = Storage.prototype.setItem; Storage.prototype.getItem = () => { throw new Error("x") }; Storage.prototype.setItem = () => { throw new Error("x") }; try { const m = await mount(ThemeSwitch); await act(async () => { m.el.querySelector("button")!.click() }); expect(document.documentElement.getAttribute("data-lb-theme")).toBe("dark") } finally { Storage.prototype.getItem = g; Storage.prototype.setItem = s } })
  it("비워도 깨지지 않음", async () => { const m = await mount(ThemeSwitch, emptied(ThemeSwitch)); expect(m.el.querySelector("button")!.getAttribute("aria-label")).toBe("어둡게 보기") })
})

describe("45 읽은 만큼 막대", () => {
  const now = (el: Element) => Number(el.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow"))
  it("짧은 글(내릴 곳 없음)은 처음부터 가득", async () => { page(500, 800); expect(now((await mount(ReadProgress)).el)).toBe(100) })
  it("긴 글은 내린 만큼, 끝에서 가득", async () => {
    page(5000, 800); const m = await mount(ReadProgress); expect(now(m.el)).toBe(0)
    await scrollTo(2100); expect(now(m.el)).toBe(50)
    await scrollTo(4199); expect(now(m.el)).toBe(100) // 소수점 차이로 1px 모자라도 가득
    await scrollTo(4200); expect(now(m.el)).toBe(100)
    expect((m.el.querySelector('[role="progressbar"] div') as HTMLElement).style.transform).toBe("scaleX(1)")
  })
  it("조금 긴 글도 끝에서 가득", async () => { page(900, 800); const m = await mount(ReadProgress); await scrollTo(100); expect(now(m.el)).toBe(100) })
  it("글 길이가 바뀌면 다시 잼", async () => { page(5000, 800); const m = await mount(ReadProgress); await scrollTo(2100); page(9000, 800); await act(async () => { window.dispatchEvent(new Event("resize")) }); expect(now(m.el)).toBe(26) })
  it("위·아래 자리, 두께, 누름 통과, 움직임 효과 없음", async () => {
    page(5000, 800); const bar = (await mount(ReadProgress, { thickness: 8 })).el.querySelector('[role="progressbar"]') as HTMLElement
    expect(bar.style.position).toBe("fixed"); expect(bar.style.top).toBe("0px"); expect(bar.style.height).toBe("8px"); expect(bar.style.pointerEvents).toBe("none"); expect(bar.innerHTML).not.toContain("transition")
    const low = (await mount(ReadProgress, { position: "bottom" })).el.querySelector('[role="progressbar"]') as HTMLElement; expect(low.style.bottom).toContain("safe-area-inset-bottom")
  })
  it("편집 화면: 고정 없이 놓인 모습", async () => { vi.clearAllTimers(); const m = await mount(ReadProgress, {}, "canvas"); expect(vi.getTimerCount()).toBe(0); expect((m.el.querySelector('[role="progressbar"]') as HTMLElement).style.position).toBe("relative"); expect(now(m.el)).toBe(40) })
  it("비워도 깨지지 않음", async () => { page(5000, 800); const m = await mount(ReadProgress, emptied(ReadProgress)); const bar = m.el.querySelector('[role="progressbar"]') as HTMLElement; expect(bar.getAttribute("aria-label")).toBe("읽은 만큼"); expect(bar.style.height).toBe("4px") }) // 0은 기본 두께로
})

describe("46 차례", () => {
  const article = (html: string) => { const a = document.createElement("article"); a.innerHTML = html; document.body.appendChild(a); return a }
  const tops = (map: Record<string, number>) => Object.entries(map).forEach(([id, t]) => { (document.getElementById(id) as any).getBoundingClientRect = () => ({ top: t }) })
  it("제목을 모아 링크를 만들고, 아이디 없는 제목에 아이디를 붙임", async () => {
    article('<h2 id="menu">메뉴 안내</h2><p>글</p><h2>오시는 길</h2><h3>주차</h3>')
    const m = await mount(TableOfContents); const links = m.el.querySelectorAll("a")
    expect(links.length).toBe(2); expect(links[0].getAttribute("href")).toBe("#menu"); expect(links[1].getAttribute("href")).toBe("#toc-오시는-길")
    expect(document.getElementById("toc-오시는-길")!.textContent).toBe("오시는 길")
    expect((await mount(TableOfContents, { levels: "h2h3" })).el.querySelectorAll("a").length).toBe(3)
  })
  it("숨겨진(다른 화면 폭용) 제목은 빼고 같은 글 제목은 아이디를 나눔", async () => {
    article('<div style="display:none"><h2>메뉴</h2></div><h2>메뉴</h2><h2>메뉴</h2>')
    const links = (await mount(TableOfContents)).el.querySelectorAll("a"); expect(links.length).toBe(2); expect(links[0].getAttribute("href")).not.toBe(links[1].getAttribute("href"))
  })
  it("지금 읽는 곳이 표시됨", async () => {
    page(5000, 800); article('<h2 id="a">하나</h2><h2 id="b">둘</h2><h2 id="c">셋</h2>'); tops({ a: 300, b: 900, c: 1500 })
    const m = await mount(TableOfContents); const cur = () => m.el.querySelector('[aria-current="location"]')?.textContent || ""
    expect(cur()).toBe("") // 첫 제목 전 머리글을 읽는 중
    tops({ a: -200, b: 400, c: 1000 }); await scrollTo(500); expect(cur()).toBe("하나")
    tops({ a: -800, b: 50, c: 400 }); await scrollTo(1100); expect(cur()).toBe("둘")
    tops({ a: -3000, b: -2000, c: 300 }); await scrollTo(4200); expect(cur()).toBe("셋") // 끝까지 내리면 마지막 제목
    expect(m.el.querySelectorAll('[aria-current="location"]').length).toBe(1)
  })
  it("누르면 제목으로 가고 키보드 선택도 옮겨짐(가림 여백 반영)", async () => {
    page(5000, 800); article('<h2 id="a">하나</h2><h2 id="b">둘</h2>'); tops({ a: 300, b: 900 })
    const m = await mount(TableOfContents, { offset: 100 }); const link = m.el.querySelectorAll("a")[1]
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true }); await act(async () => { link.dispatchEvent(ev) })
    expect(ev.defaultPrevented).toBe(true); expect((window as any).scrollTo).toHaveBeenCalledWith({ top: 800, behavior: "smooth" })
    expect(document.activeElement!.id).toBe("b"); expect(location.hash).toBe("#b"); expect(link.getAttribute("aria-current")).toBe("location")
  })
  it("늦게 생긴 제목도 다시 모음", async () => {
    const m = await mount(TableOfContents); expect(m.text()).toContain("찾지 못했어요")
    await act(async () => { article("<h2>늦게 온 제목</h2>"); await Promise.resolve() }); await flush(); expect(m.el.querySelectorAll("a").length).toBe(1)
  })
  it("차례 안의 제목은 모으지 않음, 링크 44px, nav 이름", async () => {
    article("<h2>본문 제목</h2>"); const m = await mount(TableOfContents); expect(m.el.querySelector("nav")!.getAttribute("aria-label")).toBe("차례")
    const a = m.el.querySelector("a")!; expect(a.style.minHeight).toBe("44px"); expect(m.el.querySelectorAll("a").length).toBe(1)
  })
  it("편집 화면: 예시 차례, 페이지를 건드리지 않음", async () => { vi.clearAllTimers(); article("<h2>본문</h2>"); const m = await mount(TableOfContents, {}, "canvas"); expect(vi.getTimerCount()).toBe(0); expect(m.text()).toContain("예시 차례"); expect(document.querySelector("article h2")!.id).toBe("") })
  it("비워도 깨지지 않음", async () => { const m = await mount(TableOfContents, emptied(TableOfContents)); expect(m.text()).toContain("찾지 못했어요"); expect(m.el.querySelector("nav")!.getAttribute("aria-label")).toBe("차례") })
})

describe("47 공유하기", () => {
  afterEach(() => { delete (navigator as any).share })
  const labels = (el: Element) => Array.from(el.querySelectorAll("button")).map((b) => b.textContent)
  it("공유 창이 없는 PC에서는 주소 복사가 나옴(복사 단추를 꺼 두어도)", async () => {
    delete (navigator as any).share
    expect(labels((await mount(ShareLinks)).el)).toEqual(["주소 복사"])
    expect(labels((await mount(ShareLinks, { showCopy: false })).el)).toEqual(["주소 복사"])
  })
  it("공유 창이 있으면 공유 단추가 기기 공유 창을 엶", async () => {
    const share = vi.fn().mockResolvedValue(undefined); setProp(navigator, "share", share); document.title = "예시 가게"
    const m = await mount(ShareLinks, { shareMessage: "한번 보세요" }); expect(labels(m.el)).toEqual(["공유하기", "주소 복사"])
    await act(async () => { m.el.querySelector("button")!.click() }); expect(share).toHaveBeenCalledWith({ url: location.href, title: "예시 가게", text: "한번 보세요" })
    expect(labels((await mount(ShareLinks, { showCopy: false })).el)).toEqual(["공유하기"])
  })
  it("공유 창을 닫으면 아무 일 없음, 공유가 실패하면 주소 복사로", async () => {
    ;(window as any).isSecureContext = true; const w = vi.fn().mockResolvedValue(undefined); setProp(navigator, "clipboard", { writeText: w })
    setProp(navigator, "share", vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" })))
    const m = await mount(ShareLinks); await act(async () => { m.el.querySelector("button")!.click() }); await flush(); expect(w).not.toHaveBeenCalled()
    setProp(navigator, "share", vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "NotAllowedError" })))
    const m2 = await mount(ShareLinks); await act(async () => { m2.el.querySelector("button")!.click() }); await flush(); expect(w).toHaveBeenCalledWith(location.href); expect(m2.text()).toContain("주소를 복사했어요")
  })
  it("정한 주소 복사, 잘못된 주소는 지금 주소로", async () => {
    ;(window as any).isSecureContext = true; const w = vi.fn().mockResolvedValue(undefined); setProp(navigator, "clipboard", { writeText: w })
    const m = await mount(ShareLinks, { url: "https://example.com/menu" }); await act(async () => { m.el.querySelector("button")!.click() }); await flush(); expect(w).toHaveBeenCalledWith("https://example.com/menu")
    const m2 = await mount(ShareLinks, { url: "javascript:alert(1)" }); await act(async () => { m2.el.querySelector("button")!.click() }); await flush(); expect(w).toHaveBeenLastCalledWith(location.href)
  })
  it("복사가 막히면 주소 글자를 골라 둠", async () => {
    setProp(navigator, "clipboard", undefined); (document as any).execCommand = () => false
    const m = await mount(ShareLinks); await act(async () => { m.el.querySelector("button")!.click() }); await flush()
    expect(window.getSelection()!.toString()).toBe(location.href); expect(m.text()).toContain("직접 복사")
  })
  it("단추 44px, 편집 화면에서는 두 단추가 놓인 모습·타이머 없음", async () => {
    vi.clearAllTimers(); const m = await mount(ShareLinks, {}, "canvas"); expect(labels(m.el)).toEqual(["공유하기", "주소 복사"]); expect(vi.getTimerCount()).toBe(0)
    m.el.querySelectorAll("button").forEach((b) => { expect(b.style.minHeight).toBe("44px"); expect(b.style.minWidth).toBe("44px") })
  })
  it("비워도 깨지지 않음", async () => { const m = await mount(ShareLinks, emptied(ShareLinks)); expect(labels(m.el)).toEqual(["주소 복사"]) })
})

describe("공통", () => {
  it.each([[TextSize, "textColor", "color"], [TextSize, "activeTextColor", "activeColor"], [ThemeSwitch, "lightText", "lightBg"], [ThemeSwitch, "darkText", "darkBg"], [BackToTop, "textColor", "color"], [Seasonal, "buttonTextColor", "buttonColor"], [TableOfContents, "textColor", "color"], [TableOfContents, "activeTextColor", "activeColor"], [ShareLinks, "textColor", "color"], [ShareLinks, "buttonTextColor", "buttonColor"]] as any)("글자 대비 4.5 이상 %#", (Comp: any, fg: string, bg: string) => {
    expect(contrast(Comp.defaultProps[fg], Comp.defaultProps[bg])).toBeGreaterThanOrEqual(4.5)
  })
  it("막대·테두리 대비 3 이상", () => { expect(contrast(ReadProgress.defaultProps.color, ReadProgress.defaultProps.trackColor)).toBeGreaterThanOrEqual(3); expect(contrast(TextSize.defaultProps.lineColor, TextSize.defaultProps.color)).toBeGreaterThanOrEqual(3) })
  it("설정 칸 제목은 한국어, 글꼴 칸은 Font", () => {
    for (const C of [Seasonal, BackToTop, TextSize, ThemeSwitch, ReadProgress, TableOfContents, ShareLinks]) {
      const c = controls[C.name]; expect(c).toBeTruthy()
      for (const v of Object.values(c) as any[]) expect(v.title).toMatch(/[가-힣]/)
      for (const k of Object.keys(C.defaultProps)) expect(Object.keys(c)).toContain(k)
      if (c.font) expect(c.font.type).toBe("Font")
    }
  })
})
