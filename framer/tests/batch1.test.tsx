import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { C, kst, mount, tick, flush, contrast, emptied } from "./h"
import OpenNow from "../free/OpenNow"
import HoursTable from "../free/HoursTable"
import CallButton from "../free/CallButton"
import AddressCopy from "../free/AddressCopy"
import NoticeBar from "../free/NoticeBar"

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] }); document.body.innerHTML = ""; localStorage.clear() })
afterEach(() => vi.useRealTimers())
const at = (s: string) => vi.setSystemTime(kst(s))

describe("1 오늘 영업 표시", () => {
  it("손님 기기가 뉴욕 시간이어도 한국 시간으로 계산", () => { expect(process.env.TZ).toBe("America/New_York"); expect(new Date(kst("2026-12-15T08:00")).getDate()).toBe(14) })
  it("영업 중", async () => { at("2026-12-15T14:00"); expect((await mount(OpenNow)).text()).toContain("지금 영업 중, 오후 9시까지") })
  it("쉬는 요일", async () => { at("2026-12-20T12:00"); expect((await mount(OpenNow)).text()).toContain("오늘은 쉬어요") })
  it("열기 전·끝난 뒤", async () => { at("2026-12-14T09:00"); expect((await mount(OpenNow)).text()).toContain("오늘 오전 11시에 열어요"); at("2026-12-14T22:00"); expect((await mount(OpenNow)).text()).toContain("오늘 영업이 끝났어요") })
  it("밤 12시를 넘겨 여는 가게", async () => {
    const p = { fri: "18:00-02:00", sat: "" }
    at("2026-12-18T23:00"); expect((await mount(OpenNow, p)).text()).toContain("지금 영업 중, 새벽 2시까지")
    at("2026-12-19T01:30"); expect((await mount(OpenNow, p)).text()).toContain("지금 영업 중, 새벽 2시까지")
    at("2026-12-19T02:00"); expect((await mount(OpenNow, p)).text()).toContain("오늘은 쉬어요")
    at("2026-12-18T17:00"); expect((await mount(OpenNow, p)).text()).toContain("오늘 오후 6시에 열어요")
  })
  it("24:00에 닫는 가게", async () => { at("2026-12-15T23:59"); expect((await mount(OpenNow, { tue: "18:00-24:00" })).text()).toContain("밤 12시까지") })
  it("쉬는 시간", async () => { at("2026-12-15T15:10"); expect((await mount(OpenNow, { breakTime: "15:00-16:30" })).text()).toContain("쉬는 시간이에요, 오후 4시 30분에 다시 열어요") })
  it("임시 휴무 날짜와 기간", async () => {
    at("2026-12-15T14:00"); expect((await mount(OpenNow, { closedDates: ["2026-12-15"] })).text()).toContain("오늘은 쉬어요")
    expect((await mount(OpenNow, { closedDates: ["2026-12-14~2026-12-16"] })).text()).toContain("오늘은 쉬어요")
    at("2026-12-19T01:00"); expect((await mount(OpenNow, { fri: "18:00-02:00", closedDates: ["2026-12-18"] })).text()).toContain("오늘")
    expect((await mount(OpenNow, { fri: "18:00-02:00", closedDates: ["2026-12-18"] })).text()).not.toContain("영업 중")
  })
  it("잘못 적은 칸·24시 표기", async () => {
    at("2026-12-15T14:00"); expect((await mount(OpenNow, { tue: "9시-21시" })).text()).toContain("가게에 물어봐")
    expect((await mount(OpenNow, { tue: "9시-21시" }, "canvas")).text()).toContain("화요일 칸을")
    expect((await mount(OpenNow, { timeStyle: "24h" })).text()).toContain("21:00까지")
  })
  it("1분마다 바뀜, 편집 화면에서는 타이머 없음", async () => {
    at("2026-12-15T20:59"); const m = await mount(OpenNow); expect(m.text()).toContain("영업 중"); await tick(90000); expect(m.text()).toContain("끝났어요")
    document.body.innerHTML = ""; vi.clearAllTimers(); await mount(OpenNow, {}, "canvas"); expect(vi.getTimerCount()).toBe(0)
  })
  it("칸을 모두 비워도 깨지지 않음", async () => { at("2026-12-15T14:00"); expect((await mount(OpenNow, emptied(OpenNow))).el.innerHTML.length).toBeGreaterThan(10); expect((await mount(OpenNow, emptied(OpenNow), "canvas")).text()).toContain("넣어 주세요") })
})

