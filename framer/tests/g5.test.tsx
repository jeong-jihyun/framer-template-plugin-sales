import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { kst, mount, tick, flush, contrast, emptied } from "./h"
import AddCalendar from "../free/AddCalendar"
import ContactGuide from "../free/ContactGuide"
import CountDown from "../free/CountDown"
import CouponCopy from "../free/CouponCopy"
import EventCalendar from "../free/EventCalendar"
import LuckyWheel from "../free/LuckyWheel"
import StampCard from "../free/StampCard"
// 처음 값이 비어 있어(지난 예시 날짜 금지) 시험에는 예시 날짜·행사를 넣은 판을 쓴다.
const AddCalendarEx: any = (p: any) => <AddCalendar {...p} />
AddCalendarEx.defaultProps = { ...(AddCalendar as any).defaultProps, start: "2026-12-24 18:00", end: "2026-12-24 20:00" }
const EV_EX = [{ date: "2026-12-24", title: "예시 행사", text: "행사 내용을 적어 주세요." }, { date: "2026-12-31", title: "예시 행사 2", text: "" }]
const EventCalendarEx: any = (p: any) => <EventCalendar {...p} />
EventCalendarEx.defaultProps = { ...(EventCalendar as any).defaultProps, events: EV_EX }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] })
  document.body.innerHTML = ""
  localStorage.clear()
  ;(window as any).matchMedia = (q: string) => ({ matches: false, media: q })
})
afterEach(() => vi.useRealTimers())
const at = (s: string) => vi.setSystemTime(kst(s))
const reduceMotion = () => ((window as any).matchMedia = (q: string) => ({ matches: /reduce/.test(q), media: q }))
const click = (el: Element) => act(async () => { (el as HTMLElement).click() })
async function typeInto(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => { set.call(input, value); input.dispatchEvent(new Event("input", { bubbles: true })) })
}

