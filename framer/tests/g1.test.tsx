import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { kst, mount, tick, contrast, emptied } from "./h"
import WayGuide from "../free/WayGuide"
import ClosedPopup from "../free/ClosedPopup"
import StoreFinder from "../free/StoreFinder"
import BusyChart from "../free/BusyChart"
import Amenities from "../free/Amenities"
import MenuTabs from "../free/MenuTabs"
import AllergyFilter from "../free/AllergyFilter"

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] })
  document.body.innerHTML = ""
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => vi.useRealTimers())
const at = (s: string) => vi.setSystemTime(kst(s))
const key = async (el: Element, k: string, opt: any = {}) => act(async () => { el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opt })) })
const click = async (el: Element) => act(async () => { (el as HTMLElement).click() })
const pick = async (sel: HTMLSelectElement, v: string) => act(async () => { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })) })
const all = (el: Element, q: string) => Array.from(el.querySelectorAll(q)) as HTMLElement[]
const noTimersOnCanvas = async (Comp: any, p: any = {}) => { document.body.innerHTML = ""; vi.clearAllTimers(); await mount(Comp, p, "canvas"); expect(vi.getTimerCount()).toBe(0) }

describe("5 주차·교통 안내", () => {
  it("탭 3개, 첫 탭이 열려 있고 role·aria가 맞다", async () => {
    const m = await mount(WayGuide)
    const tabs = all(m.el, '[role="tab"]')
    expect(tabs.map((t) => t.textContent)).toEqual(["지하철", "버스", "자가용"])
    expect(m.el.querySelector('[role="tablist"]')).not.toBeNull()
    expect(tabs[0].getAttribute("aria-selected")).toBe("true")
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1])
    const panel = m.el.querySelector('[role="tabpanel"]')!
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0].id)
    expect(tabs[0].getAttribute("aria-controls")).toBe(panel.id)
    expect(panel.textContent).toContain("예시역 1번 출구")
  })
  it("꼭 통과: 탭을 화살표 키로 옮길 수 있다 (오른쪽·왼쪽·되돌기·Home·End)", async () => {
    const m = await mount(WayGuide)
    const tabs = () => all(m.el, '[role="tab"]')
    tabs()[0].focus()
    await key(tabs()[0], "ArrowRight")
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true")
    expect(document.activeElement).toBe(tabs()[1])
    expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("예시정류장")
    await key(tabs()[1], "ArrowRight"); await key(tabs()[2], "ArrowRight")
    expect(tabs()[0].getAttribute("aria-selected")).toBe("true") // 끝에서 처음으로
    await key(tabs()[0], "ArrowLeft")
    expect(tabs()[2].getAttribute("aria-selected")).toBe("true"); expect(document.activeElement).toBe(tabs()[2])
    await key(tabs()[2], "Home"); expect(document.activeElement).toBe(tabs()[0])
    await key(tabs()[0], "End"); expect(tabs()[2].getAttribute("aria-selected")).toBe("true")
    expect(m.el.querySelector('[role="tabpanel"]')!.getAttribute("aria-labelledby")).toBe(tabs()[2].id)
  })
  it("누르면 바뀌고, 탭 단추는 button이며 44px 이상", async () => {
    const m = await mount(WayGuide)
    const tabs = all(m.el, '[role="tab"]')
    await click(tabs[2])
    expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("주차할 곳")
    for (const t of tabs) { expect(t.tagName).toBe("BUTTON"); expect(t.style.minHeight).toBe("44px"); expect(t.style.minWidth).toBe("44px") }
  })
  it("그림과 그림 설명", async () => {
    const m = await mount(WayGuide, { tabs: [{ label: "지하철", text: "", image: { src: "https://example.com/a.png" }, imageAlt: "출구에서 가는 길" }] })
    const img = m.el.querySelector("img")!
    expect(img.getAttribute("src")).toBe("https://example.com/a.png"); expect(img.getAttribute("alt")).toBe("출구에서 가는 길")
    expect((await mount(WayGuide, { tabs: [{ label: "버스", text: "글만", image: "" }] })).el.querySelector("img")).toBeNull()
  })
  it("이름 없는 탭은 탭 1처럼 나오고, 탭이 줄면 첫 탭으로", async () => {
    const m = await mount(WayGuide, { tabs: [{ label: "", text: "가" }, { label: "B", text: "나" }] })
    expect(m.text()).toContain("탭 1")
    await click(all(m.el, '[role="tab"]')[1]); await m.rerender({ tabs: [{ label: "A", text: "다" }] })
    expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("다")
  })
  it("편집 화면에서 타이머 없음", async () => { await noTimersOnCanvas(WayGuide) })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    expect((await mount(WayGuide, emptied(WayGuide))).text()).toContain("가게에 물어봐")
    expect((await mount(WayGuide, emptied(WayGuide), "canvas")).text()).toContain("탭(지하철, 버스, 자가용)을 넣어")
  })
})

