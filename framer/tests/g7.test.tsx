import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { readFileSync } from "fs"
import { inflateSync } from "zlib"
import jsQR from "jsqr"
import { C, mount, tick, flush, contrast, emptied } from "./h"
import { controls } from "./framer-mock"
import QrCode from "../free/QrCode"
import SimpleTabs from "../free/SimpleTabs"
import ReadMore from "../free/ReadMore"
import HintTip from "../free/HintTip"
import PrintButton from "../free/PrintButton"
import RecentViews from "../free/RecentViews"

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] }); document.body.innerHTML = ""; localStorage.clear() })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })) })
const click = (el: Element) => act(async () => { (el as HTMLElement).click() })

// ───── 48 QR: 화면의 SVG와 받은 PNG를 jsQR로 다시 읽는다 ─────
function readSvg(svg: SVGElement) {
  const full = Number(svg.getAttribute("viewBox")!.split(" ")[2])
  const s = 4, w = full * s
  const px = new Uint8ClampedArray(w * w * 4).fill(255)
  const d = svg.querySelector("path")!.getAttribute("d")!
  for (const m of d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    const x = +m[1], y = +m[2]
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) { const i = ((y * s + dy) * w + x * s + dx) * 4; px[i] = px[i + 1] = px[i + 2] = 0 }
  }
  return jsQR(px, w, w)
}
function readPng(png: Uint8Array) {
  const dv = new DataView(png.buffer, png.byteOffset)
  expect(Array.from(png.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  let p = 8, w = 0, pal: number[] = [], idat: number[] = []
  while (p < png.length) {
    const len = dv.getUint32(p), type = String.fromCharCode(...png.slice(p + 4, p + 8)), data = png.slice(p + 8, p + 8 + len)
    if (type === "IHDR") { w = dv.getUint32(p + 8); expect(data[8]).toBe(1); expect(data[9]).toBe(3) }
    if (type === "PLTE") pal = Array.from(data)
    if (type === "IDAT") idat.push(...data)
    p += 12 + len
  }
  const raw = inflateSync(Buffer.from(idat)), rb = Math.ceil(w / 8)
  const px = new Uint8ClampedArray(w * w * 4)
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const idx = (raw[y * (rb + 1) + 1 + (x >> 3)] >> (7 - (x & 7))) & 1, i = (y * w + x) * 4
    px[i] = pal[idx * 3]; px[i + 1] = pal[idx * 3 + 1]; px[i + 2] = pal[idx * 3 + 2]; px[i + 3] = 255
  }
  return { w, pal, code: jsQR(px, w, w) }
}
const URLS = {
  짧은: "https://a.kr",
  한글: "https://예시.kr/메뉴?이름=김예시&메모=따뜻한 라떼",
  백자넘음: "https://example.com/shop/menu/coffee?category=hand-drip&origin=ethiopia-yirgacheffe&roast=light&size=large&utm_source=qr&utm_medium=print",
}
describe("48 QR 코드", () => {
  it.each(Object.entries(URLS))("%s 주소를 jsQR로 다시 읽으면 똑같이 나옴", async (_n, url) => {
    if (_n === "백자넘음") expect(url.length).toBeGreaterThan(100)
    const m = await mount(QrCode, { source: "custom", url })
    const r = readSvg(m.el.querySelector("svg")!)
    expect(r).not.toBeNull(); expect(r!.data).toBe(url); expect(r!.binaryData).toEqual(Array.from(new TextEncoder().encode(url)))
  })
  it("여러 길이(1~40판 중 여러 판, 여러 묶음)도 모두 읽힘", async () => {
    const seen = new Set<number>()
    for (const n of [14, 30, 60, 90, 130, 180, 250, 330, 420, 520, 650, 800, 1000, 1300, 1700, 2100, 2329]) {
      const url = ("https://x.kr/가" + "a1-B".repeat(800)).slice(0, n) // 바이트 수 = 글자 수 + 2 (마지막 2329글자 = 2331바이트, 40판 끝)
      const m = await mount(QrCode, { source: "custom", url })
      const svg = m.el.querySelector("svg")!
      const r = readSvg(svg); expect(r, "길이 " + n).not.toBeNull(); expect(r!.data).toBe(url); seen.add(r!.version)
      m.unmount(); document.body.innerHTML = ""
    }
    expect(seen.size).toBeGreaterThan(10); expect(Math.max(...seen)).toBe(40)
    expect((await mount(QrCode, { source: "custom", url: ("https://x.kr/가" + "a1-B".repeat(800)).slice(0, 2330) })).text()).toContain("너무 길어")
  })
  it("그림으로 받기: PNG를 다시 읽어도 주소가 같고, 정한 색이 들어감", async () => {
    const parts: any[] = []
    const Real = globalThis.Blob
    ;(globalThis as any).Blob = class { constructor(p: any[], o: any) { parts.push(p[0]); (this as any).type = o.type } }
    ;(URL as any).createObjectURL = vi.fn(() => "blob:qr"); (URL as any).revokeObjectURL = vi.fn()
    const aClick = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { expect(this.download).toBe("메뉴판.png"); expect(this.href).toBe("blob:qr") })
    try {
      for (const url of Object.values(URLS)) {
        parts.length = 0
        const m = await mount(QrCode, { source: "custom", url, fileName: "메뉴판", qrColor: "rgb(46, 139, 58)", qrBackground: "#FFF4B8" })
        await click(m.el.querySelector("button")!)
        const { w, pal, code } = readPng(parts[0])
        expect(w).toBeGreaterThanOrEqual(600); expect(pal).toEqual([255, 244, 184, 46, 139, 58]); expect(code!.data).toBe(url)
        m.unmount()
      }
      expect(aClick).toHaveBeenCalledTimes(3)
      await tick(11000); expect(URL.revokeObjectURL).toHaveBeenCalled()
    } finally { (globalThis as any).Blob = Real }
  })
  it("지금 페이지 주소: 그린 뒤 손님 브라우저 주소로 채움", async () => {
    history.pushState({}, "", "/menu?tab=커피")
    const m = await mount(QrCode)
    expect(readSvg(m.el.querySelector("svg")!)!.data).toBe(window.location.href)
    expect(m.el.querySelector("svg")!.getAttribute("aria-label")).toBe("QR 코드: " + window.location.href)
  })
  it("바깥 서버·라이브러리를 부르지 않음", () => {
    const src = readFileSync(C + "QrCode.tsx", "utf8")
    expect(src.match(/^import .* from "(.*)"/gm)!.map((l) => l.replace(/.*from /, ""))).toEqual(['"react"', '"framer"'])
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|<img|<script|api\.qrserver|chart\.googleapis|new Image/)
  })
  it("너무 긴 주소는 안내, 편집 화면은 견본 주소와 안내, 타이머 없음", async () => {
    expect((await mount(QrCode, { source: "custom", url: "x".repeat(3000) })).text()).toContain("너무 길어")
    vi.clearAllTimers(); document.body.innerHTML = ""
    const c = await mount(QrCode, {}, "canvas"); expect(c.text()).toContain("견본 주소"); expect(readSvg(c.el.querySelector("svg")!)!.data).toBe("https://example.com"); expect(vi.getTimerCount()).toBe(0)
    expect((await mount(QrCode, { qrColor: "#FFFFFF", qrBackground: "#24281C" }, "canvas")).text()).toContain("바탕보다 진해야")
  })
  it("받기 단추 44px·button, 크기는 폭에 맞춰 줄어듦", async () => {
    const m = await mount(QrCode, { source: "custom", url: URLS.짧은, size: 400 }); const b = m.el.querySelector("button")!
    expect(b.style.minHeight).toBe("44px"); expect(b.style.minWidth).toBe("44px"); const s = m.el.querySelector("svg")! as any
    expect(s.style.width).toBe("400px"); expect(s.style.maxWidth).toBe("100%")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => { expect((await mount(QrCode, emptied(QrCode))).el.innerHTML.length).toBeGreaterThan(10); expect((await mount(QrCode, emptied(QrCode), "canvas")).text()).toContain("주소를 넣어") })
})