// ---------------------------------------------------------------- 34
describe("34 일정에 넣기", () => {
  const icsOf = (el: HTMLElement) => {
    const a = [...el.querySelectorAll("a")].find((x) => (x.getAttribute("href") || "").startsWith("data:text/calendar"))!
    return { a, ics: decodeURIComponent(a.getAttribute("href")!.replace("data:text/calendar;charset=utf-8,", "")) }
  }
  // 파일 글자에서 꺼낸 세계 표준시(Z)를 한국 시간 글자로 되돌린다
  const zToKst = (z: string) => { const m = z.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)!; const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 9 * 3600000; return new Date(t).toISOString().slice(0, 16).replace("T", " ") }
  const field = (ics: string, name: string) => ics.split("\r\n").find((l) => l.startsWith(name))!.split(":").slice(1).join(":")

  it("뉴욕 시간대 기기에서도 .ics 시간이 한국 시간으로 맞다 (파일 글자 직접 검사)", async () => {
    expect(process.env.TZ).toBe("America/New_York")
    at("2026-12-15T10:00")
    const { ics } = icsOf((await mount(AddCalendarEx)).el)
    expect(ics).toContain("\r\nDTSTART:20261224T090000Z\r\n") // 한국 18:00 = 세계 표준시 09:00
    expect(ics).toContain("\r\nDTEND:20261224T110000Z\r\n") // 한국 20:00
    expect(zToKst(field(ics, "DTSTART:"))).toBe("2026-12-24 18:00")
    expect(zToKst(field(ics, "DTEND:"))).toBe("2026-12-24 20:00")
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true)
    expect(ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n")).toBe(true)
    expect(ics).toContain("SUMMARY:행사 이름")
    expect(ics).toContain("LOCATION:예시시 예시구 예시로 12")
  })
  it("한국 아침 7시 행사는 세계 표준시 전날 22시로 적힌다(날짜가 바뀌는 경우)", async () => {
    at("2026-12-15T10:00")
    const { ics } = icsOf((await mount(AddCalendarEx, { start: "2026-12-25 07:00", end: "2026-12-25 08:30" })).el)
    expect(field(ics, "DTSTART:")).toBe("20261224T220000Z")
    expect(zToKst(field(ics, "DTEND:"))).toBe("2026-12-25 08:30")
  })
  it("끝을 비우면 1시간, 끝이 시작보다 이르면 1시간 + 편집 화면 안내", async () => {
    at("2026-12-15T10:00")
    expect(field(icsOf((await mount(AddCalendarEx, { end: "" })).el).ics, "DTEND:")).toBe("20261224T100000Z")
    expect(field(icsOf((await mount(AddCalendarEx, { end: "2026-12-24 17:00" })).el).ics, "DTEND:")).toBe("20261224T100000Z")
    expect((await mount(AddCalendarEx, { end: "2026-12-24 17:00" }, "canvas")).text()).toContain("끝나는 때를 시작보다 뒤로")
  })
  it("하루 종일 행사는 한국 날짜로 적고 끝 날짜를 포함한다", async () => {
    at("2026-12-15T10:00")
    const m = await mount(AddCalendarEx, { start: "2026-12-24", end: "2026-12-25" })
    const { ics } = icsOf(m.el)
    expect(ics).toContain("DTSTART;VALUE=DATE:20261224\r\n")
    expect(ics).toContain("DTEND;VALUE=DATE:20261226\r\n")
    expect(m.text()).toContain("2026년 12월 24일 (목) ~ 2026년 12월 25일 (금)")
    const g = new URL(m.el.querySelector('a[href^="https://calendar.google.com"]')!.getAttribute("href")!)
    expect(g.searchParams.get("dates")).toBe("20261224/20261226")
  })
  it("구글 달력 주소도 같은 순간·한국 시간대", async () => {
    at("2026-12-15T10:00")
    const a = (await mount(AddCalendarEx, { details: "준비물: 없음" })).el.querySelector('a[href^="https://calendar.google.com"]')!
    const u = new URL(a.getAttribute("href")!)
    expect(u.searchParams.get("dates")).toBe("20261224T090000Z/20261224T110000Z")
    expect(u.searchParams.get("ctz")).toBe("Asia/Seoul")
    expect(u.searchParams.get("text")).toBe("행사 이름")
    expect(u.searchParams.get("details")).toBe("준비물: 없음")
    expect(a.getAttribute("target")).toBe("_blank")
    expect(a.getAttribute("rel")).toContain("noopener")
  })
  it("화면에 한국 시간으로 보인다", async () => {
    at("2026-12-15T10:00"); expect((await mount(AddCalendarEx)).text()).toContain("2026년 12월 24일 (목) 오후 6시 ~ 오후 8시 · 한국 시간")
  })
  it("특별한 글자 막기, 긴 한글 줄은 75바이트로 접기, DTSTAMP는 지금", async () => {
    at("2026-12-15T10:00")
    const long = "가나다라마바사아자차카타파하".repeat(8)
    const { ics, a } = icsOf((await mount(AddCalendarEx, { title: "송년회, 1부; 2부", details: long + "\n둘째 줄\\끝" })).el)
    expect(ics).toContain("SUMMARY:송년회\\, 1부\\; 2부")
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    const unfolded = ics.replace(/\r\n /g, "")
    expect(unfolded).toContain("DESCRIPTION:" + long + "\\n둘째 줄\\\\끝")
    expect(field(ics, "DTSTAMP:")).toBe("20261215T010000Z")
    expect(a.getAttribute("download")).toBe("event.ics")
    expect(icsOf((await mount(AddCalendarEx, { fileName: "year/end.ics" })).el).a.getAttribute("download")).toBe("yearend.ics")
  })
  it("잘못 적은 시작은 버튼 없이 안내", async () => {
    at("2026-12-15T10:00")
    const m = await mount(AddCalendarEx, { start: "12월 24일 6시" }); expect(m.el.innerHTML).toBe(""); expect((await mount(AddCalendarEx, { start: "12월 24일 6시" }, "canvas")).text()).toContain("가게에 물어봐")
    expect((await mount(AddCalendarEx, { start: "2026-02-30 10:00" })).el.querySelectorAll("a").length).toBe(0)
    expect((await mount(AddCalendarEx, { start: "2026-12-24 6시" }, "canvas")).text()).toContain("2026-12-24 18:00처럼")
  })
  it("누르는 것은 a(href)이고 48px, 편집 화면에서는 눌러도 움직이지 않음", async () => {
    at("2026-12-15T10:00")
    const links = [...(await mount(AddCalendarEx)).el.querySelectorAll("a")]
    expect(links.length).toBe(2); for (const a of links) { expect(a.getAttribute("href")).toBeTruthy(); expect(a.style.minHeight).toBe("48px") }
    const c = (await mount(AddCalendarEx, {}, "canvas")).el.querySelector("a")!; const ev = new MouseEvent("click", { bubbles: true, cancelable: true }); await act(async () => { c.dispatchEvent(ev) }); expect(ev.defaultPrevented).toBe(true)
    document.body.innerHTML = ""; vi.clearAllTimers(); at("2026-12-15T10:00"); await mount(AddCalendarEx, {}, "canvas"); expect(vi.getTimerCount()).toBe(0)
  })
  it("버튼 글을 비우면 그 버튼만 숨김, 칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-15T10:00")
    expect((await mount(AddCalendarEx, { googleText: "" })).el.querySelectorAll("a").length).toBe(1)
    expect((await mount(AddCalendar, emptied(AddCalendar))).el.innerHTML).toBe("")
    expect((await mount(AddCalendar, emptied(AddCalendar), "canvas")).text()).toContain("행사 제목을 넣어")
  })
})

