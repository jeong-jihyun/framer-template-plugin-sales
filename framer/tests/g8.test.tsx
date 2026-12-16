import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { mount, contrast, emptied } from "./h"
import { controls } from "./framer-mock"
import RibbonText from "../free/RibbonText"
import FlowerCare from "../free/FlowerCare"
import ClinicGuide from "../free/ClinicGuide"
import AreaConvert from "../free/AreaConvert"
import LoanCalc from "../free/LoanCalc"
import WorkFilter from "../free/WorkFilter"
import PricingSwitch from "../free/PricingSwitch"

const ALL = [RibbonText, FlowerCare, ClinicGuide, AreaConvert, LoanCalc, WorkFilter, PricingSwitch]
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] }); document.body.innerHTML = ""; localStorage.clear(); window.history.replaceState(null, "", "/") })
afterEach(() => vi.useRealTimers())

const btnByText = (el: HTMLElement, t: string) => [...el.querySelectorAll("button")].find((b) => b.textContent === t) as HTMLButtonElement
const click = (b: HTMLElement) => act(async () => { b.click() })
async function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
  await act(async () => { set.call(input, value); input.dispatchEvent(new Event("input", { bubbles: true })) })
}
async function choose(sel: HTMLSelectElement, value: string) {
  await act(async () => { sel.value = value; sel.dispatchEvent(new Event("change", { bubbles: true })) })
}
// 원리금 균등 공식(시험 쪽에서 따로 계산)
const pmt = (P: number, yr: number, n: number) => { const r = yr / 1200; return r === 0 ? P / n : (P * r * (1 + r) ** n) / ((1 + r) ** n - 1) }
const won = (n: number) => Math.round(n).toLocaleString("en-US") + "원"

describe("54 리본 문구 고르기", () => {
  it("상황·문구를 고르면 리본에 그 문구가 보임", async () => {
    const m = await mount(RibbonText)
    expect(m.el.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("문구 리본: 축 결혼")
    await click(btnByText(m.el, "축 승진")); expect(m.el.querySelector('[role="img"]')!.getAttribute("aria-label")).toContain("축 승진")
    await click(btnByText(m.el, "개업")); expect(m.el.querySelector('[role="img"]')!.getAttribute("aria-label")).toContain("축 개업")
    expect(btnByText(m.el, "개업").getAttribute("aria-pressed")).toBe("true"); expect(btnByText(m.el, "축하").getAttribute("aria-pressed")).toBe("false")
    expect(m.el.querySelectorAll('[role="img"]').length).toBe(2) // 문구 + 보내는 분
  })
  it("근조를 고르면 꾸밈이 빠지고 색이 차분해짐", async () => {
    const m = await mount(RibbonText)
    const strip = () => m.el.querySelector('[role="img"]') as HTMLElement
    expect(m.el.querySelector('[data-deco="bow"]')).not.toBeNull()
    expect(strip().style.background).toBe("rgb(179, 38, 30)")
    await click(btnByText(m.el, "근조"))
    expect(m.el.firstElementChild!.getAttribute("data-mood")).toBe("calm")
    expect(m.el.querySelector('[data-deco="bow"]')).toBeNull()
    expect(strip().style.background).toBe("rgb(241, 241, 236)")
    expect(strip().getAttribute("aria-label")).toContain("근조")
    await click(btnByText(m.el, "축하")); expect(m.el.querySelector('[data-deco="bow"]')).not.toBeNull()
  })
  it("근조 리본 색 대비 4.5 이상", () => { const d = RibbonText.defaultProps; expect(contrast(d.calmInk, d.calmRibbon)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.festiveInk, d.festiveRibbon)).toBeGreaterThanOrEqual(4.5) })
  it("문구가 없는 상황은 안내", async () => { const m = await mount(RibbonText, { condolencePhrases: [] }); await click(btnByText(m.el, "근조")); expect(m.text()).toContain("가게에 물어봐"); expect(m.el.querySelector('[role="img"]')).toBeNull() })
  it("단추는 button이고 44px 이상", async () => { const m = await mount(RibbonText); for (const b of m.el.querySelectorAll("button")) { expect(b.getAttribute("type")).toBe("button"); expect(b.style.minHeight).toBe("44px") } })
})

