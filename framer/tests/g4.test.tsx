import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { act } from "react"
import { mount, flush, contrast, emptied } from "./h"
import { controls } from "./framer-mock"
import TeamCards from "../free/TeamCards"
import CertList from "../free/CertList"
import FaqList from "../free/FaqList"
import ContactDock from "../free/ContactDock"
import MailForm from "../free/MailForm"
import GuideQuiz from "../free/GuideQuiz"
import Checklist from "../free/Checklist"

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] }); document.body.innerHTML = ""; localStorage.clear() })
afterEach(() => vi.useRealTimers())
const click = (el: Element) => act(async () => { (el as HTMLElement).click() })
const key = (k: string, target: EventTarget = document) => act(async () => { target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })) })
const type = (el: HTMLInputElement | HTMLTextAreaElement, v: string) => act(async () => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, v)
  el.dispatchEvent(new Event("input", { bubbles: true }))
})
const buttons = (el: Element) => Array.from(el.querySelectorAll("button")) as HTMLButtonElement[]
const byText = (el: Element, t: string) => buttons(el).find((b) => (b.textContent || "").includes(t))!
const px = (v: string) => parseFloat(v)
const ALL = { TeamCards, CertList, FaqList, ContactDock, MailForm, GuideQuiz, Checklist }

describe("공통", () => {
  it.each(Object.entries(ALL))("%s: 설정 칸을 모두 비워도 깨지지 않음(게시·편집 화면)", async (_n, Comp: any) => {
    await expect(mount(Comp, emptied(Comp))).resolves.toBeTruthy()
    const m = await mount(Comp, emptied(Comp), "canvas"); expect(m.text().length).toBeGreaterThan(5)
  })
  it.each(Object.entries(ALL))("%s: 편집 화면에서 타이머 없음, 오류 없음", async (_n, Comp: any) => {
    vi.clearAllTimers(); const err = vi.spyOn(console, "error").mockImplementation(() => {})
    await mount(Comp, {}, "canvas"); expect(vi.getTimerCount()).toBe(0); expect(err).not.toHaveBeenCalled(); err.mockRestore()
  })
  it.each(Object.entries(ALL))("%s: 설정 칸 제목이 한국어, 글꼴 칸이 Font", (n) => {
    const c = controls[n]; expect(c).toBeTruthy(); expect(c.font.type).toBe("Font"); expect(c.font.controls).toBe("extended")
    for (const v of Object.values(c) as any[]) expect(v.title).toMatch(/[가-힣]/)
  })
})

describe("27 함께 일하는 사람", () => {
  it("사진이 없으면 이름 첫 글자가 나온다", async () => {
    const m = await mount(TeamCards)
    const ini = Array.from(m.el.querySelectorAll("[data-initial]")).map((e) => e.textContent)
    expect(ini).toEqual(["김", "이", "박"]); expect(m.el.querySelector("img")).toBeNull(); expect(m.text()).toContain("김예시"); expect(m.text()).toContain("대표")
  })
  it("영어 이름은 대문자 첫 글자, 사진이 있으면 사진", async () => {
    const m = await mount(TeamCards, { people: [{ name: "alex", role: "Dev" }, { name: "김예시", photo: { src: "https://example.com/a.jpg" } }] })
    expect(m.el.querySelector("[data-initial]")!.textContent).toBe("A"); expect(m.el.querySelector("img")!.getAttribute("src")).toBe("https://example.com/a.jpg")
  })
  it("사진이 열리지 않으면 첫 글자로 바뀐다", async () => {
    const m = await mount(TeamCards, { people: [{ name: "최예시", photo: "https://example.com/broken.jpg" }] })
    await act(async () => { m.el.querySelector("img")!.dispatchEvent(new Event("error")) })
    expect(m.el.querySelector("img")).toBeNull(); expect(m.el.querySelector("[data-initial]")!.textContent).toBe("최")
  })
  it("목록으로 읽히고, 이름이 비면 편집 화면에 안내", async () => {
    expect((await mount(TeamCards)).el.querySelectorAll("li").length).toBe(3)
    expect((await mount(TeamCards, { people: [{ role: "상담" }] }, "canvas")).text()).toContain("이름이 빈 사람")
  })
  it("빈 목록: 게시 화면은 비고 편집 화면은 안내", async () => {
    expect((await mount(TeamCards, { people: [] })).el.innerHTML).toBe("")
    expect((await mount(TeamCards, { people: [] }, "canvas")).text()).toContain("넣어 주세요")
  })
})