// ---------------------------------------------------------------- 35
describe("35 문의 전 안내", () => {
  const order = (el: HTMLElement) => [...el.querySelectorAll("li")].map((li) => li.querySelector("strong")!.textContent)
  it("지금 되는 방법이 맨 위로 온다 (한국 시간)", async () => {
    at("2026-12-14T20:00") // 월요일 저녁: 전화 끝, 카카오톡 됨, 방문은 월요일 쉼
    const m = await mount(ContactGuide)
    expect(order(m.el)).toEqual(["카카오톡", "전화", "방문"])
    expect(m.el.querySelector("li")!.textContent).toContain("지금 돼요")
    expect(m.el.querySelectorAll("li")[1].textContent).toContain("지금은 안 돼요")
  })
  it("같이 되는 방법끼리는 가게가 적은 차례", async () => {
    at("2026-12-19T12:00"); expect(order((await mount(ContactGuide)).el)).toEqual(["카카오톡", "방문", "전화"]) // 토요일 낮
    at("2026-12-15T10:00"); expect(order((await mount(ContactGuide)).el)).toEqual(["전화", "카카오톡", "방문"]) // 화요일 오전 모두 됨
  })
  it("뉴욕 기기 날짜와 상관없이 한국 시간", async () => {
    at("2026-12-15T09:30") // 뉴욕은 월요일 밤 19:30, 한국은 화요일 오전
    expect(order((await mount(ContactGuide)).el)[0]).toBe("전화")
  })
  it("밤 12시를 넘기는 받는 시간", async () => {
    const methods = [{ name: "메일", reply: "", days: "", hours: "09:00-18:00" }, { name: "야간 전화", reply: "", days: "월", hours: "20:00-02:00" }]
    at("2026-12-15T01:00"); expect(order((await mount(ContactGuide, { methods })).el)[0]).toBe("야간 전화")
    at("2026-12-15T02:00"); expect(order((await mount(ContactGuide, { methods })).el)[0]).toBe("메일")
  })
  it("시간이 지나면 차례가 바뀜, 편집 화면에서는 타이머 없음", async () => {
    at("2026-12-15T17:59"); const m = await mount(ContactGuide); expect(order(m.el)[0]).toBe("전화"); await tick(90000); expect(order(m.el)[0]).toBe("카카오톡")
    document.body.innerHTML = ""; vi.clearAllTimers(); at("2026-12-15T10:00"); await mount(ContactGuide, {}, "canvas"); expect(vi.getTimerCount()).toBe(0)
  })
  it("받는 시간·답하는 시간·버튼", async () => {
    at("2026-12-15T10:00"); const m = await mount(ContactGuide)
    expect(m.text()).toContain("받는 시간 월화수목금 오전 9시 ~ 오후 6시"); expect(m.text()).toContain("받는 시간 오전 9시 ~ 오후 10시"); expect(m.text()).toContain("받는 시간에는 바로 받아요.")
    const a = m.el.querySelector("a")!; expect(a.getAttribute("href")).toBe("tel:010-0000-0000"); expect(a.style.minHeight).toBe("44px"); expect(a.textContent).toBe("전화 걸기")
    expect((await mount(ContactGuide, { methods: [{ name: "x", action: "열기", link: "javascript:alert(1)" }] })).el.querySelector("a")).toBeNull()
  })
  it("잘못 적은 시간은 편집 화면에 안내", async () => {
    at("2026-12-15T10:00"); expect((await mount(ContactGuide, { methods: [{ name: "전화", hours: "9시-6시" }] }, "canvas")).text()).toContain("전화의 받는 시간을")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-15T10:00"); expect((await mount(ContactGuide, emptied(ContactGuide))).el.innerHTML.length).toBeGreaterThan(10)
    expect((await mount(ContactGuide, emptied(ContactGuide), "canvas")).text()).toContain("문의 방법을 넣어")
  })
})

// ---------------------------------------------------------------- 36
describe("36 남은 날 세기", () => {
  const label = (el: HTMLElement) => el.querySelector('[role="timer"]')!.getAttribute("aria-label")
  it("끝나는 때까지 남은 날과 시간 (한국 시간)", async () => {
    at("2026-12-15T14:00"); const m = await mount(CountDown, { endAt: "2026-12-20 18:00" })
    expect(label(m.el)).toBe("5일 4시간 0분 0초"); expect(m.text()).toContain("행사까지 남은 시간")
    await tick(1000); expect(label(m.el)).toBe("5일 3시간 59분 59초")
  })
  it("새로고침해도 시간이 다시 늘지 않는다", async () => {
    at("2026-12-15T14:00"); const a = await mount(CountDown, { endAt: "2026-12-20 18:00" }); const first = label(a.el)
    await a.unmount(); document.body.innerHTML = ""
    vi.setSystemTime(kst("2026-12-15T14:10")) // 10분 뒤 새로 연다
    const b = await mount(CountDown, { endAt: "2026-12-20 18:00" })
    expect(first).toBe("5일 4시간 0분 0초"); expect(label(b.el)).toBe("5일 3시간 50분 0초")
    await b.unmount(); document.body.innerHTML = ""; localStorage.clear()
    const c = await mount(CountDown, { endAt: "2026-12-20 18:00" }); expect(label(c.el)).toBe("5일 3시간 50분 0초") // 저장을 지워도 같다
  })
  it("끝나면 끝난 뒤 글", async () => {
    at("2026-12-20T17:59"); const m = await mount(CountDown, { endAt: "2026-12-20 18:00" }); expect(label(m.el)).toBe("0일 0시간 1분 0초")
    await tick(61000); expect(m.text()).toContain("행사가 끝났어요"); expect(m.el.querySelector('[role="timer"]')).toBeNull()
  })
  it("날짜만 적으면 그날 밤 12시까지, 초를 숨기면 분을 올려 셈", async () => {
    at("2026-12-20T23:00"); expect(label((await mount(CountDown, { endAt: "2026-12-20" })).el)).toBe("0일 1시간 0분 0초")
    at("2026-12-20T23:58:30".slice(0, 16)); vi.setSystemTime(new Date(kst("2026-12-20T23:58").getTime() + 30000))
    expect(label((await mount(CountDown, { endAt: "2026-12-20", showSeconds: false })).el)).toBe("0일 0시간 2분")
  })
  it("끝나는 때가 비면 게시 화면에는 안 보이고 편집 화면에 안내(지어낸 마감 없음)", async () => {
    at("2026-12-15T14:00"); expect(CountDown.defaultProps.endAt).toBe("")
    expect((await mount(CountDown)).el.innerHTML).toBe("")
    expect((await mount(CountDown, {}, "canvas")).text()).toContain("실제 행사가 끝나는 때를 넣어")
    expect((await mount(CountDown, { endAt: "12월 20일" }, "canvas")).text()).toContain("2026-12-31 23:59처럼")
  })
  it("편집 화면에서는 타이머 없음", async () => {
    vi.clearAllTimers(); at("2026-12-15T14:00"); const m = await mount(CountDown, { endAt: "2026-12-20 18:00" }, "canvas"); expect(vi.getTimerCount()).toBe(0); expect(label(m.el)).toBe("5일 4시간 0분 0초")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-15T14:00"); expect((await mount(CountDown, emptied(CountDown))).el.innerHTML).toBe(""); expect((await mount(CountDown, emptied(CountDown), "canvas")).text()).toContain("넣어 주세요")
    expect((await mount(CountDown, { ...emptied(CountDown), endAt: "2026-12-20 18:00" })).el.querySelector('[role="timer"]')).not.toBeNull()
  })
})