// ───── 49 탭 ─────
describe("49 탭", () => {
  it("넣을 화면은 ComponentInstance 목록", () => { expect(controls.SimpleTabs.screens.type).toBe("Array"); expect(controls.SimpleTabs.screens.control.type).toBe("ComponentInstance") })
  it("tablist/tab/tabpanel, 연결한 화면이 순서대로 들어감", async () => {
    const m = await mount(SimpleTabs, { screens: [<div key="a">가 화면</div>, <div key="b">나 화면</div>] })
    const tabs = m.el.querySelectorAll('[role="tab"]'); expect(tabs.length).toBe(3); expect(m.el.querySelector('[role="tablist"]')).not.toBeNull()
    expect(tabs[0].getAttribute("aria-selected")).toBe("true"); expect(tabs[0].tagName).toBe("BUTTON")
    const panels = m.el.querySelectorAll('[role="tabpanel"]'); expect((panels[0] as HTMLElement).hidden).toBe(false); expect((panels[1] as HTMLElement).hidden).toBe(true)
    expect(panels[0].textContent).toBe("가 화면"); expect(panels[0].getAttribute("aria-labelledby")).toBe(tabs[0].id); expect(tabs[0].getAttribute("aria-controls")).toBe(panels[0].id)
    await click(tabs[1]); expect(tabs[1].getAttribute("aria-selected")).toBe("true"); expect((panels[1] as HTMLElement).hidden).toBe(false)
    expect(panels[2].textContent).toBe("준비 중이에요.")
  })
  it("화살표·Home·End 키로 옮기고 선택이 따라감", async () => {
    const m = await mount(SimpleTabs); const tabs = () => m.el.querySelectorAll('[role="tab"]')
    ;(tabs()[0] as HTMLElement).focus(); await key(tabs()[0], "ArrowRight"); expect(tabs()[1].getAttribute("aria-selected")).toBe("true"); expect(document.activeElement).toBe(tabs()[1])
    await key(tabs()[1], "ArrowLeft"); await key(tabs()[0], "ArrowLeft"); expect(document.activeElement).toBe(tabs()[2])
    await key(tabs()[2], "Home"); expect(document.activeElement).toBe(tabs()[0]); await key(tabs()[0], "End"); expect(tabs()[2].getAttribute("tabindex")).toBe("0"); expect(tabs()[0].getAttribute("tabindex")).toBe("-1")
  })
  it("폰에서 탭이 많으면 옆으로 밀림(줄바꿈 없이 가로 스크롤), 옮긴 탭이 보이게 밀어 줌", async () => {
    const sv = vi.fn(); (Element.prototype as any).scrollIntoView = sv
    const m = await mount(SimpleTabs, { titles: Array.from({ length: 12 }, (_, i) => `아주 긴 탭 이름 ${i + 1}`) })
    const list = m.el.querySelector('[role="tablist"]') as HTMLElement
    expect(list.style.overflowX).toBe("auto"); expect(list.style.flexWrap).toBe("nowrap"); expect(list.style.width).toBe("100%")
    const t = m.el.querySelectorAll('[role="tab"]') as NodeListOf<HTMLElement>; expect(t.length).toBe(12)
    expect(t[0].style.flexShrink).toBe("0"); expect(t[0].style.whiteSpace).toBe("nowrap"); expect(t[0].style.minHeight).toBe("44px"); expect(t[0].style.minWidth).toBe("44px")
    t[0].focus(); await key(t[0], "End"); expect(sv).toHaveBeenCalled(); expect(sv.mock.calls[0][0]).toMatchObject({ inline: "nearest" })
  })
  it("보이는 선택 표시·움직임 줄이기", async () => { const h = (await mount(SimpleTabs)).el.innerHTML; expect(h).toContain("focus-visible{outline:3px"); expect(h).toContain("prefers-reduced-motion") })
  it("비워도 깨지지 않음, 편집 화면 안내·타이머 없음", async () => {
    expect((await mount(SimpleTabs, emptied(SimpleTabs))).el.innerHTML).toBe("")
    vi.clearAllTimers(); expect((await mount(SimpleTabs, emptied(SimpleTabs), "canvas")).text()).toContain("탭 이름을 넣어"); expect((await mount(SimpleTabs, {}, "canvas")).text()).toContain("넣을 화면을"); expect(vi.getTimerCount()).toBe(0)
    expect((await mount(SimpleTabs, { titles: ["", "둘"] })).text()).toContain("탭 1")
  })
})