describe("28 자격·인증 보기", () => {
  it("그림이 없어도 글만으로 보인다", async () => {
    const m = await mount(CertList)
    expect(m.text()).toContain("예시 자격 이름"); expect(m.text()).toContain("번호 0000-0000"); expect(m.text()).toContain("발급 기관 예시 기관")
    expect(m.el.querySelector("img")).toBeNull(); expect(m.el.querySelector("button")).toBeNull()
  })
  it("그림을 누르면 크게, Esc로 닫히고 선택이 되돌아온다", async () => {
    const m = await mount(CertList, { items: [{ name: "가 자격", number: "1", org: "가 기관", image: { src: "https://example.com/c.png" } }] })
    const b = m.el.querySelector("button")!; expect(b.getAttribute("aria-label")).toBe("가 자격 크게 보기"); expect(px(b.style.minHeight)).toBeGreaterThanOrEqual(44); expect(px(b.style.minWidth)).toBeGreaterThanOrEqual(44)
    b.focus(); await click(b)
    const d = m.el.querySelector('[role="dialog"]')!; expect(d.getAttribute("aria-modal")).toBe("true"); expect(d.querySelector("img")!.getAttribute("src")).toBe("https://example.com/c.png")
    expect(document.getElementById(d.getAttribute("aria-labelledby")!)!.textContent).toBe("가 자격")
    const close = d.querySelector("button")!; expect(document.activeElement).toBe(close); expect(close.style.width).toBe("44px")
    await key("Tab"); expect(document.activeElement).toBe(close)
    await key("Escape"); expect(m.el.querySelector('[role="dialog"]')).toBeNull(); expect(document.activeElement).toBe(b)
  })
  it("닫기 단추·바깥 누르기로도 닫힘", async () => {
    const m = await mount(CertList, { items: [{ name: "가", image: "https://example.com/c.png" }] })
    await click(m.el.querySelector("button")!); await click(m.el.querySelector('[role="dialog"] button')!); expect(m.el.querySelector('[role="dialog"]')).toBeNull()
    await click(m.el.querySelector("button")!); const back = m.el.querySelector('[role="dialog"]')!.parentElement!
    await act(async () => { back.dispatchEvent(new MouseEvent("click", { bubbles: true })) }); expect(m.el.querySelector('[role="dialog"]')).toBeNull()
  })
  it("편집 화면에서는 창이 뜨지 않음", async () => {
    const m = await mount(CertList, { items: [{ name: "가", image: "https://example.com/c.png" }] }, "canvas"); await click(m.el.querySelector("button")!); expect(m.el.querySelector('[role="dialog"]')).toBeNull()
  })
})