// ---------------------------------------------------------------- 37
describe("37 쿠폰 번호 복사", () => {
  beforeEach(() => { (window as any).isSecureContext = true })
  it("누르면 번호가 복사된다", async () => {
    at("2026-12-15T10:00"); const w = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: w }, configurable: true })
    const m = await mount(CouponCopy, { code: "WINTER-2026", benefit: "1,000원 할인" }); const b = m.el.querySelector("button")!
    expect(b.textContent).toContain("WINTER-2026"); await click(b); await flush()
    expect(w).toHaveBeenCalledWith("WINTER-2026"); expect(m.el.querySelector('[role="status"]')!.textContent).toContain("복사했어요")
  })
  it("기한이 지나면 누를 수 없고 까닭이 보인다 (한국 날짜)", async () => {
    at("2026-12-15T00:30") // 뉴욕은 아직 14일
    const w = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: w }, configurable: true })
    const m = await mount(CouponCopy, { endDate: "2026-12-14" }); const b = m.el.querySelector("button")!
    expect(b.disabled).toBe(true); expect(m.text()).toContain("2026년 12월 14일에 끝난 쿠폰이라 쓸 수 없어요.")
    const why = document.getElementById(b.getAttribute("aria-describedby")!)!; expect(why.textContent).toContain("쓸 수 없어요")
    await click(b); await flush(); expect(w).not.toHaveBeenCalled()
  })
  it("끝나는 날 밤 12시까지 쓰고, 지나면 저절로 막힘", async () => {
    at("2026-12-14T23:59"); const m = await mount(CouponCopy, { endDate: "2026-12-14" }); const b = m.el.querySelector("button")!
    expect(b.disabled).toBe(false); expect(m.text()).toContain("2026년 12월 14일까지 쓸 수 있어요")
    await tick(61000); expect(m.el.querySelector("button")!.disabled).toBe(true)
  })
  it("기한을 비우면 늘 쓸 수 있음(지어낸 마감 없음)", async () => { at("2030-01-01T10:00"); expect(CouponCopy.defaultProps.endDate).toBe(""); expect((await mount(CouponCopy)).el.querySelector("button")!.disabled).toBe(false) })
  it("복사가 막히면 번호를 골라 줌", async () => {
    at("2026-12-15T10:00"); Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }); (document as any).execCommand = () => false
    const m = await mount(CouponCopy); const b = m.el.querySelector("button")!; b.focus(); await click(b); await flush()
    expect(window.getSelection()!.toString()).toBe("COUPON-0000"); expect(document.activeElement).toBe(b)
  })
  it("button이고 56px, 편집 화면 타이머 없음, 지난 쿠폰 안내", async () => {
    at("2026-12-15T10:00"); const b = (await mount(CouponCopy)).el.querySelector("button")!; expect(b.getAttribute("type")).toBe("button"); expect(b.style.minHeight).toBe("56px")
    document.body.innerHTML = ""; vi.clearAllTimers(); at("2026-12-15T10:00"); const c = await mount(CouponCopy, { endDate: "2026-12-01" }, "canvas"); expect(vi.getTimerCount()).toBe(0); expect(c.text()).toContain("손님은 누를 수 없어요")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => { at("2026-12-15T10:00"); expect((await mount(CouponCopy, emptied(CouponCopy))).text()).toContain("가게에 물어봐"); expect((await mount(CouponCopy, emptied(CouponCopy), "canvas")).text()).toContain("쿠폰 번호를 넣어") })
})