describe("7 휴무 안내 창", () => {
  const outside = () => { const b = document.createElement("button"); b.textContent = "바깥 단추"; document.body.appendChild(b); b.focus(); return b }
  it("기간 안이면 뜨고, role=dialog·aria-modal·이름이 있고 선택이 창 안으로 옮겨진다", async () => {
    at("2026-12-25T10:00")
    const m = await mount(ClosedPopup, { startDate: "2026-12-24", endDate: "2026-12-26" })
    const d = m.el.querySelector('[role="dialog"]')!
    expect(d.getAttribute("aria-modal")).toBe("true")
    expect(document.getElementById(d.getAttribute("aria-labelledby")!)!.textContent).toBe("휴무 안내")
    expect(document.getElementById(d.getAttribute("aria-describedby")!)!.textContent).toContain("쉬는 기간")
    expect(d.contains(document.activeElement)).toBe(true)
  })
  it("꼭 통과: Esc로 닫히고, 닫은 뒤 원래 있던 곳으로 선택이 돌아온다", async () => {
    at("2026-12-25T10:00")
    const b = outside()
    const m = await mount(ClosedPopup)
    expect(m.el.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.activeElement).not.toBe(b)
    await key(document.activeElement!, "Escape")
    expect(m.el.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(b)
  })
  it("창 글자를 눌러 선택이 빠져도 Esc로 닫힌다", async () => {
    at("2026-12-25T10:00")
    const b = outside()
    const m = await mount(ClosedPopup)
    ;(document.activeElement as HTMLElement).blur()
    await key(document, "Escape")
    expect(m.el.innerHTML).toBe(""); expect(document.activeElement).toBe(b)
  })
  it("닫기 단추로 닫아도 선택이 돌아오고, 같은 방문 중에는 다시 안 뜬다", async () => {
    at("2026-12-25T10:00")
    const b = outside()
    const m = await mount(ClosedPopup)
    const close = all(m.el, "button").find((x) => x.textContent === "닫기")!
    await click(close)
    expect(m.el.innerHTML).toBe(""); expect(document.activeElement).toBe(b)
    expect((await mount(ClosedPopup)).el.innerHTML).toBe("")
    sessionStorage.clear(); expect((await mount(ClosedPopup)).el.querySelector('[role="dialog"]')).not.toBeNull()
  })
  it("Tab은 창 안에서만 돈다", async () => {
    at("2026-12-25T10:00")
    const m = await mount(ClosedPopup)
    const [a, z] = all(m.el, '[role="dialog"] button')
    z.focus(); await key(z, "Tab"); expect(document.activeElement).toBe(a)
    await key(a, "Tab", { shiftKey: true }); expect(document.activeElement).toBe(z)
  })
  it("오늘 안 보기: 오늘은 다시 안 뜨고, 다음 날(한국 날짜) 다시 뜬다", async () => {
    at("2026-12-25T23:00")
    const m = await mount(ClosedPopup)
    await click(all(m.el, "button").find((x) => x.textContent === "오늘 안 보기")!)
    sessionStorage.clear(); expect((await mount(ClosedPopup)).el.innerHTML).toBe("")
    at("2026-12-26T00:30"); sessionStorage.clear(); expect((await mount(ClosedPopup)).el.querySelector('[role="dialog"]')).not.toBeNull()
  })
  it("기간 밖이면 안 뜬다 (한국 날짜 경계, 손님은 뉴욕)", async () => {
    expect(process.env.TZ).toBe("America/New_York")
    at("2026-12-26T23:59"); expect((await mount(ClosedPopup, { endDate: "2026-12-26" })).el.querySelector('[role="dialog"]')).not.toBeNull()
    sessionStorage.clear(); at("2026-12-27T00:00"); expect((await mount(ClosedPopup, { endDate: "2026-12-26" })).el.innerHTML).toBe("")
    expect((await mount(ClosedPopup, { startDate: "2026-12-28" })).el.innerHTML).toBe("")
  })
  it("글을 바꾸면 닫았던 손님에게도 다시 뜬다", async () => {
    at("2026-12-25T10:00")
    const m = await mount(ClosedPopup); await click(all(m.el, "button").find((x) => x.textContent === "닫기")!)
    expect((await mount(ClosedPopup, { text: "새 안내" })).text()).toContain("새 안내")
  })
  it("저장이 막혀도 뜨고 닫힌다", async () => {
    at("2026-12-25T10:00")
    const g = Storage.prototype.getItem, s = Storage.prototype.setItem
    Storage.prototype.getItem = () => { throw new Error("blocked") }; Storage.prototype.setItem = () => { throw new Error("blocked") }
    try { const m = await mount(ClosedPopup); expect(m.el.querySelector('[role="dialog"]')).not.toBeNull(); await key(document.activeElement!, "Escape"); expect(m.el.innerHTML).toBe("") }
    finally { Storage.prototype.getItem = g; Storage.prototype.setItem = s }
  })
  it("화면에 고정되고 아래 안전 여백을 둔다, 단추 44px", async () => {
    at("2026-12-25T10:00")
    const m = await mount(ClosedPopup)
    const dim = m.el.firstElementChild as HTMLElement
    expect(dim.style.position).toBe("fixed"); expect(m.el.innerHTML).toContain("safe-area-inset-bottom")
    for (const b of all(m.el, "button")) expect(b.style.minHeight).toBe("44px")
  })
  it("움직임 줄이기에서는 나타나는 움직임을 끈다", async () => {
    at("2026-12-25T10:00")
    expect((await mount(ClosedPopup)).el.innerHTML).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\.lbf-closed-dim\{animation:none\}\}/)
  })
  it("편집 화면: 띄우지 않고 모양만, 타이머 없음, 안내", async () => {
    at("2026-12-25T10:00")
    const m = await mount(ClosedPopup, { endDate: "2026-12-01" }, "canvas")
    expect(m.el.querySelector('[role="dialog"]')).toBeNull(); expect(m.text()).toContain("휴무 안내"); expect(m.text()).toContain("기간이 아니라서")
    expect(document.activeElement).toBe(document.body)
    await noTimersOnCanvas(ClosedPopup)
  })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-25T10:00")
    expect((await mount(ClosedPopup, emptied(ClosedPopup))).el.innerHTML).toBe("")
    expect((await mount(ClosedPopup, emptied(ClosedPopup), "canvas")).text()).toContain("제목과 안내 글을 넣어")
    const m = await mount(ClosedPopup, { hideTodayText: "", closeText: "" })
    expect(all(m.el, "button").map((b) => b.textContent)).toEqual(["닫기"]); expect(document.activeElement!.textContent).toBe("닫기")
  })
})