describe("29 자주 묻는 질문", () => {
  it("누르면 펼쳐지고 aria-expanded가 바뀐다", async () => {
    const m = await mount(FaqList); const q = byText(m.el, "주차할 수 있나요?")
    expect(q.getAttribute("aria-expanded")).toBe("false"); const a = document.getElementById(q.getAttribute("aria-controls")!)!; expect(a.hidden).toBe(true)
    await click(q); expect(q.getAttribute("aria-expanded")).toBe("true"); expect(a.hidden).toBe(false); expect(a.textContent).toContain("주차 안내")
    expect(px(q.style.minHeight)).toBeGreaterThanOrEqual(44)
  })
  it("분류별 제목", async () => { const t = (await mount(FaqList)).el.querySelectorAll("h3"); expect(Array.from(t).map((h) => h.textContent)).toEqual(["이용 안내", "예약"]) })
  it("찾기: 띄어쓰기와 상관없이 찾는다", async () => {
    const m = await mount(FaqList); const input = m.el.querySelector("input")!
    expect(m.el.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("질문 찾기")
    await type(input, "예약 취소"); expect(m.text()).toContain("예약을 바꾸거나 취소하려면요?"); expect(m.text()).not.toContain("주차할 수"); expect(m.text()).toContain("1개 찾았어요")
    await type(input, "주차 할"); expect(m.text()).toContain("주차할 수 있나요?")
  })
  it("찾은 것이 없으면 문의할 곳을 알려 준다", async () => {
    const m = await mount(FaqList); await type(m.el.querySelector("input")!, "환불")
    const box = m.el.querySelector("[data-noresult]")!; expect(box.textContent).toContain("찾는 질문이 없어요."); expect(box.textContent).toContain("가게로 직접 물어봐 주세요.")
    const a = box.querySelector("a")!; expect(a.getAttribute("href")).toBe("tel:01000000000"); expect(a.textContent).toBe("010-0000-0000 전화하기")
  })
  it("문의 링크가 비어도 안내 글은 나오고, 위험한 링크는 받지 않음", async () => {
    let m = await mount(FaqList, { contactLink: "" }); await type(m.el.querySelector("input")!, "없는말"); expect(m.text()).toContain("가게로 직접 물어봐 주세요."); expect(m.el.querySelector("a")).toBeNull()
    m = await mount(FaqList, { contactLink: "javascript:alert(1)" }); await type(m.el.querySelector("input")!, "없는말"); expect(m.el.querySelector("a")).toBeNull()
  })
})

describe("30 떠 있는 문의 단추", () => {
  it("누르면 전화·카카오톡·메일이 펼쳐지고 Esc로 닫힘", async () => {
    const m = await mount(ContactDock, { kakao: "https://pf.kakao.com/_000000/chat" }); const main = m.el.querySelector("button")!
    expect(main.getAttribute("aria-expanded")).toBe("false"); expect(px(main.style.height)).toBeGreaterThanOrEqual(44)
    main.focus(); await click(main); expect(main.getAttribute("aria-expanded")).toBe("true")
    const links = Array.from(m.el.querySelectorAll("a")).map((a) => a.getAttribute("href")); expect(links).toEqual(["tel:01000000000", "https://pf.kakao.com/_000000/chat", "mailto:example@example.com"])
    expect(document.getElementById(main.getAttribute("aria-controls")!)).toBeTruthy()
    expect(m.el.querySelectorAll("a")[1].getAttribute("rel")).toContain("noopener")
    await key("Escape"); expect(main.getAttribute("aria-expanded")).toBe("false"); expect(m.el.querySelector("a")).toBeNull(); expect(document.activeElement).toBe(main)
  })
  it("바깥을 누르면 닫힘", async () => {
    const m = await mount(ContactDock); await click(m.el.querySelector("button")!); expect(m.el.querySelector("a")).toBeTruthy()
    await act(async () => { document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })) }); expect(m.el.querySelector("a")).toBeNull()
  })
  it("오른쪽 아래 고정, 안전 영역을 더함", async () => {
    const css = (await mount(ContactDock)).el.querySelector("style")!.textContent!
    expect(css).toMatch(/\.lbf-dock\{position:fixed;right:calc\(16px \+ env\(safe-area-inset-right\)\);bottom:calc\(16px \+ env\(safe-area-inset-bottom\)\)/)
  })
  it("본문의 마지막 버튼을 가리지 않는다: 페이지 끝에 단추보다 높은 빈 자리를 더함", async () => {
    const m = await mount(ContactDock); const sp = document.querySelector("[data-lbf-dock-space]")!
    expect(sp).toBeTruthy(); expect(sp.parentElement).toBe(document.body); expect(document.body.lastElementChild).toBe(sp); expect(sp.getAttribute("aria-hidden")).toBe("true")
    const s = sp.getAttribute("style")!; expect(s).toContain("env(safe-area-inset-bottom)")
    const space = Number(s.match(/calc\((\d+)px/)![1]); const btn = px(m.el.querySelector("button")!.style.height)
    expect(space).toBeGreaterThan(btn + 16) // 단추 높이 + 화면 끝 간격보다 크다
    await m.unmount(); expect(document.querySelector("[data-lbf-dock-space]")).toBeNull()
  })
  it("여백 끄기·편집 화면에서는 빈 자리를 더하지 않고 고정하지 않음", async () => {
    await mount(ContactDock, { keepSpace: false }); expect(document.querySelector("[data-lbf-dock-space]")).toBeNull()
    document.body.innerHTML = ""; const m = await mount(ContactDock, {}, "canvas"); expect(document.querySelector("[data-lbf-dock-space]")).toBeNull()
    expect(m.el.firstElementChild!.className).toBe("lbf-dock-still"); await click(m.el.querySelector("button")!); expect(m.el.querySelector("a")).toBeNull(); expect(m.text()).toContain("오른쪽 아래")
  })
  it("보일 것 끄기, 주소 확인", async () => {
    let m = await mount(ContactDock, { showPhone: false }); await click(m.el.querySelector("button")!); expect(Array.from(m.el.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual(["mailto:example@example.com"])
    m = await mount(ContactDock, { kakao: "javascript:alert(1)" }); await click(m.el.querySelector("button")!); expect(m.el.querySelectorAll("a").length).toBe(2)
    expect((await mount(ContactDock, { showPhone: false, showMail: false })).el.innerHTML).toBe("")
    expect((await mount(ContactDock, { kakao: "http://x" }, "canvas")).text()).toContain("https:// 로 시작")
  })
})

describe("31 메일 글 채우기", () => {
  let opened: string[] = []
  beforeEach(() => { opened = []; vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { opened.push(this.href) }) })
  afterEach(() => vi.restoreAllMocks())
  it("'메일 앱에서 보내기를 눌러야 전달돼요'가 늘 보인다", async () => {
    expect((await mount(MailForm)).text()).toContain("메일 앱에서 보내기를 눌러야 전달돼요.")
    expect((await mount(MailForm, { notice: "" })).text()).toContain("메일 앱에서 보내기를 눌러야 전달돼요.")
    const m = await mount(MailForm); const f = m.el.querySelectorAll("input, textarea") as any
    await type(f[0], "김예시"); await type(f[2], "문의"); await act(async () => { m.el.querySelector("form")!.requestSubmit() })
    expect(m.text()).toContain("메일 앱에서 보내기를 눌러야 전달돼요.")
  })
  it("채운 글로 메일 앱 주소(mailto)를 만들고 서버로 보내지 않는다", async () => {
    const fetchSpy = vi.fn(); (globalThis as any).fetch = fetchSpy
    const m = await mount(MailForm); const f = m.el.querySelectorAll("input, textarea") as any
    await type(f[0], "김예시"); await type(f[1], "010-0000-0000"); await type(f[2], "첫 줄\n둘째 줄 & ?")
    await act(async () => { m.el.querySelector("form")!.requestSubmit() })
    expect(opened.length).toBe(1); const u = opened[0]; expect(u.startsWith("mailto:example@example.com?subject=")).toBe(true)
    const q = new URLSearchParams(u.split("?")[1]); expect(q.get("subject")).toBe("홈페이지 문의")
    expect(q.get("body")).toBe("이름: 김예시\r\n\r\n연락처: 010-0000-0000\r\n\r\n문의 내용:\r\n첫 줄\r\n둘째 줄 & ?")
    expect(fetchSpy).not.toHaveBeenCalled(); expect(m.el.querySelector("form")!.getAttribute("action")).toBeNull()
    expect(m.text()).toContain("메일 앱을 열었어요."); expect(m.el.querySelector('[role="status"] a')!.getAttribute("href")).toBe(u)
  })
  it("꼭 적을 칸이 비면 열지 않고 그 칸으로 선택을 옮긴다", async () => {
    const m = await mount(MailForm); const f = m.el.querySelectorAll("input, textarea") as any
    await type(f[0], "김예시"); await act(async () => { m.el.querySelector("form")!.requestSubmit() })
    expect(opened.length).toBe(0); expect(document.activeElement).toBe(f[2]); expect(f[2].getAttribute("aria-invalid")).toBe("true")
    expect(document.getElementById(f[2].getAttribute("aria-describedby"))!.textContent).toBe("꼭 적어 주세요.")
  })
  it("칸마다 이름표, 단추 44px 이상", async () => {
    const m = await mount(MailForm); for (const f of Array.from(m.el.querySelectorAll("input, textarea"))) expect(m.el.querySelector(`label[for="${f.id}"]`)).toBeTruthy()
    const b = m.el.querySelector("button")!; expect(b.type).toBe("submit"); expect(px(b.style.minHeight)).toBeGreaterThanOrEqual(44)
    expect(m.el.querySelector('input[type="tel"]')).toBeTruthy()
  })
  it("받을 메일이 잘못되면 안내, 편집 화면에서는 열지 않음", async () => {
    expect((await mount(MailForm, { to: "abc" })).text()).toContain("받을 메일 주소를 넣어")
    const m = await mount(MailForm, {}, "canvas"); expect(m.text()).toContain("예시 메일이에요"); await act(async () => { m.el.querySelector("form")!.requestSubmit() }); expect(opened.length).toBe(0)
  })
})

describe("32 상황별 안내", () => {
  it("답하면 맞는 결과가 나온다", async () => {
    const m = await mount(GuideQuiz); expect(m.text()).toContain("1 / 2"); expect(m.text()).toContain("어떤 맛이 좋아요?")
    await click(byText(m.el, "진한 맛")); expect(m.text()).toContain("2 / 2"); await click(byText(m.el, "차갑게"))
    expect(m.el.querySelector("[data-result]")!.textContent).toBe("콜드브루")
  })
  it("뒤로 가서 답을 바꿀 수 있다", async () => {
    const m = await mount(GuideQuiz); await click(byText(m.el, "진한 맛")); await click(byText(m.el, "차갑게"))
    await click(byText(m.el, "뒤로")); expect(m.text()).toContain("따뜻하게, 차갑게?"); expect(byText(m.el, "차갑게").getAttribute("aria-pressed")).toBe("true")
    await click(byText(m.el, "뒤로")); expect(m.text()).toContain("어떤 맛이 좋아요?"); expect(byText(m.el, "진한 맛").getAttribute("aria-pressed")).toBe("true")
    await click(byText(m.el, "부드러운 맛")); expect(byText(m.el, "차갑게").getAttribute("aria-pressed")).toBe("true"); await click(byText(m.el, "따뜻하게"))
    expect(m.el.querySelector("[data-result]")!.textContent).toBe("카페 라테")
  })
  it("넘어가면 제목으로 선택이 옮겨진다, 처음부터 다시", async () => {
    const m = await mount(GuideQuiz); expect(document.activeElement).toBe(document.body)
    await click(byText(m.el, "진한 맛")); expect(document.activeElement!.textContent).toBe("따뜻하게, 차갑게?")
    await click(byText(m.el, "따뜻하게")); expect(document.activeElement!.textContent).toBe("이런 걸 추천해요")
    await click(byText(m.el, "처음부터 다시")); expect(m.text()).toContain("1 / 2"); expect(buttons(m.el).every((b) => b.getAttribute("aria-pressed") !== "true")).toBe(true)
  })
  it("맞는 결과가 없으면 안내, 질문은 4개까지", async () => {
    const m = await mount(GuideQuiz, { results: [{ name: "가", match: "없는 답" }] }); await click(byText(m.el, "진한 맛")); await click(byText(m.el, "차갑게"))
    expect(m.text()).toContain("딱 맞는 것을 찾지 못했어요")
    const qs = Array.from({ length: 5 }, (_, i) => ({ question: `질문${i + 1}`, answers: "예\n아니요" }))
    const n = await mount(GuideQuiz, { questions: qs }); expect(n.text()).toContain("1 / 4"); expect((await mount(GuideQuiz, { questions: qs }, "canvas")).text()).toContain("4개까지만")
  })
  it("답 단추 크기·쉼표로 나눈 답", async () => {
    const m = await mount(GuideQuiz, { questions: [{ question: "Q", answers: "가, 나, 다" }] }); const bs = buttons(m.el); expect(bs.map((b) => b.textContent)).toEqual(["가", "나", "다"]); expect(px(bs[0].style.minHeight)).toBeGreaterThanOrEqual(44)
    await click(bs[0]); expect(px(byText(m.el, "뒤로").style.minHeight)).toBeGreaterThanOrEqual(44)
  })
})

describe("33 준비물 확인표", () => {
  it("누르면 확인되고 다시 와도 남아 있다", async () => {
    const m = await mount(Checklist); const b = buttons(m.el); expect(b[0].getAttribute("role")).toBe("checkbox"); expect(b[0].getAttribute("aria-checked")).toBe("false")
    await click(b[0]); await click(b[2]); expect(b[0].getAttribute("aria-checked")).toBe("true"); expect(m.text()).toContain("3개 중 2개 확인했어요")
    await m.unmount(); document.body.innerHTML = ""
    const again = await mount(Checklist); expect(buttons(again.el).map((x) => x.getAttribute("aria-checked"))).toEqual(["true", "false", "true"])
    await click(buttons(again.el)[0]); const third = await mount(Checklist); expect(buttons(third.el).map((x) => x.getAttribute("aria-checked"))).toEqual(["false", "false", "true"])
  })
  it("항목을 바꾸면 새 확인표", async () => { const m = await mount(Checklist); await click(buttons(m.el)[0]); expect(buttons((await mount(Checklist, { items: [{ title: "다른 것" }] })).el)[0].getAttribute("aria-checked")).toBe("false") })
  it("저장이 막혀도 누르면 표시된다", async () => {
    const g = Storage.prototype.getItem, s = Storage.prototype.setItem; Storage.prototype.getItem = () => { throw new Error("x") }; Storage.prototype.setItem = () => { throw new Error("x") }
    try { const m = await mount(Checklist); await click(buttons(m.el)[1]); expect(buttons(m.el)[1].getAttribute("aria-checked")).toBe("true") } finally { Storage.prototype.getItem = g; Storage.prototype.setItem = s }
  })
  it("인쇄하면 깔끔하게 한 장: 인쇄 전용 규칙", async () => {
    const m = await mount(Checklist); const css = m.el.querySelector("style")!.textContent!
    const print = css.slice(css.indexOf("@media print"))
    expect(print).toContain(".lbf-chk{background:#fff!important;color:#000!important;padding:0!important") // 바탕·여백 없이 흰 종이에 검은 글
    expect(print).toContain("font-size:11pt") // 글자를 줄여 한 장에
    expect(print).toMatch(/\.lbf-chk\{[^}]*page-break-inside:avoid/) // 표 전체를 한 장에 두려 함
    expect(print).toMatch(/\.lbf-chk li\{[^}]*break-inside:avoid/) // 항목이 쪽 사이에서 잘리지 않음
    expect(print).toContain(".lbf-chk .lbf-noprint{display:none!important}") // 화면 안내 글은 빠짐
    expect(m.el.querySelector(".lbf-noprint")!.textContent).toContain("이 기기에만")
    expect(print).toContain(".lbf-chk .lbf-chk-box{width:12pt!important;height:12pt!important;border:1pt solid #000") // 확인 칸이 종이에서도 보임
  })
  it("확인 단추 44px 이상", async () => {
    const b = buttons((await mount(Checklist)).el)[0]; expect(px(b.style.minHeight)).toBeGreaterThanOrEqual(44)
  })
})

describe("기본 색 대비 4.5 이상", () => {
  it.each([
    [TeamCards, "textColor", "color"], [TeamCards, "roleColor", "color"], [TeamCards, "initialTextColor", "initialColor"],
    [CertList, "textColor", "color"], [CertList, "subColor", "color"],
    [FaqList, "textColor", "color"], [FaqList, "textColor", "openColor"],
    [ContactDock, "textColor", "color"], [ContactDock, "panelTextColor", "panelColor"],
    [MailForm, "textColor", "color"], [MailForm, "buttonTextColor", "buttonColor"], [MailForm, "errorColor", "color"],
    [GuideQuiz, "textColor", "color"], [GuideQuiz, "answerTextColor", "answerColor"], [GuideQuiz, "pickedTextColor", "pickedColor"],
    [Checklist, "textColor", "color"], [Checklist, "subColor", "color"], [Checklist, "checkTextColor", "checkColor"],
  ] as any)("%#", (Comp: any, fg: string, bg: string) => { expect(contrast(Comp.defaultProps[fg], Comp.defaultProps[bg])).toBeGreaterThanOrEqual(4.5) })
  it("입력 칸 테두리·확인 칸 테두리는 3 이상(글자 아닌 것)", () => { expect(contrast(MailForm.defaultProps.lineColor, "#FFFFFF")).toBeGreaterThanOrEqual(3); expect(contrast("#6B7060", "#FFFFFF")).toBeGreaterThanOrEqual(3) })
})