// ---------------------------------------------------------------- 38
describe("38 행사 달력", () => {
  const rect = HTMLElement.prototype.getBoundingClientRect
  let width = 0
  let observers: any[] = []
  beforeEach(() => {
    width = 0; observers = []
    HTMLElement.prototype.getBoundingClientRect = function () { return { width, height: 100, top: 0, left: 0, right: width, bottom: 100, x: 0, y: 0, toJSON() {} } as any }
    ;(globalThis as any).ResizeObserver = class { cb: any; constructor(cb: any) { this.cb = cb; observers.push(this) } observe() {} disconnect() {} }
  })
  afterEach(() => { HTMLElement.prototype.getBoundingClientRect = rect; delete (globalThis as any).ResizeObserver })

  it("폰(좁은 폭)에서는 목록으로 바뀐다", async () => {
    width = 360; at("2026-12-15T10:00"); const m = await mount(EventCalendarEx)
    expect(m.el.querySelector("[data-view]")!.getAttribute("data-view")).toBe("list"); expect(m.el.querySelector("table")).toBeNull()
    const items = m.el.querySelectorAll("ol > li"); expect(items.length).toBe(2)
    expect(items[0].textContent).toContain("12월 24일 (목)"); expect(items[0].textContent).toContain("예시 행사"); expect(items[0].textContent).toContain("행사 내용을 적어 주세요.")
  })
  it("넓은 폭에서는 한 달 달력에 점, 날을 누르면 내용", async () => {
    width = 800; at("2026-12-15T10:00"); const m = await mount(EventCalendarEx)
    expect(m.el.querySelector("[data-view]")!.getAttribute("data-view")).toBe("grid"); expect(m.text()).toContain("2026년 12월")
    const btns = [...m.el.querySelectorAll("td button")] as HTMLButtonElement[]; expect(btns.length).toBe(2)
    expect(btns[0].getAttribute("aria-label")).toBe("12월 24일 (목), 행사 1개: 예시 행사"); expect(btns[0].getAttribute("aria-pressed")).toBe("true")
    expect(btns[0].querySelectorAll('span[aria-hidden="true"] > span').length).toBe(1) // 점
    expect(m.el.querySelectorAll("tbody td").length % 7).toBe(0)
    await click(btns[1]); expect(m.text()).toContain("12월 31일 (목)예시 행사 2"); expect(btns[1].getAttribute("aria-pressed")).toBe("true")
    expect(btns[0].style.minWidth).toBe("44px"); expect(btns[0].style.minHeight).toBe("52px")
  })
  it("폭이 바뀌면 달력↔목록이 바뀐다", async () => {
    width = 800; at("2026-12-15T10:00"); const m = await mount(EventCalendarEx); expect(m.el.querySelector("table")).not.toBeNull()
    width = 390; await act(async () => observers.forEach((o) => o.cb([]))); expect(m.el.querySelector("table")).toBeNull()
    width = 700; await act(async () => observers.forEach((o) => o.cb([]))); expect(m.el.querySelector("table")).not.toBeNull()
    expect((await mount(EventCalendarEx, { listBelow: 900 })).el.querySelector("table")).toBeNull()
  })
  it("오늘이 한국 날짜로 표시", async () => {
    width = 800; at("2026-12-15T08:00") // 뉴욕은 14일
    const m = await mount(EventCalendarEx); const cur = m.el.querySelectorAll('[aria-current="date"]'); expect(cur.length).toBe(1); expect(cur[0].textContent).toBe("15")
    width = 360; const l = await mount(EventCalendarEx, { events: [{ date: "2026-12-15", title: "오늘 행사" }] }); expect(l.el.querySelector('[aria-current="date"]')!.textContent).toContain("12월 15일 (화) · 오늘")
  })
  it("달 넘기기, 행사 없는 달 안내, 해 넘김", async () => {
    width = 360; at("2026-12-15T10:00"); const m = await mount(EventCalendarEx)
    const [prev, next] = [...m.el.querySelectorAll("button")] as HTMLButtonElement[]
    expect(prev.getAttribute("aria-label")).toBe("지난달"); expect(prev.style.width).toBe("44px"); expect(next.style.height).toBe("44px")
    await click(next); expect(m.text()).toContain("2027년 1월"); expect(m.text()).toContain("이 달에는 행사가 없어요.")
    await click(prev); await click(prev); expect(m.text()).toContain("2026년 11월")
  })
  it("같은 날 여러 행사, 잘못 적은 날짜는 편집 화면 안내", async () => {
    width = 800; at("2026-12-15T10:00")
    const ev = [{ date: "2026-12-20", title: "가" }, { date: "2026-12-20", title: "나" }, { date: "12월 3일", title: "다" }]
    const m = await mount(EventCalendarEx, { events: ev }); expect(m.el.querySelector("td button")!.getAttribute("aria-label")).toBe("12월 20일 (일), 행사 2개: 가, 나")
    expect((await mount(EventCalendarEx, { events: ev }, "canvas")).text()).toContain("다의 날짜를 2026-12-24처럼")
  })
  it("편집 화면 타이머 없음, 칸을 모두 비워도 깨지지 않음", async () => {
    vi.clearAllTimers(); at("2026-12-15T10:00"); await mount(EventCalendarEx, {}, "canvas"); expect(vi.getTimerCount()).toBe(0)
    expect((await mount(EventCalendar, emptied(EventCalendar))).text()).toContain("2026년 12월")
    expect((await mount(EventCalendar, emptied(EventCalendar), "canvas")).text()).toContain("실제 행사")
  })
})