describe("8 매장 여러 곳 찾기", () => {
  it("처음엔 전체 지역 매장이 다 보인다", async () => {
    const m = await mount(StoreFinder)
    expect(all(m.el, "li").length).toBe(3); expect(m.el.querySelector('[role="status"]')!.textContent).toBe("매장 3곳")
    const sel = m.el.querySelector("select")!
    expect(all(sel, "option").map((o) => o.textContent)).toEqual(["전체 지역", "서울", "경기"])
    expect(m.el.querySelector(`label[for="${sel.id}"]`)!.textContent).toBe("지역")
  })
  it("지역을 고르면 그 지역 매장의 이름·주소·전화", async () => {
    const m = await mount(StoreFinder)
    await pick(m.el.querySelector("select")!, "경기")
    const li = all(m.el, "li"); expect(li.length).toBe(1)
    expect(li[0].textContent).toContain("예시 3호점"); expect(li[0].textContent).toContain("예시시 예시구 예시로 56"); expect(li[0].textContent).toContain("010-0000-0000")
    const a = li[0].querySelector("a")!; expect(a.getAttribute("href")).toBe("tel:01000000000"); expect(a.style.minHeight).toBe("44px")
  })
  it("꼭 통과: 맞는 매장이 없으면 안내가 나온다", async () => {
    const m = await mount(StoreFinder, { regions: ["서울", "경기", "부산"] })
    await pick(m.el.querySelector("select")!, "부산")
    expect(all(m.el, "li").length).toBe(0)
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("고른 지역에는 아직 매장이 없어요. 다른 지역을 골라 주세요.")
    expect((await mount(StoreFinder, { stores: [] })).text()).toContain("매장이 없어요")
  })
  it("전체 글을 비우면 첫 지역부터, 고른 지역이 빠지면 되돌아감", async () => {
    const m = await mount(StoreFinder, { allText: "" })
    expect(all(m.el, "li").length).toBe(2)
    await pick(m.el.querySelector("select")!, "경기"); await m.rerender({ allText: "", regions: ["서울"] })
    expect(all(m.el, "li").length).toBe(2)
  })
  it("편집 화면에서 타이머 없음", async () => { await noTimersOnCanvas(StoreFinder) })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    expect((await mount(StoreFinder, emptied(StoreFinder))).text()).toContain("매장이 없어요")
    expect((await mount(StoreFinder, emptied(StoreFinder), "canvas")).text()).toContain("매장(이름, 지역, 주소, 전화)을 넣어")
  })
})