describe("55 꽃말·관리법", () => {
  it("꽃을 고르면 꽃말·물·빛이 보임", async () => {
    const flowers = [{ name: "꽃가", meaning: "뜻가", water: "물가", light: "빛가", pet: "unknown" }, { name: "꽃나", meaning: "뜻나", water: "물나", light: "빛나", pet: "toxic" }]
    const m = await mount(FlowerCare, { flowers }); expect(m.text()).toContain("뜻가"); expect(m.text()).toContain("물가")
    await choose(m.el.querySelector("select")!, "1"); expect(m.text()).toContain("빛나"); expect(m.text()).not.toContain("뜻가")
  })
  it("반려동물에게 해로운 꽃이면 표시됨, 아니면 표시 없음", async () => {
    const flowers = [{ name: "꽃가", pet: "unknown" }, { name: "꽃나", pet: "toxic" }, { name: "꽃다", pet: "safe" }]
    const m = await mount(FlowerCare, { flowers })
    expect(m.el.querySelector('[data-pet="toxic"]')).toBeNull(); expect(m.text()).toContain("괜찮은지는 가게에 물어봐")
    await choose(m.el.querySelector("select")!, "1"); expect(m.el.querySelector('[data-pet="toxic"]')!.textContent).toContain("반려동물에게 해로워요")
    await choose(m.el.querySelector("select")!, "2"); expect(m.el.querySelector('[data-pet="toxic"]')).toBeNull(); expect(m.text()).not.toContain("해로워요")
  })
  it("해로움 글을 비워도 표시는 남음", async () => { const m = await mount(FlowerCare, { flowers: [{ name: "꽃나", pet: "toxic" }], toxicText: "" }); expect(m.el.querySelector('[data-pet="toxic"]')!.textContent).toContain("해로워요") })
  it("기본값은 예시임이 분명함", async () => {
    for (const f of FlowerCare.defaultProps.flowers) { expect(f.name.startsWith("예시")).toBe(true); for (const k of ["meaning", "water", "light"]) expect((f as any)[k].startsWith("예시")).toBe(true) }
    expect((await mount(FlowerCare, {}, "canvas")).text()).toContain("기본 꽃 목록은 예시예요")
  })
  it("고르기 칸에 이름이 붙고 44px 이상", async () => { const m = await mount(FlowerCare); const s = m.el.querySelector("select")!; expect(m.el.querySelector(`label[for="${s.id}"]`)!.textContent).toBe("꽃 이름 고르기"); expect(s.style.minHeight).toBe("44px") })
  it("해로움 표시 대비 4.5 이상", () => { const d = FlowerCare.defaultProps; expect(contrast(d.warnTextColor, d.warnColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("56 진료 과목 안내", () => {
  const items = [{ symptom: "가렵다", department: "피부 과목", note: "2층" }, { symptom: "기침", department: "속 과목", note: "" }]
  it("불편한 곳을 고르면 과목이 보임", async () => {
    const m = await mount(ClinicGuide, { items }); expect(m.el.querySelector("[data-result]")).toBeNull()
    await click(btnByText(m.el, "가렵다")); expect(m.el.querySelector("[data-result]")!.textContent).toBe("피부 과목"); expect(m.text()).toContain("2층")
    expect(btnByText(m.el, "가렵다").getAttribute("aria-pressed")).toBe("true")
    await click(btnByText(m.el, "기침")); expect(m.el.querySelector("[data-result]")!.textContent).toBe("속 과목")
  })
  it("'진단이 아니에요. 급하면 119'가 늘 보임", async () => {
    const has = (t: string) => { expect(t).toContain("진단이 아니에요"); expect(t).toContain("119") }
    const m = await mount(ClinicGuide, { items }); has(m.text()); await click(btnByText(m.el, "기침")); has(m.text())
    has((await mount(ClinicGuide, { noticeText: "" })).text())
    has((await mount(ClinicGuide, emptied(ClinicGuide))).text())
    expect((await mount(ClinicGuide, { noticeText: "진단이 아니에요." })).text()).toContain("급하면 119")
  })
  it("기본 목록은 예시", async () => { for (const x of ClinicGuide.defaultProps.items) expect(x.symptom.startsWith("예시")).toBe(true); expect((await mount(ClinicGuide, {}, "canvas")).text()).toContain("예시예요") })
  it("단추 44px, 주의 글 대비", async () => { const m = await mount(ClinicGuide); for (const b of m.el.querySelectorAll("button")) expect(b.style.minHeight).toBe("44px"); const d = ClinicGuide.defaultProps; expect(contrast(d.noticeTextColor, d.noticeColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("57 평수 바꾸기", () => {
  const ins = (el: HTMLElement) => el.querySelectorAll("input") as NodeListOf<HTMLInputElement>
  it("1평을 3.3058㎡로 계산", async () => {
    const m = await mount(AreaConvert, { decimals: 4 }); const [sqm, py] = ins(m.el)
    await type(py, "1"); expect(sqm.value).toBe("3.3058")
    await type(py, "10"); expect(sqm.value).toBe("33.058")
    await type(sqm, "33.058"); expect(py.value).toBe("10")
    await type(sqm, "3.3058"); expect(py.value).toBe("1")
  })
  it("소수 자리대로 반올림, 소수 자리를 바꾸면 다시 계산", async () => {
    const m = await mount(AreaConvert); const [sqm, py] = ins(m.el)
    await type(sqm, "84"); expect(py.value).toBe(String(Math.round((84 / 3.3058) * 100) / 100)) // 25.41
    await type(py, "1"); expect(sqm.value).toBe("3.31")
    await m.rerender({ decimals: 0 }); expect(ins(m.el)[0].value).toBe("3")
  })
  it("숫자가 아니면 안내, 비우면 다른 칸도 빔", async () => {
    const m = await mount(AreaConvert); const [sqm, py] = ins(m.el)
    await type(sqm, "abc"); expect(m.text()).toContain("숫자만 넣어 주세요"); expect(py.value).toBe("")
    await type(sqm, "1,000"); expect(m.text()).not.toContain("숫자만"); expect(py.value).toBe(String(Math.round((1000 / 3.3058) * 100) / 100))
    await type(sqm, ""); expect(py.value).toBe("")
  })
  it("칸에 이름이 붙고 48px", async () => { const m = await mount(AreaConvert); for (const i of ins(m.el)) { expect(m.el.querySelector(`label[for="${i.id}"]`)).not.toBeNull(); expect(i.style.minHeight).toBe("48px"); expect(i.getAttribute("inputmode")).toBe("decimal") } })
})

describe("58 대출 달마다 낼 돈", () => {
  const ins = (el: HTMLElement) => el.querySelectorAll("input") as NodeListOf<HTMLInputElement>
  const monthly = (el: HTMLElement) => el.querySelector("[data-monthly]")?.textContent
  it("원리금 균등 공식으로 계산", async () => {
    const m = await mount(LoanCalc); expect(monthly(m.el)).toBe(won(pmt(3e8, 4, 360))) // 기본 3억 4% 30년
    const [a, r, y] = ins(m.el); await type(a, "10000"); await type(r, "3"); await type(y, "30")
    expect(monthly(m.el)).toBe("421,604원"); expect(monthly(m.el)).toBe(won(pmt(1e8, 3, 360)))
    expect(m.el.querySelector("[data-total]")!.textContent).toBe(won(pmt(1e8, 3, 360) * 360))
    expect(m.el.querySelector("[data-interest]")!.textContent).toBe(won(pmt(1e8, 3, 360) * 360 - 1e8))
  })
  it("이자 0%도 계산", async () => {
    const m = await mount(LoanCalc, { defaultAmount: 12000, defaultRate: 0, defaultYears: 10 })
    expect(monthly(m.el)).toBe("1,000,000원"); expect(m.el.querySelector("[data-interest]")!.textContent).toBe("0원")
    const r = ins(m.el)[1]; await type(r, "0.0"); expect(monthly(m.el)).toBe("1,000,000원")
  })
  it("원 단위로 적기", async () => { const m = await mount(LoanCalc, { amountUnit: "1", defaultAmount: 1200000, defaultRate: 0, defaultYears: 1 }); expect(monthly(m.el)).toBe("100,000원") })
  it("'실제와 다를 수 있어요'가 늘 보임", async () => {
    expect((await mount(LoanCalc)).text()).toContain("실제와 다를 수 있어요")
    expect((await mount(LoanCalc, { noticeText: "" })).text()).toContain("실제와 다를 수 있어요")
    expect((await mount(LoanCalc, { noticeText: "은행에 물어보세요" })).text()).toContain("실제와 다를 수 있어요. 은행에 물어보세요")
    const m = await mount(LoanCalc); await type(ins(m.el)[0], "abc"); expect(m.text()).toContain("바르게 넣어"); expect(m.text()).toContain("실제와 다를 수 있어요")
  })
  it("잘못된 값은 계산하지 않음", async () => {
    const m = await mount(LoanCalc); const [a, r, y] = ins(m.el)
    await type(a, "0"); expect(monthly(m.el)).toBeUndefined(); await type(a, "10000")
    await type(y, "0"); expect(monthly(m.el)).toBeUndefined(); await type(y, "30")
    await type(r, "-1"); expect(monthly(m.el)).toBeUndefined(); await type(r, "3"); expect(monthly(m.el)).toBe("421,604원")
  })
  it("칸 이름·48px", async () => { const m = await mount(LoanCalc); for (const i of ins(m.el)) { expect(m.el.querySelector(`label[for="${i.id}"]`)).not.toBeNull(); expect(i.style.minHeight).toBe("48px") } })
})

describe("59 작업 고르기", () => {
  const titles = (el: HTMLElement) => [...el.querySelectorAll("li")].map((l) => l.querySelector("p")!.textContent)
  it("분야를 고르면 걸러지고 주소에 남음", async () => {
    const m = await mount(WorkFilter); expect(titles(m.el).length).toBe(4)
    await click(btnByText(m.el, "브랜딩")); expect(titles(m.el)).toEqual(["예시 작업 1", "예시 작업 3"])
    expect(new URLSearchParams(location.search).get("field")).toBe("브랜딩"); expect(m.text()).toContain("작업 2개")
    await click(btnByText(m.el, "전체")); expect(location.search).toBe(""); expect(titles(m.el).length).toBe(4)
  })
  it("분야가 적힌 주소로 열면 그대로 걸러져 보임(공유)", async () => {
    window.history.replaceState(null, "", "/work?field=" + encodeURIComponent("웹") + "#top")
    const m = await mount(WorkFilter); expect(titles(m.el)).toEqual(["예시 작업 2"]); expect(btnByText(m.el, "웹").getAttribute("aria-pressed")).toBe("true")
    await click(btnByText(m.el, "사진")); expect(location.pathname).toBe("/work"); expect(location.hash).toBe("#top"); expect(new URLSearchParams(location.search).get("field")).toBe("사진")
  })
  it("다른 주소 칸은 남기고, 없는 분야면 전체", async () => {
    window.history.replaceState(null, "", "/?utm=a&field=없는분야")
    const m = await mount(WorkFilter); expect(titles(m.el).length).toBe(4); expect(btnByText(m.el, "전체").getAttribute("aria-pressed")).toBe("true")
    await click(btnByText(m.el, "웹")); const q = new URLSearchParams(location.search); expect(q.get("utm")).toBe("a"); expect(q.get("field")).toBe("웹")
  })
  it("뒤로 가기(popstate)에 맞춤, 주소 칸 이름 바꾸기", async () => {
    const m = await mount(WorkFilter, { paramName: "cat" }); await click(btnByText(m.el, "웹")); expect(new URLSearchParams(location.search).get("cat")).toBe("웹")
    await act(async () => { window.history.replaceState(null, "", "/?cat=" + encodeURIComponent("브랜딩")); window.dispatchEvent(new PopStateEvent("popstate")) })
    expect(titles(m.el)).toEqual(["예시 작업 1", "예시 작업 3"])
    expect((await mount(WorkFilter, { paramName: "a b<" })).el).toBeTruthy()
  })
  it("편집 화면에서는 주소를 건드리지 않음", async () => { const m = await mount(WorkFilter, {}, "canvas"); await click(btnByText(m.el, "웹")); expect(location.search).toBe(""); expect(titles(m.el)).toEqual(["예시 작업 2"]); expect(m.text()).toContain("사진을 넣어") })
  it("사진이 있으면 이름을 대체 글로, 단추 44px", async () => {
    const m = await mount(WorkFilter, { works: [{ image: "https://example.com/a.jpg", title: "가", field: "웹", year: "2026" }, { image: { src: "https://example.com/b.jpg" }, title: "나", field: "웹", year: "" }] })
    const imgs = m.el.querySelectorAll("img"); expect(imgs[0].getAttribute("alt")).toBe("가"); expect(imgs[1].getAttribute("src")).toBe("https://example.com/b.jpg")
    for (const b of m.el.querySelectorAll("button")) expect(b.style.minHeight).toBe("44px")
  })
  it("고른 단추 대비", () => { const d = WorkFilter.defaultProps; expect(contrast(d.pickTextColor, d.pickColor)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.textColor, d.photoColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("60 요금 견주기", () => {
  const card = (el: HTMLElement, name: string) => el.querySelector(`[data-plan="${name}"]`) as HTMLElement
  const plans = [{ name: "가", monthly: 9900, yearly: 99000, features: "하나\n둘" }, { name: "나", monthly: 10000, yearly: 120000, features: "" }, { name: "다", monthly: 10000, yearly: 130000, features: "" }, { name: "라", monthly: 0, yearly: 0, features: "" }, { name: "마", monthly: 5000, yearly: 0, features: "" }]
  it("달마다·해마다를 바꾸면 값이 바뀜", async () => {
    const m = await mount(PricingSwitch, { plans })
    expect(card(m.el, "가").querySelector("[data-price]")!.textContent).toBe("9,900원 / 달"); expect(m.el.querySelector("[data-save]")).toBeNull()
    await click(btnByText(m.el, "해마다")); expect(btnByText(m.el, "해마다").getAttribute("aria-pressed")).toBe("true")
    expect(card(m.el, "가").querySelector("[data-price]")!.textContent).toBe("99,000원 / 해"); expect(card(m.el, "가").textContent).toContain("달로 치면 8,250원")
    await click(btnByText(m.el, "달마다")); expect(card(m.el, "가").querySelector("[data-price]")!.textContent).toBe("9,900원 / 달")
  })
  it("아끼는 돈은 자동 계산(달마다×12 − 해마다)", async () => {
    const m = await mount(PricingSwitch, { plans, defaultPeriod: "yearly" })
    const s = card(m.el, "가").querySelector("[data-save]")!.textContent!
    expect(s).toContain(`1년에 ${(9900 * 12 - 99000).toLocaleString("en-US")}원 아껴요`) // 19,800원
    expect(s).toContain(`(${Math.floor(((9900 * 12 - 99000) / (9900 * 12)) * 100)}%)`) // 16%
    expect(s).toContain("118,800원과 견줘")
  })
  it("거짓 할인 없음: 아끼는 게 없거나 더 비싸면 안 보임, 값이 없으면 지어내지 않음", async () => {
    const m = await mount(PricingSwitch, { plans, defaultPeriod: "yearly" })
    expect(card(m.el, "나").querySelector("[data-save]")).toBeNull(); expect(card(m.el, "다").querySelector("[data-save]")).toBeNull()
    expect(card(m.el, "라").querySelector("[data-price]")!.textContent).toBe("무료"); expect(card(m.el, "라").querySelector("[data-save]")).toBeNull()
    expect(card(m.el, "마").textContent).toContain("해마다 내기는 없어요"); expect(card(m.el, "마").querySelector("[data-save]")).toBeNull()
    expect(m.el.querySelector("s, del")).toBeNull() // 지운 줄 그은 '원래 값'을 쓰지 않음
    await click(btnByText(m.el, "달마다")); expect(card(m.el, "마").querySelector("[data-price]")!.textContent).toBe("5,000원 / 달")
    expect((await mount(PricingSwitch, { plans: [{ name: "바", monthly: 0, yearly: 50000, features: "" }] })).text()).toContain("달마다 내기는 없어요")
  })
  it("기능이 줄마다 보임, 단추 44px", async () => { const m = await mount(PricingSwitch, { plans }); expect(card(m.el, "가").querySelectorAll("ul li").length).toBe(2); for (const b of m.el.querySelectorAll("button")) expect(b.style.minHeight).toBe("44px") })
  it("기본 요금제는 예시, 대비", () => { for (const p of PricingSwitch.defaultProps.plans) expect(p.name.startsWith("예시")).toBe(true); const d = PricingSwitch.defaultProps; expect(contrast(d.pickTextColor, d.pickColor)).toBeGreaterThanOrEqual(4.5); expect(contrast(d.saveTextColor, d.saveColor)).toBeGreaterThanOrEqual(4.5) })
})

describe("모두: 비워도 깨지지 않음·편집 화면 타이머 없음·기본 색 대비·설정 칸", () => {
  it.each(ALL.map((c) => [c.name, c]))("%s 비워도 깨지지 않음", async (_n, Comp: any) => {
    expect((await mount(Comp, emptied(Comp))).el.innerHTML.length).toBeGreaterThan(10)
    expect((await mount(Comp, emptied(Comp), "canvas")).el.innerHTML.length).toBeGreaterThan(10)
  })
  it.each(ALL.map((c) => [c.name, c]))("%s 편집 화면에서 타이머 없음", async (_n, Comp: any) => { vi.clearAllTimers(); await mount(Comp, {}, "canvas"); expect(vi.getTimerCount()).toBe(0) })
  it.each(ALL.map((c) => [c.name, c]))("%s 글자/바탕 대비 4.5 이상", (_n, Comp: any) => { const d = Comp.defaultProps; expect(contrast(d.textColor, d.color)).toBeGreaterThanOrEqual(4.5); if (d.pickColor) expect(contrast(d.pickTextColor, d.pickColor)).toBeGreaterThanOrEqual(4.5) })
  it.each(ALL.map((c) => [c.name, c]))("%s 설정 칸: 글꼴·색·모서리, 제목 한국어", (_n, Comp: any) => {
    const c = controls[Comp.name]; expect(c.font.type).toBe("Font"); expect(c.font.controls).toBe("extended"); expect(c.color.type).toBe("Color"); expect(c.radius.type).toBe("Number")
    for (const v of Object.values(c) as any[]) expect(/[가-힣]/.test(v.title)).toBe(true)
  })
})