// ---------------------------------------------------------------- 39
describe("39 뽑기 원판", () => {
  const shown = (el: HTMLElement) => [...el.querySelectorAll("[data-odds] li")].map((li) => ({ label: li.children[1].textContent!, pct: parseFloat(li.querySelector("[data-percent]")!.textContent!) }))
  async function spinOnce(props: any) {
    const m = await mount(LuckyWheel, props)
    await click(m.el.querySelector("button")!)
    const t = m.el.querySelector('[role="status"]')!.textContent!
    await m.unmount(); document.body.innerHTML = ""; localStorage.clear()
    return t.replace(/^결과: /, "").replace("이 화면을 가게에 보여 주세요.", "")
  }
  async function drawMany(props: any, n: number) {
    const counts: Record<string, number> = {}
    for (let i = 0; i < n; i++) { const r = await spinOnce(props); counts[r] = (counts[r] || 0) + 1 }
    return counts
  }

  it("확률이 화면에 적혀 있다", async () => {
    at("2026-12-15T10:00"); const m = await mount(LuckyWheel)
    expect(shown(m.el)).toEqual([{ label: "다음 기회에", pct: 50 }, { label: "작은 선물", pct: 30 }, { label: "음료 할인", pct: 20 }])
    expect(m.text()).toContain("뽑힐 확률")
    expect(shown((await mount(LuckyWheel, { prizes: [{ label: "a", weight: 1 }, { label: "b", weight: 1 }, { label: "c", weight: 1 }] })).el).map((x) => x.pct)).toEqual([33.3, 33.3, 33.3])
    expect(shown((await mount(LuckyWheel, { prizes: [{ label: "a", weight: 5 }, { label: "빠짐", weight: 0 }, { label: "", weight: 9 }] })).el)).toEqual([{ label: "a", pct: 100 }])
  })
  it("고르게 나눈 수로 1000번: 실제로 뽑힌 비율이 화면의 확률과 똑같다", async () => {
    at("2026-12-15T10:00"); reduceMotion()
    const N = 1000; let i = 0; const spy = vi.spyOn(Math, "random").mockImplementation(() => (i++ + 0.5) / N)
    try {
      const counts = await drawMany({}, N)
      const m = await mount(LuckyWheel)
      for (const s of shown(m.el)) expect((counts[s.label] / N) * 100).toBe(s.pct)
    } finally { spy.mockRestore() }
  }, 60000)
  it("합이 100이 아닐 때도 같다 (비율 2:1:1, 400번)", async () => {
    at("2026-12-15T10:00"); reduceMotion()
    const props = { prizes: [{ label: "가", weight: 2 }, { label: "나", weight: 1 }, { label: "다", weight: 1 }] }
    const N = 400; let i = 0; const spy = vi.spyOn(Math, "random").mockImplementation(() => (i++ + 0.5) / N)
    try {
      const counts = await drawMany(props, N); const m = await mount(LuckyWheel, props)
      expect(shown(m.el).map((x) => x.pct)).toEqual([50, 25, 25])
      for (const s of shown(m.el)) expect((counts[s.label] / N) * 100).toBe(s.pct)
    } finally { spy.mockRestore() }
  }, 60000)
  it("진짜 난수로 3000번: 비율 70/25/5가 오차 범위(±3%p) 안", async () => {
    at("2026-12-15T10:00"); reduceMotion()
    const props = { prizes: [{ label: "꽝", weight: 70 }, { label: "사탕", weight: 25 }, { label: "음료", weight: 5 }] }
    const N = 3000; const counts = await drawMany(props, N); const m = await mount(LuckyWheel, props)
    for (const s of shown(m.el)) expect(Math.abs((counts[s.label] / N) * 100 - s.pct)).toBeLessThan(3)
    expect(Object.keys(counts).sort()).toEqual(["꽝", "사탕", "음료"])
  }, 120000)
  it("원판 칸의 크기도 확률대로(그림이 확률을 속이지 않음)", async () => {
    at("2026-12-15T10:00"); const paths = [...(await mount(LuckyWheel)).el.querySelectorAll("svg path")].slice(0, 3).map((p) => p.getAttribute("d")!)
    // 50% 칸은 180도: 시작점(0,-96)과 끝점(0,96)
    expect(paths[0]).toContain("M0 0 L0.000 -96.000 A96 96 0 0 1 0.000 96.000 Z")
  })
  it("하루 한 번 (한국 날짜), 다시 와도 결과가 남음", async () => {
    reduceMotion(); at("2026-12-15T23:50")
    const a = await mount(LuckyWheel); await click(a.el.querySelector("button")!); const res = a.el.querySelector('[role="status"]')!.textContent
    expect(res).toMatch(/^결과: /); expect(a.el.querySelector("button")!.disabled).toBe(true); expect(a.el.querySelector("button")!.textContent).toBe("오늘은 이미 돌렸어요")
    await a.unmount(); document.body.innerHTML = ""
    const b = await mount(LuckyWheel); expect(b.el.querySelector("button")!.disabled).toBe(true); expect(b.el.querySelector('[role="status"]')!.textContent).toBe(res)
    await b.unmount(); document.body.innerHTML = ""
    at("2026-12-16T00:10") // 뉴욕은 아직 15일 오전
    const c = await mount(LuckyWheel); expect(c.el.querySelector("button")!.disabled).toBe(false)
  })
  it("움직임이 켜져 있으면 돌아간 뒤에 결과, 움직임 줄이기면 바로", async () => {
    at("2026-12-15T10:00"); const m = await mount(LuckyWheel); const b = m.el.querySelector("button")!
    await click(b); expect(b.textContent).toBe("돌아가는 중…"); expect(m.el.querySelector('[role="status"]')!.textContent).toBe("")
    expect((m.el.querySelector("svg g") as SVGGElement).style.transition).toContain("3.6s")
    await tick(3700); expect(m.el.querySelector('[role="status"]')!.textContent).toMatch(/^결과: /)
    document.body.innerHTML = ""; localStorage.clear(); reduceMotion(); vi.clearAllTimers(); at("2026-12-15T10:00")
    const r = await mount(LuckyWheel); const before = vi.getTimerCount(); await click(r.el.querySelector("button")!); await tick(1); expect(vi.getTimerCount()).toBe(before); /* jsdom 저장소 이벤트용 0ms 타이머만 흘려 보냄 */ expect(r.el.querySelector('[role="status"]')!.textContent).toMatch(/^결과: /); expect((r.el.querySelector("svg g") as SVGGElement).style.transition).toBe("none")
    expect(r.el.querySelector("style")!.textContent).toContain("prefers-reduced-motion")
  })
  it("저장이 막혀도 돌릴 수 있음", async () => {
    at("2026-12-15T10:00"); reduceMotion(); const g = Storage.prototype.getItem, s = Storage.prototype.setItem
    Storage.prototype.getItem = () => { throw new Error("blocked") }; Storage.prototype.setItem = () => { throw new Error("blocked") }
    try { const m = await mount(LuckyWheel); await click(m.el.querySelector("button")!); expect(m.el.querySelector('[role="status"]')!.textContent).toMatch(/^결과: /) } finally { Storage.prototype.getItem = g; Storage.prototype.setItem = s }
  })
  it("편집 화면에서는 돌지 않고 타이머 없음, 버튼 48px", async () => {
    vi.clearAllTimers(); at("2026-12-15T10:00"); const m = await mount(LuckyWheel, {}, "canvas"); const b = m.el.querySelector("button")!
    expect(b.style.minHeight).toBe("48px"); await click(b); expect(vi.getTimerCount()).toBe(0); expect(b.textContent).toBe("돌리기")
    expect((await mount(LuckyWheel, { prizes: [{ label: "a", weight: 3 }] }, "canvas")).text()).toContain("합이 3이라")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-15T10:00"); expect((await mount(LuckyWheel, emptied(LuckyWheel))).text()).toContain("뽑기를 하지 않아요")
    expect((await mount(LuckyWheel, emptied(LuckyWheel), "canvas")).text()).toContain("혜택과 비율을 넣어")
  })
})