describe("9 지금 붐비는 정도", () => {
  const tue = "1,2,3,4,5,3,2,1,0,1,2,3" // 10시부터
  it("꼭 통과: '가게가 적은 평소 정도'라고 적혀 있다 (값 있음·없음·비움·편집 화면)", async () => {
    at("2026-12-15T14:10")
    expect((await mount(BusyChart, { tue })).text()).toContain("가게가 적은 평소 정도")
    expect((await mount(BusyChart)).text()).toContain("가게가 적은 평소 정도")
    expect((await mount(BusyChart, emptied(BusyChart))).text()).toContain("가게가 적은 평소 정도")
    expect((await mount(BusyChart, { note: "" }, "canvas")).text()).toContain("가게가 적은 평소 정도")
  })
  it("지금 시간(한국 화요일 오후 2시) 막대가 강조된다, 손님은 뉴욕", async () => {
    at("2026-12-15T14:10")
    const m = await mount(BusyChart, { tue, mon: "5,5,5" })
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("지금(오후 2시)은 아주 붐벼요")
    const cur = all(m.el, '[aria-current="time"]'); expect(cur.length).toBe(1)
    expect(cur[0].textContent).toContain("오후 2시 아주 붐벼요, 지금")
    expect((cur[0].children[1] as HTMLElement).style.background).toBe("rgb(46, 139, 58)")
    expect(all(m.el, "li").length).toBe(12)
  })
  it("한국 날짜가 뉴욕보다 하루 빠를 때도 한국 요일 값을 쓴다", async () => {
    at("2026-12-15T10:20") // 뉴욕은 14일 월요일 밤
    const m = await mount(BusyChart, { tue, mon: "5,5,5" })
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("지금(오전 10시)은 여유 있어요")
  })
  it("한 시간 지나면 강조가 옮겨 간다", async () => {
    at("2026-12-15T14:59")
    const m = await mount(BusyChart, { tue })
    await tick(61000)
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("지금(오후 3시)은 보통이에요")
  })
  it("시간대 밖·오늘 값 없음·24시 표기", async () => {
    at("2026-12-15T23:10"); expect((await mount(BusyChart, { tue })).text()).toContain("지금 시간대는 적혀 있지 않아요")
    at("2026-12-16T12:00"); expect((await mount(BusyChart, { tue })).text()).toContain("오늘은 붐비는 정도가 적혀 있지 않아요")
    at("2026-12-15T14:10"); expect((await mount(BusyChart, { tue, timeStyle: "24h" })).text()).toContain("지금(14시)은")
  })
  it("편집 화면: 값이 없으면 예시 모양과 안내, 잘못 적은 칸 안내, 타이머 없음", async () => {
    at("2026-12-15T14:10")
    const m = await mount(BusyChart, {}, "canvas"); expect(m.text()).toContain("예시 모양이에요"); expect(all(m.el, "li").length).toBe(12)
    expect((await mount(BusyChart, {}, "preview")).el.querySelectorAll("li").length).toBe(0)
    expect((await mount(BusyChart, { tue: "1,9,x" }, "canvas")).text()).toContain("화요일 칸은 0부터 5까지")
    await noTimersOnCanvas(BusyChart, { tue })
  })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    at("2026-12-15T14:10")
    const m = await mount(BusyChart, { ...emptied(BusyChart), tue })
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("지금 시간대는 적혀 있지 않아요.") // 첫 시간이 0시로 비면 0~11시
    expect((await mount(BusyChart, { ...emptied(BusyChart), startHour: 10, tue })).el.querySelectorAll("li").length).toBe(12)
    expect((await mount(BusyChart, emptied(BusyChart))).el.querySelector('[role="status"]')!.textContent).toBe("오늘은 붐비는 정도가 적혀 있지 않아요.")
  })
})