describe("2 영업시간표", () => {
  it("오늘 줄이 한국 요일로 표시", async () => { at("2026-12-15T08:00"); const m = await mount(HoursTable); const cur = m.el.querySelector('[aria-current="date"]')!; expect(cur.textContent).toContain("화요일 · 오늘"); expect(m.el.querySelectorAll('[aria-current="date"]').length).toBe(1) })
  it("밤 넘김·쉬는 시간·휴일 글", async () => { at("2026-12-15T08:00"); const t = (await mount(HoursTable, { fri: "18:00-02:00", breakTime: "15:00-16:00" })).text(); expect(t).toContain("오후 6시 ~ 새벽 2시"); expect(t).toContain("쉬는 시간 오후 3시 ~ 오후 4시"); expect(t).toContain("공휴일"); expect(t).toContain("일요일쉬어요") })
  it("자정 지나면 오늘 줄이 옮겨감", async () => { at("2026-12-15T23:59"); const m = await mount(HoursTable); await tick(61000); expect(m.el.querySelector('[aria-current="date"]')!.textContent).toContain("수요일") })
  it("비워도 깨지지 않음", async () => { at("2026-12-15T08:00"); const m = await mount(HoursTable, emptied(HoursTable)); expect(m.el.querySelectorAll("tr").length).toBe(7) })
})

describe("3 전화 걸기", () => {
  const pc = () => { Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (X11; Linux x86_64)", configurable: true }); (window as any).matchMedia = () => ({ matches: false }); (window as any).isSecureContext = true }
  const phone = () => { Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (iPhone)", configurable: true }); (window as any).matchMedia = () => ({ matches: true }) }
  it("받는 시간 안·밖", async () => {
    pc(); at("2026-12-15T10:00"); expect((await mount(CallButton)).text()).not.toContain("받지 않아요")
    at("2026-12-15T19:00"); expect((await mount(CallButton)).text()).toContain("지금은 전화를 받지 않아요 · 받는 시간 월화수목금 오전 9시 ~ 오후 6시")
    at("2026-12-19T10:00"); expect((await mount(CallButton)).text()).toContain("받지 않아요")
  })
  it("PC는 번호 복사", async () => {
    pc(); at("2026-12-15T10:00"); const write = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: write }, configurable: true })
    const m = await mount(CallButton); const a = m.el.querySelector("a")!; expect(a.getAttribute("href")).toBe("tel:01000000000")
    await act(async () => { a.click() }); await flush(); expect(write).toHaveBeenCalledWith("010-0000-0000"); expect(m.text()).toContain("번호를 복사했어요")
  })
  it("복사가 막히면 번호를 골라 둠", async () => {
    pc(); at("2026-12-15T10:00"); Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("no")) }, configurable: true }); (document as any).execCommand = () => false
    const m = await mount(CallButton); await act(async () => { m.el.querySelector("a")!.click() }); await flush(); expect(window.getSelection()!.toString()).toBe("010-0000-0000")
  })
  it("폰은 전화 링크 그대로", async () => {
    phone(); at("2026-12-15T10:00"); const m = await mount(CallButton); const ev = new MouseEvent("click", { bubbles: true, cancelable: true }); await act(async () => { m.el.querySelector("a")!.dispatchEvent(ev) }); expect(ev.defaultPrevented).toBe(false)
  })
  it("비워도 깨지지 않음", async () => { pc(); at("2026-12-15T10:00"); expect((await mount(CallButton, emptied(CallButton))).text()).toContain("전화번호를 넣어") })
})