// ---------------------------------------------------------------- 40
describe("검수 4번: 처음 값", () => {
  it("34 일정에 넣기: 처음 날짜가 비어 있고 손님 화면에서는 숨긴다", async () => {
    at("2026-12-15T10:00"); expect((AddCalendar as any).defaultProps.start).toBe("")
    expect((await mount(AddCalendar)).el.innerHTML).toBe("")
    expect((await mount(AddCalendar, {}, "canvas")).text()).toContain("시작을 2026-12-24 18:00처럼")
  })
  it("38 행사 달력: 처음 행사가 비어 있고 예시는 편집 화면에서만", async () => {
    at("2026-12-15T10:00"); expect((EventCalendar as any).defaultProps.events).toEqual([])
    expect((await mount(EventCalendar)).text()).not.toContain("예시 행사")
    const c = await mount(EventCalendar, {}, "canvas"); expect(c.text()).toContain("예시 행사"); expect(c.text()).toContain("편집 화면에서만")
  })
})

describe("40 도장 모으기", () => {
  const stamped = (el: HTMLElement) => el.querySelectorAll('[data-stamped="1"]').length
  async function enter(el: HTMLElement, code: string) { await typeInto(el.querySelector("input")!, code); await click(el.querySelector('button[type="submit"]')!) }
  const status = (el: HTMLElement) => el.querySelector('[role="status"][aria-live]')!.textContent

  it('"이 기기에만 저장돼요"가 보인다 (칸을 비워도, 저장이 막혀도)', async () => {
    at("2026-12-15T10:00"); expect((await mount(StampCard)).text()).toContain("이 기기에만 저장돼요")
    expect((await mount(StampCard, emptied(StampCard))).text()).toContain("이 기기에만 저장돼요")
    const g = Storage.prototype.getItem; Storage.prototype.getItem = () => { throw new Error("blocked") }
    try { expect((await mount(StampCard)).text()).toContain("이 기기에만 저장돼요. 지금은 저장이 막혀") } finally { Storage.prototype.getItem = g }
  })
  it("맞는 글자를 넣으면 도장이 찍히고 다시 와도 남는다", async () => {
    at("2026-12-15T10:00"); const m = await mount(StampCard)
    await enter(m.el, "틀린글자"); expect(status(m.el)).toContain("글자가 맞지 않아요"); expect(stamped(m.el)).toBe(0)
    await enter(m.el, " 예시 123 "); expect(status(m.el)).toBe("도장을 찍었어요!"); expect(stamped(m.el)).toBe(1); expect(m.text()).toContain("도장 1 / 10개")
    expect((m.el.querySelector("input") as HTMLInputElement).value).toBe("")
    await m.unmount(); document.body.innerHTML = ""
    expect(stamped((await mount(StampCard)).el)).toBe(1)
  })
  it("'하루 하나만'을 끄면 같은 날 여러 번 찍힌다(검수 4번)", async () => {
    at("2026-12-15T10:00"); const m = await mount(StampCard, { oncePerDay: false })
    await enter(m.el, "예시123"); await enter(m.el, "예시123"); expect(stamped(m.el)).toBe(2)
    expect((StampCard as any).defaultProps.oncePerDay).toBe(true)
  })
  it("대소문자는 가리지 않음", async () => { at("2026-12-15T10:00"); const m = await mount(StampCard, { code: "Coffee 7" }); await enter(m.el, "coffee7"); expect(stamped(m.el)).toBe(1) })
  it("하루(한국 날짜)에 하나만", async () => {
    at("2026-12-15T10:00"); let m = await mount(StampCard); await enter(m.el, "예시123")
    await enter(m.el, "예시123"); expect(status(m.el)).toContain("오늘은 이미"); expect(stamped(m.el)).toBe(1)
    await m.unmount(); document.body.innerHTML = ""
    at("2026-12-16T00:05") // 뉴욕은 아직 15일
    m = await mount(StampCard); await enter(m.el, "예시123"); expect(stamped(m.el)).toBe(2)
  })
  it("다 모으면 안내, 새 카드로 시작", async () => {
    at("2026-12-15T10:00"); let m = await mount(StampCard, { total: 2 }); await enter(m.el, "예시123"); await m.unmount(); document.body.innerHTML = ""
    at("2026-12-16T10:00"); m = await mount(StampCard, { total: 2 }); await enter(m.el, "예시123")
    expect(m.text()).toContain("도장을 다 모았어요! 이 화면을 가게에 보여 주세요."); expect(m.el.querySelector("input")).toBeNull()
    const reset = [...m.el.querySelectorAll("button")].find((b) => b.textContent === "새 카드로 시작")!; expect(reset.style.minHeight).toBe("48px")
    await click(reset); expect(stamped(m.el)).toBe(0)
    await enter(m.el, "예시123"); expect(status(m.el)).toContain("오늘은 이미") // 같은 날 새 카드에 바로 또 찍지 않음
  })
  it("저장이 막혀도 이 화면에서는 찍힌다", async () => {
    at("2026-12-15T10:00"); const s = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error("blocked") }
    try { const m = await mount(StampCard); await enter(m.el, "예시123"); expect(stamped(m.el)).toBe(1); expect(m.text()).toContain("저장이 막혀") } finally { Storage.prototype.setItem = s }
  })
  it("확인 글자가 없으면 입력 칸 없이 안내", async () => {
    at("2026-12-15T10:00"); const m = await mount(StampCard, { code: "" }); expect(m.el.querySelector("input")).toBeNull(); expect(m.text()).toContain("가게에 물어봐")
    expect((await mount(StampCard, { code: "" }, "canvas")).text()).toContain("확인 글자를 넣어")
  })
  it("입력 칸 이름 연결, 버튼 48px, 편집 화면에서는 찍히지 않고 타이머 없음", async () => {
    at("2026-12-15T10:00"); const m = await mount(StampCard); const input = m.el.querySelector("input")!; const lab = m.el.querySelector("label")!
    expect(lab.getAttribute("for")).toBe(input.id); expect(input.id).not.toBe(""); expect((m.el.querySelector('button[type="submit"]') as HTMLElement).style.minHeight).toBe("48px")
    document.body.innerHTML = ""; vi.clearAllTimers(); at("2026-12-15T10:00"); const c = await mount(StampCard, {}, "canvas"); await enter(c.el, "예시123"); expect(stamped(c.el)).toBe(0); expect(vi.getTimerCount()).toBe(0); expect(localStorage.length).toBe(0)
    expect(c.text()).toContain("예시 확인 글자예요")
  })
  it("칸을 모두 비워도 깨지지 않음", async () => { at("2026-12-15T10:00"); const m = await mount(StampCard, emptied(StampCard)); expect(m.el.querySelectorAll("[data-stamped]").length).toBe(10) })
})