describe("10 와이파이·편의 안내", () => {
  it("꼭 통과: 그림 없이 글만으로도 뜻이 통한다", async () => {
    const m = await mount(Amenities)
    for (const s of all(m.el, "svg")) expect(s.getAttribute("aria-hidden")).toBe("true")
    all(m.el, "svg").forEach((s) => s.remove())
    const li = all(m.el, "li").map((x) => x.textContent)
    expect(li[0]).toContain("주차 있어요"); expect(li[1]).toContain("와이파이 있어요"); expect(li[2]).toContain("반려동물 없어요"); expect(li[3]).toContain("유아 의자 있어요")
  })
  it("숨김 항목은 안 보이고, 이름을 비우면 종류 이름, 글이 붙는다", async () => {
    const m = await mount(Amenities, { items: [{ kind: "wifi", label: "", state: "yes", note: "이름: 예시와이파이" }, { kind: "pet", state: "hide" }, { kind: "other", label: "화장실", state: "no" }] })
    const li = all(m.el, "li"); expect(li.length).toBe(2)
    expect(li[0].textContent).toBe("와이파이 있어요이름: 예시와이파이"); expect(li[1].textContent).toContain("화장실 없어요")
  })
  it("있음·없음 글을 바꿀 수 있다", async () => { expect((await mount(Amenities, { yesText: "가능", noText: "불가" })).text()).toContain("반려동물 불가") })
  it("편집 화면에서 타이머 없음", async () => { await noTimersOnCanvas(Amenities) })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    expect((await mount(Amenities, emptied(Amenities))).el.innerHTML).toBe("")
    expect((await mount(Amenities, emptied(Amenities), "canvas")).text()).toContain("편의 항목")
    expect((await mount(Amenities, { ...emptied(Amenities), items: [{ kind: "parking", state: "no" }] })).text()).toContain("주차 없어요")
  })
})