// ───── 50 펼쳐 보기 ─────
describe("50 펼쳐 보기", () => {
  // jsdom은 크기를 재지 않아, 글 길이로 줄 수를 흉내 낸다(한 줄 20자, 줄 높이 24px).
  let clampN = 3
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) { return Math.ceil((this.textContent || "").length / 20) * 24 })
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) { const all = Math.ceil((this.textContent || "").length / 20) * 24; return this.style.overflow === "hidden" ? Math.min(all, clampN * 24) : all })
  })
  it("글이 짧으면 단추가 안 나옴", async () => { clampN = 3; const m = await mount(ReadMore, { text: "짧은 글이에요." }); expect(m.el.querySelector("button")).toBeNull(); expect(m.text()).not.toContain("더 보기") })
  it("길면 '더 보기' → 펼치고 '접기' → 다시 줄임, aria-expanded", async () => {
    clampN = 3; const m = await mount(ReadMore); const p = m.el.querySelector("p")!; const b = () => m.el.querySelector("button")!
    expect(b().textContent).toBe("더 보기"); expect(b().getAttribute("aria-expanded")).toBe("false"); expect(b().getAttribute("aria-controls")).toBe(p.id); expect(p.style.overflow).toBe("hidden")
    await click(b()); expect(b().textContent).toBe("접기"); expect(b().getAttribute("aria-expanded")).toBe("true"); expect(p.style.overflow).toBe("")
    await click(b()); expect(b().textContent).toBe("더 보기"); expect(p.style.overflow).toBe("hidden")
    expect(b().style.minHeight).toBe("44px"); expect(b().style.minWidth).toBe("44px")
  })
  it("보일 줄 수가 글보다 많으면 단추 없음", async () => { clampN = 30; const m = await mount(ReadMore, { lines: 30 }); expect(m.el.querySelector("button")).toBeNull() })
  it("폭이 바뀌면 다시 잼(창 크기 바꿈)", async () => {
    clampN = 3; const m = await mount(ReadMore, { text: "가".repeat(60) }); expect(m.el.querySelector("button")).toBeNull()
    clampN = 2; await act(async () => { window.dispatchEvent(new Event("resize")) }); expect(m.el.querySelector("button")).not.toBeNull()
  })
  it("줄바꿈을 살리고, 비워도 깨지지 않음", async () => {
    clampN = 3; expect((await mount(ReadMore, { text: "가\n나" })).el.querySelector("p")!.style.whiteSpace).toBe("pre-wrap")
    expect((await mount(ReadMore, emptied(ReadMore))).el.innerHTML).toBe(""); vi.clearAllTimers(); expect((await mount(ReadMore, emptied(ReadMore), "canvas")).text()).toContain("긴 글을 넣어"); expect(vi.getTimerCount()).toBe(0)
  })
})