describe("기본 색 대비 4.5 이상", () => {
  it.each([
    [AddCalendar, "textColor", "color"], [AddCalendar, "buttonTextColor", "buttonColor"],
    [ContactGuide, "textColor", "color"], [ContactGuide, "textColor", "cardColor"], [ContactGuide, "nowTextColor", "nowColor"], [ContactGuide, "buttonTextColor", "buttonColor"],
    [CountDown, "textColor", "color"], [CountDown, "boxTextColor", "boxColor"],
    [CouponCopy, "textColor", "color"], [CouponCopy, "couponTextColor", "couponColor"], [CouponCopy, "expiredTextColor", "expiredColor"],
    [EventCalendar, "textColor", "color"], [EventCalendar, "textColor", "todayColor"], [EventCalendar, "textColor", "selectColor"], [EventCalendar, "buttonTextColor", "buttonColor"],
    [LuckyWheel, "textColor", "color"], [LuckyWheel, "sliceTextColor", "sliceColor1"], [LuckyWheel, "sliceTextColor", "sliceColor2"], [LuckyWheel, "sliceTextColor", "sliceColor3"], [LuckyWheel, "buttonTextColor", "buttonColor"],
    [StampCard, "textColor", "color"], [StampCard, "stampTextColor", "stampColor"], [StampCard, "buttonTextColor", "buttonColor"], [StampCard, "textColor", "emptyColor"],
  ] as any)("%#", (Comp: any, fg: string, bg: string) => { expect(contrast(Comp.defaultProps[fg], Comp.defaultProps[bg])).toBeGreaterThanOrEqual(4.5) })
})