describe("11 탭 메뉴판", () => {
  it("분류 탭과 메뉴, 품절이 글자로도 보인다(꼭 통과)", async () => {
    const m = await mount(MenuTabs)
    expect(all(m.el, '[role="tab"]').map((t) => t.textContent)).toEqual(["커피", "음료", "디저트"])
    const li = all(m.el, "li"); expect(li.length).toBe(2)
    const sold = li[1]
    const word = all(sold, "strong").find((s) => s.textContent === "품절")!
    expect(word).toBeTruthy(); expect(word.closest('[aria-hidden="true"]')).toBeNull()
    expect(li[0].textContent).not.toContain("품절")
    expect(sold.textContent).toContain("예시 라떼")
  })
  it("품절 글을 바꾸거나 비워도 글자가 나온다", async () => {
    expect((await mount(MenuTabs, { soldOutText: "오늘 다 팔렸어요" })).text()).toContain("오늘 다 팔렸어요")
    expect((await mount(MenuTabs, { soldOutText: "" })).text()).toContain("품절")
  })
  it("탭을 누르거나 화살표 키로 분류를 바꾼다", async () => {
    const m = await mount(MenuTabs)
    const tabs = () => all(m.el, '[role="tab"]')
    await click(tabs()[1]); expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("예시 레몬에이드")
    tabs()[1].focus(); await key(tabs()[1], "ArrowRight")
    expect(document.activeElement).toBe(tabs()[2]); expect(m.el.querySelector('[role="tabpanel"]')!.textContent).toContain("예시 쿠키")
    await key(tabs()[2], "ArrowRight"); expect(tabs()[0].getAttribute("aria-selected")).toBe("true")
    for (const t of tabs()) { expect(t.tagName).toBe("BUTTON"); expect(t.style.minHeight).toBe("44px") }
  })
  it("사진이 없으면 빈 판과 안내 글, 있으면 그림(품절이면 흐리게)", async () => {
    expect((await mount(MenuTabs)).text()).toContain("사진 준비 중")
    const m = await mount(MenuTabs, { items: [{ category: "A", name: "가", image: { src: "https://example.com/x.jpg", alt: "" }, soldOut: true }] })
    const img = m.el.querySelector("img")!; expect(img.getAttribute("src")).toBe("https://example.com/x.jpg"); expect(img.style.opacity).toBe("0.45")
    expect((await mount(MenuTabs, { showPhoto: false })).text()).not.toContain("사진 준비 중")
  })
  it("분류 순서를 정하면 그대로, 맞지 않는 메뉴는 편집 화면에서 알려 준다", async () => {
    const m = await mount(MenuTabs, { categories: ["디저트", "커피"] }, "canvas")
    expect(all(m.el, '[role="tab"]').map((t) => t.textContent)).toEqual(["디저트", "커피"]); expect(m.text()).toContain("메뉴 1개는 보이지 않아요")
  })
  it("편집 화면에서 타이머 없음", async () => { await noTimersOnCanvas(MenuTabs) })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    expect((await mount(MenuTabs, emptied(MenuTabs))).text()).toContain("가게에 물어봐")
    expect((await mount(MenuTabs, emptied(MenuTabs), "canvas")).text()).toContain("메뉴(이름, 값, 사진, 설명, 분류)를 넣어")
    expect((await mount(MenuTabs, { ...emptied(MenuTabs), items: [{ name: "가", soldOut: true }] })).text()).toContain("품절")
  })
})