// ───── 51 떠오르는 설명 ─────
describe("51 떠오르는 설명", () => {
  let btnRect = { left: 100, top: 100, width: 44, height: 44 }
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.getAttribute("aria-expanded") !== null) { const r = btnRect; return { ...r, right: r.left + r.width, bottom: r.top + r.height, x: r.left, y: r.top, toJSON() {} } as any }
      if ((this as HTMLElement).id && this.id.startsWith("lbf-hint")) return { left: 0, top: 0, width: 280, height: 120, right: 280, bottom: 120, x: 0, y: 0, toJSON() {} } as any
      return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} } as any
    })
    Object.defineProperty(window, "innerWidth", { value: 320, configurable: true }); Object.defineProperty(window, "innerHeight", { value: 640, configurable: true })
  })
  const open = async (props: any = {}) => { const m = await mount(HintTip, props); const b = m.el.querySelector("button")!; await click(b); return { m, b, tip: () => m.el.querySelector('[id^="lbf-hint"]') as HTMLElement | null } }
  const inScreen = (t: HTMLElement) => { const l = parseFloat(t.style.left), w = parseFloat(t.style.width), top = parseFloat(t.style.top); expect(l).toBeGreaterThanOrEqual(8); expect(l + w).toBeLessThanOrEqual(312); expect(top).toBeGreaterThanOrEqual(8); expect(top + 120).toBeLessThanOrEqual(632) }
  it("눌러서(폰 탭) 열리고 설명이 보임, aria-expanded", async () => {
    const { b, tip } = await open(); expect(b.getAttribute("aria-expanded")).toBe("true"); expect(tip()!.textContent).toContain("뜨거운 물을"); expect(b.getAttribute("aria-controls")).toBe(tip()!.id); expect(tip()!.style.visibility).toBe("visible")
    await click(b); expect(b.getAttribute("aria-expanded")).toBe("false"); expect(tip()).toBeNull()
  })
  it.each([["오른쪽 끝", { left: 290, top: 200, width: 44, height: 44 }], ["왼쪽 끝", { left: -10, top: 200, width: 44, height: 44 }], ["아래 끝", { left: 140, top: 600, width: 44, height: 44 }], ["위 끝(위로 고름)", { left: 140, top: 4, width: 44, height: 44 }]])("320px 폰 %s에서도 화면 밖으로 안 나감", async (_n, r) => {
    btnRect = r as any; const { tip } = await open(_n.startsWith("위") ? { placement: "top" } : {}); const t = tip()!; expect(t.style.position).toBe("fixed"); inScreen(t)
    if (_n === "아래 끝") expect(t.getAttribute("data-side")).toBe("top"); if (_n.startsWith("위")) expect(t.getAttribute("data-side")).toBe("bottom")
  })
  it("넓은 화면에서는 최대 폭, 좁으면 화면 폭 - 16px", async () => {
    btnRect = { left: 100, top: 100, width: 44, height: 44 }; expect((await open({ maxWidth: 480 })).tip()!.style.width).toBe("304px")
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true }); document.body.innerHTML = ""; expect((await open()).tip()!.style.width).toBe("280px")
  })
  it("Esc로 닫히고 선택이 물음표로 돌아옴, 바깥을 누르면 닫힘, 안을 누르면 안 닫힘", async () => {
    const { b, tip } = await open(); await key(document.body, "Escape"); expect(tip()).toBeNull(); expect(document.activeElement).toBe(b)
    await click(b); await act(async () => { tip()!.dispatchEvent(new Event("pointerdown", { bubbles: true })) }); expect(tip()).not.toBeNull()
    await act(async () => { document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })) }); expect(tip()).toBeNull()
    await click(b); await click(tip()!.querySelector("button")!); expect(tip()).toBeNull(); expect(document.activeElement).toBe(b)
  })
  it("단추 44px·이름, 편집 화면에서는 안 뜨고 타이머 없음", async () => {
    const m = await mount(HintTip); const b = m.el.querySelector("button")!; expect(b.style.width).toBe("44px"); expect(b.style.height).toBe("44px"); expect(b.getAttribute("aria-label")).toBe("설명 보기")
    document.body.innerHTML = ""; vi.clearAllTimers(); const c = await mount(HintTip, {}, "canvas"); await click(c.el.querySelector("button")!); expect(c.el.querySelector('[id^="lbf-hint"]')).toBeNull(); expect(vi.getTimerCount()).toBe(0)
  })
  it("비워도 깨지지 않음", async () => { const m = await mount(HintTip, emptied(HintTip)); expect(m.el.querySelector("button")!.getAttribute("aria-label")).toBe("설명 보기"); await click(m.el.querySelector("button")!); expect(m.text()).toContain("설명 글이 아직"); expect((await mount(HintTip, emptied(HintTip), "canvas")).text()).toContain("설명 글을 넣어") })
})