describe("4 주소 복사", () => {
  beforeEach(() => { (window as any).isSecureContext = true })
  it("복사하면 복사했어요", async () => { const w = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { value: { writeText: w }, configurable: true }); const m = await mount(AddressCopy); await act(async () => { m.el.querySelector("button")!.click() }); await flush(); expect(w).toHaveBeenCalledWith("예시시 예시구 예시로 12 3층 301호"); expect(m.text()).toContain("복사했어요") })
  it("막힌 브라우저에서는 글자를 골라 줌, 선택은 버튼에 남음", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }); (document as any).execCommand = () => false
    const m = await mount(AddressCopy); const b = m.el.querySelector("button")!; b.focus(); await act(async () => { b.click() }); await flush()
    expect(window.getSelection()!.toString()).toBe("예시시 예시구 예시로 12 3층 301호"); expect(m.text()).toContain("직접 복사"); expect(document.activeElement).toBe(b)
  })
  it("비워도 깨지지 않음", async () => { expect((await mount(AddressCopy, emptied(AddressCopy))).text()).toContain("주소를 넣어") })
})

describe("6 공지 띠", () => {
  it("기간 안에서만 보임", async () => {
    at("2026-12-15T10:00"); expect((await mount(NoticeBar, { startDate: "2026-12-10", endDate: "2026-12-20" })).text()).toContain("공지 글")
    expect((await mount(NoticeBar, { startDate: "2026-12-16" })).el.innerHTML).toBe("")
    expect((await mount(NoticeBar, { endDate: "2026-12-14" })).el.innerHTML).toBe("")
  })
  it("기간이 끝나면 저절로 사라짐", async () => { at("2026-12-20T23:59"); const m = await mount(NoticeBar, { endDate: "2026-12-20" }); expect(m.text()).toContain("공지"); await tick(61000); expect(m.el.innerHTML).toBe("") })
  it("닫으면 다시 안 나오고, 글을 바꾸면 다시 나옴", async () => {
    at("2026-12-15T10:00"); const m = await mount(NoticeBar); await act(async () => { (m.el.querySelector("button") as HTMLButtonElement).click() }); expect(m.el.innerHTML).toBe("")
    expect((await mount(NoticeBar)).el.innerHTML).toBe(""); expect((await mount(NoticeBar, { text: "새 공지" })).text()).toContain("새 공지")
  })
  it("저장이 막혀도 보임", async () => { at("2026-12-15T10:00"); const g = Storage.prototype.getItem; Storage.prototype.getItem = () => { throw new Error("blocked") }; try { expect((await mount(NoticeBar)).text()).toContain("공지") } finally { Storage.prototype.getItem = g } })
  it("위험한 링크는 받지 않음", async () => { at("2026-12-15T10:00"); const m = await mount(NoticeBar, { link: "javascript:alert(1)" }); expect(m.el.querySelector("a")).toBeNull(); expect((await mount(NoticeBar, { link: "https://example.com" })).el.querySelector("a")!.getAttribute("href")).toBe("https://example.com") })
  it("편집 화면에서는 기간 밖이어도 보이고 안내", async () => { at("2026-12-15T10:00"); expect((await mount(NoticeBar, { endDate: "2026-12-01" }, "canvas")).text()).toContain("기간이 아니라서") })
  it("닫기 단추 44px·이름", async () => { at("2026-12-15T10:00"); const b = (await mount(NoticeBar)).el.querySelector("button")!; expect(b.style.width).toBe("44px"); expect(b.getAttribute("aria-label")).toBe("공지 닫기") })
  it("비워도 깨지지 않음", async () => { at("2026-12-15T10:00"); expect((await mount(NoticeBar, emptied(NoticeBar))).el.innerHTML).toBe(""); expect((await mount(NoticeBar, emptied(NoticeBar), "canvas")).text()).toContain("공지 글을 넣어") })
})

describe("기본 색 대비 4.5 이상", () => {
  it.each([[OpenNow, "textColor", "color"], [HoursTable, "textColor", "color"], [HoursTable, "textColor", "todayColor"], [CallButton, "textColor", "color"], [CallButton, "noteColor", null], [AddressCopy, "textColor", "color"], [AddressCopy, "buttonTextColor", "buttonColor"], [NoticeBar, "textColor", "color"]] as any)("%#", (Comp: any, fg: string, bg: string | null) => {
    expect(contrast(Comp.defaultProps[fg], bg ? Comp.defaultProps[bg] : "#FFFFFF")).toBeGreaterThanOrEqual(4.5)
  })
})