describe("12 알레르기로 거르기", () => {
  const NOTE = "정확한 것은 가게에 물어봐 주세요"
  it("'우유 빼고 보기'를 누르면 우유가 든 메뉴가 빠지고, 다시 누르면 돌아온다", async () => {
    const m = await mount(AllergyFilter)
    expect(all(m.el, "li").length).toBe(4)
    const milk = all(m.el, "button").find((b) => b.textContent === "우유 빼고 보기")!
    expect(milk.getAttribute("aria-pressed")).toBe("false")
    await click(milk)
    expect(milk.getAttribute("aria-pressed")).toBe("true")
    expect(all(m.el, "li").map((l) => l.querySelector("strong")!.textContent)).toEqual(["예시 샐러드", "예시 쿠키"])
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("메뉴 2개")
    await click(milk); expect(all(m.el, "li").length).toBe(4)
  })
  it("꼭 통과: '정확한 것은 가게에 물어봐 주세요'가 늘 보인다", async () => {
    const m = await mount(AllergyFilter)
    expect(m.text()).toContain(NOTE)
    for (const a of ["밀", "대두", "우유"]) await click(all(m.el, "button").find((b) => b.textContent === `${a} 빼고 보기`)!)
    expect(all(m.el, "li").length).toBe(0); expect(m.text()).toContain("남는 메뉴가 없어요"); expect(m.text()).toContain(NOTE)
    expect((await mount(AllergyFilter, { note: "" })).text()).toContain(NOTE)
    expect((await mount(AllergyFilter, emptied(AllergyFilter))).text()).toContain(NOTE)
    expect((await mount(AllergyFilter, emptied(AllergyFilter), "canvas")).text()).toContain(NOTE)
  })
  it("메뉴마다 들어간 재료가 글로 보이고, 재료 칸을 비우면 메뉴의 재료로 단추를 만든다", async () => {
    const m = await mount(AllergyFilter, { allergens: [] })
    expect(all(m.el, "button").map((b) => b.textContent)).toEqual(["우유 빼고 보기", "밀 빼고 보기", "달걀 빼고 보기", "대두 빼고 보기", "견과류 빼고 보기"])
    expect(all(m.el, "li")[1].textContent).toContain("들어간 재료: 밀, 달걀, 우유")
    expect((await mount(AllergyFilter, { items: [{ name: "물", allergens: "" }] })).text()).toContain("재료가 적혀 있지 않아요. 가게에 꼭 물어봐 주세요")
    expect((await mount(AllergyFilter, { items: [{ name: "물", allergens: "없음" }] })).text()).toContain("알레르기 재료 없음(가게 확인)")
  })
  it("꼭 통과: 계란·유제품·호두처럼 다르게 적은 재료도 걸러지고, 단추에 없는 재료는 단추가 생긴다", async () => {
    const items = [{ name: "계란빵", allergens: "계란, 밀가루" }, { name: "치즈볼", allergens: "유제품(치즈)" }, { name: "호두과자", allergens: "호두" }, { name: "복숭아차", allergens: "복숭아" }, { name: "물", allergens: "없음" }]
    const m = await mount(AllergyFilter, { items })
    const left = async (a: string) => { const b = all(m.el, "button").find((x) => x.textContent === `${a} 빼고 보기`)!; await click(b); const r = all(m.el, "li strong").map((x) => x.textContent); await click(b); return r }
    expect(await left("달걀")).not.toContain("계란빵"); expect(await left("밀")).not.toContain("계란빵")
    expect(await left("우유")).toEqual(["계란빵", "호두과자", "복숭아차", "물"]); expect(await left("견과류")).not.toContain("호두과자"); expect(await left("복숭아")).not.toContain("복숭아차")
    expect(all(m.el, "button").length).toBe(7) // 처음 6개 + 복숭아
  })
  it("꼭 통과(검수 2-3): 재료를 비운 메뉴는 거른 목록에 섞이지 않고 따로 묶인다", async () => {
    const items = [{ name: "라떼", allergens: "우유" }, { name: "물", allergens: "없음" }, { name: "스콘", allergens: "" }, { name: "샐러드", allergens: "대두" }, { name: "주스", allergens: " " }]
    const m = await mount(AllergyFilter, { items, allergens: ["우유", "대두"] })
    expect(all(m.el, "li").length).toBe(5) // 거르기 전에는 모두 보이고
    expect(m.text()).not.toContain("재료를 확인하지 못한 메뉴")
    await click(all(m.el, "button").find((b) => b.textContent === "우유 빼고 보기")!)
    const sec = m.el.querySelector('section[aria-label="재료를 확인하지 못한 메뉴"]')!
    const main = all(m.el, "li").filter((l) => !sec.contains(l)).map((l) => l.querySelector("strong")!.textContent)
    expect(main).toEqual(["물", "샐러드"]) // 재료 안 적은 스콘·주스는 거른 목록에 없음
    expect(sec.textContent).toContain("재료를 확인하지 못한 메뉴 2개")
    expect([...sec.querySelectorAll("strong")].map((x) => x.textContent)).toEqual(["스콘", "주스"])
    expect(m.el.querySelector('[role="status"]')!.textContent).toBe("메뉴 2개")
    expect(m.text()).toContain("알레르기 재료 없음(가게 확인)")
  })
  it("편집 화면에서 재료를 안 적은 메뉴가 있으면 가게에 알린다", async () => {
    const t = (await mount(AllergyFilter, { items: [{ name: "스콘", allergens: "" }, { name: "물", allergens: "없음" }] }, "canvas")).text()
    expect(t).toContain("재료를 적지 않은 메뉴가 1개 있어요")
    expect((await mount(AllergyFilter, {}, "canvas")).text()).not.toContain("재료를 적지 않은 메뉴")
  })
  it("단추는 button이고 44px 이상", async () => {
    for (const b of all((await mount(AllergyFilter)).el, "button")) { expect(b.tagName).toBe("BUTTON"); expect(b.style.minHeight).toBe("44px"); expect(b.style.minWidth).toBe("44px") }
  })
  it("편집 화면에서 타이머 없음", async () => { await noTimersOnCanvas(AllergyFilter) })
  it("칸을 모두 비워도 깨지지 않음", async () => {
    expect((await mount(AllergyFilter, emptied(AllergyFilter), "canvas")).text()).toContain("메뉴와 알레르기 재료를 넣어")
    const m = await mount(AllergyFilter, { ...emptied(AllergyFilter), items: [{ name: "가", allergens: "우유" }] })
    await click(m.el.querySelector("button")!); expect(m.text()).toContain("남는 메뉴가 없어요")
  })
})