// ───── 52 인쇄하기 ─────
describe("52 인쇄하기", () => {
  const css = (m: any) => m.el.querySelector("style")!.textContent as string
  it("인쇄 화면에서 단추와 메뉴가 빠짐(@media print 규칙)", async () => {
    const m = await mount(PrintButton, { hideNames: ["메뉴판 머리", "  "] }); const c = css(m)
    const rule = c.match(/@media print\{(.*?)\{display:none!important\}/)![1].split(",")
    expect(rule).toContain(".lbf-print"); expect(rule).toContain("nav"); expect(rule).toContain("header"); expect(rule).toContain("[role=navigation]"); expect(rule).toContain('[data-framer-name="메뉴판 머리"]'); expect(rule).not.toContain("footer")
    expect(m.el.querySelector(".lbf-print button")).not.toBeNull()
  })
  it("메뉴 빼기를 끄면 메뉴는 남고 단추만 빠짐, 맨 아래 빼기", async () => {
    const c = css(await mount(PrintButton, { hideMenu: false, hideFooter: true })); expect(c).not.toContain("nav"); expect(c).toContain(".lbf-print"); expect(c).toContain("footer")
  })
  it("레이어 이름에 이상한 글자가 있어도 CSS가 깨지지 않음", async () => { const c = css(await mount(PrintButton, { hideNames: ['a"]{}body{display:none}</style>'] })); expect(c).not.toContain("</style"); expect(c.match(/\{/g)!.length).toBe(c.match(/\}/g)!.length) })
  it("누르면 인쇄 창, 편집 화면에서는 안 열림", async () => {
    const pr = vi.fn(); (window as any).print = pr
    await click((await mount(PrintButton)).el.querySelector("button")!); expect(pr).toHaveBeenCalledTimes(1)
    vi.clearAllTimers(); await click((await mount(PrintButton, {}, "canvas")).el.querySelector("button")!); expect(pr).toHaveBeenCalledTimes(1); expect(vi.getTimerCount()).toBe(0)
  })
  it("인쇄가 안 되는 브라우저는 안내", async () => { (window as any).print = undefined; const m = await mount(PrintButton); await click(m.el.querySelector("button")!); expect(m.text()).toContain("브라우저 메뉴에서 인쇄") })
  it("단추 44px, 비워도 깨지지 않음", async () => { const b = (await mount(PrintButton)).el.querySelector("button")!; expect(b.style.minHeight).toBe("44px"); expect(b.style.minWidth).toBe("44px"); expect((await mount(PrintButton, emptied(PrintButton))).text()).toContain("인쇄하기") })
})

// ───── 53 최근에 본 것 ─────
describe("53 최근에 본 것", () => {
  const visit = async (path: string, name: string, props: any = {}) => { history.pushState({}, "", path); return mount(RecentViews, { itemName: name, ...props }) }
  const names = (m: any) => Array.from(m.el.querySelectorAll("li")).map((l: any) => l.textContent)
  it("본 상품이 최신순으로 4개, 지금 페이지는 빠짐", async () => {
    for (const [i, n] of ["가", "나", "다", "라", "마", "바"].entries()) await visit(`/p/${i}`, `상품 ${n}`)
    const m = await visit("/p/5", "상품 바"); expect(names(m)).toEqual(["상품 마", "상품 라", "상품 다", "상품 나"])
    expect(m.el.querySelector("li a")!.getAttribute("href")).toBe("/p/4")
    expect(names(await visit("/p/9", "새것", { count: 2 }))).toEqual(["상품 바", "상품 마"])
  })
  it("지우면 기록이 사라짐(다시 와도 없음, 같은 화면 다른 목록도)", async () => {
    await visit("/p/a", "상품 A"); await visit("/p/b", "상품 B")
    history.pushState({}, "", "/list"); const other = await mount(RecentViews, { record: false })
    const m = await mount(RecentViews, { record: false }); expect(names(m)).toEqual(["상품 B", "상품 A"])
    await click(m.el.querySelector("button")!); expect(localStorage.getItem("lb-recent-views")).toBeNull(); expect(m.el.querySelectorAll("li").length).toBe(0); expect(m.text()).toContain("아직 본 상품이 없어요"); expect(other.el.querySelectorAll("li").length).toBe(0)
    expect((await mount(RecentViews, { record: false })).el.querySelectorAll("li").length).toBe(0)
  })
  it("다른 곳에서 넣은 바깥 주소·이상한 값은 받지 않음", async () => {
    localStorage.setItem("lb-recent-views", JSON.stringify([{ link: "https://evil.example", name: "x" }, { link: "//evil.example", name: "y" }, { link: "javascript:alert(1)", name: "z" }, { link: "/ok", name: "좋음", image: "javascript:x" }, 5]))
    history.pushState({}, "", "/list"); const m = await mount(RecentViews, { record: false }); expect(names(m)).toEqual(["좋음"]); expect(m.el.querySelector("img")).toBeNull()
    localStorage.setItem("lb-recent-views", "{망가짐"); expect((await mount(RecentViews, { record: false })).text()).toContain("아직 본 상품이")
  })
  it("이름을 비우면 페이지 제목, 그림 칸", async () => { document.title = "라떼 · 예시 카페"; await visit("/p/l", "", { itemImage: { src: "https://framerusercontent.com/x.png" } }); const m = await visit("/p/z", "z"); expect(names(m)).toEqual(["라떼 · 예시 카페"]); expect(m.el.querySelector("img")!.getAttribute("src")).toBe("https://framerusercontent.com/x.png") })
  it("저장이 막혀도 깨지지 않음", async () => { vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked") }); vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked") }); expect((await visit("/p/a", "A")).text()).toContain("아직 본 상품이") })
  it("편집 화면은 기록하지 않고 견본 카드만, 타이머 없음", async () => { vi.clearAllTimers(); const m = await mount(RecentViews, {}, "canvas"); expect(localStorage.getItem("lb-recent-views")).toBeNull(); expect(m.el.querySelectorAll("li").length).toBe(4); expect(vi.getTimerCount()).toBe(0) })
  it("'이 기기에만 저장돼요', 단추·링크 44px, 비워도 깨지지 않음", async () => {
    await visit("/p/a", "A"); const m = await visit("/p/b", "B"); expect(m.text()).toContain("이 기기에만 저장돼요"); const b = m.el.querySelector("button")!; expect(b.style.minHeight).toBe("44px"); expect((m.el.querySelector("li a") as HTMLElement).style.minHeight).toBe("44px")
    expect((await mount(RecentViews, emptied(RecentViews))).el.innerHTML).toBe(""); expect((await mount(RecentViews, emptied(RecentViews), "canvas")).text()).toContain("기록만")
  })
})

describe("기본 색 대비 4.5 이상", () => {
  it.each([[QrCode, "textColor", "color"], [QrCode, "buttonTextColor", "buttonColor"], [QrCode, "qrColor", "qrBackground"], [SimpleTabs, "textColor", "color"], [SimpleTabs, "textColor", "tabColor"], [SimpleTabs, "activeTextColor", "activeTabColor"], [ReadMore, "textColor", "color"], [ReadMore, "buttonTextColor", "color"], [HintTip, "textColor", null], [HintTip, "iconColor", null], [HintTip, "tipTextColor", "tipColor"], [PrintButton, "textColor", "color"], [RecentViews, "textColor", "color"], [RecentViews, "textColor", "cardColor"], [RecentViews, "buttonTextColor", "buttonColor"]] as any)("%#", (Comp: any, fg: string, bg: string | null) => {
    expect(contrast(Comp.defaultProps[fg], bg ? Comp.defaultProps[bg] : "#FFFFFF")).toBeGreaterThanOrEqual(4.5)
  })
})