describe("기본 색 대비 4.5 이상", () => {
  it.each([
    [WayGuide, "textColor", "color"], [WayGuide, "tabTextColor", "tabColor"], [WayGuide, "activeTextColor", "activeColor"],
    [ClosedPopup, "textColor", "color"], [ClosedPopup, "buttonTextColor", "buttonColor"],
    [StoreFinder, "textColor", "color"], [StoreFinder, "textColor", "cardColor"], [StoreFinder, "linkColor", "cardColor"],
    [BusyChart, "textColor", "color"],
    [Amenities, "textColor", "cardColor"], [Amenities, "yesColor", "cardColor"], [Amenities, "noColor", "cardColor"], [Amenities, "textColor", "color"],
    [MenuTabs, "textColor", "cardColor"], [MenuTabs, "activeTextColor", "activeColor"], [MenuTabs, "soldTextColor", "soldColor"], [MenuTabs, "textColor", "photoColor"],
    [AllergyFilter, "textColor", "cardColor"], [AllergyFilter, "activeTextColor", "activeColor"], [AllergyFilter, "textColor", "color"],
  ] as any)("%#", (Comp: any, fg: string, bg: string) => {
    expect(contrast(Comp.defaultProps[fg], Comp.defaultProps[bg])).toBeGreaterThanOrEqual(4.5)
  })
  it("막대(그림) 색은 바탕과 3 이상", () => { expect(contrast(BusyChart.defaultProps.barColor, "#FFFFFF")).toBeGreaterThanOrEqual(3); expect(contrast(BusyChart.defaultProps.nowColor, "#FFFFFF")).toBeGreaterThanOrEqual(3) })
})

describe("파일 규칙", () => {
  const fs = require("fs")
  it.each(["WayGuide", "ClosedPopup", "StoreFinder", "BusyChart", "Amenities", "MenuTabs", "AllergyFilter"])("%s: 첫 줄·import·export 하나·바깥 호출 없음", (n) => {
    const src: string = fs.readFileSync(`../free/${n}.tsx`, "utf8")
    expect(src.split("\n")[0]).toMatch(/^\/\/ .+ \(LAYOUT BENCH 무료 플러그인\) v1\.0$/)
    for (const m of src.matchAll(/^import .* from "([^"]+)"/gm)) expect(["react", "framer"]).toContain(m[1])
    expect(src.match(/^export /gm)!.length).toBe(1); expect(src).toContain(`export default function ${n}(`)
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|apiKey|password:/i)
    expect(src).toContain("@framerSupportedLayoutWidth"); expect(src).toContain("addPropertyControls(" + n)
  })
})
