// 알레르기로 거르기 (LAYOUT BENCH 무료 플러그인) v1.0
// "우유 빼고 보기"처럼 재료 단추를 누르면 그 재료가 든 메뉴가 빠진다. "정확한 것은 가게에 물어봐 주세요" 안내는 늘 보인다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const NOTE = "정확한 것은 가게에 물어봐 주세요. 적힌 재료는 가게가 알려 준 것이에요."
const UNKNOWN = "재료가 적혀 있지 않아요. 가게에 꼭 물어봐 주세요"
const NONE = "알레르기 재료 없음(가게 확인)"
const clean = (s) => String(s || "").trim()
// "우유, 밀·달걀" → ["우유", "밀", "달걀"]. "없음"은 재료가 아니라 가게가 확인했다는 표시라 뺀다.
const splitList = (s) =>
    String(s || "")
        .split(/[,，、·/()（）]+/)
        .map((x) => x.trim())
        .filter((x) => x && x !== "없음")
// 재료 칸이 비었으면 '모름', "없음"만 적었으면 '가게가 없다고 확인함'
const isNone = (s) => clean(s) === "없음"

// 같은 재료를 다르게 적은 말. "계란"이라고 적은 메뉴도 "달걀 빼고 보기"에서 빠져야 한다.
const SAME = { 계란: "달걀", 난류: "달걀", 밀가루: "밀", 소맥: "밀", 콩: "대두", 유제품: "우유", 피넛: "땅콩" }
// 앞 재료가 들어가는 것들
const PARTS = {
    우유: ["치즈", "버터", "크림", "생크림", "연유", "분유", "요거트", "요구르트"],
    대두: ["두부", "두유", "된장", "간장"],
    밀: ["간장", "빵가루"],
    견과류: ["아몬드", "호두", "잣", "캐슈넛", "피스타치오", "헤이즐넛", "피칸", "마카다미아"],
}
const base = (w) => SAME[w] || w
const same = (w, a) => {
    const x = base(w), y = base(a)
    return x === y || (PARTS[x] || []).includes(y) || (PARTS[y] || []).includes(x)
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function AllergyFilter(props) {
    const { title, allergens, items, buttonText, containsText, noneText, unknownText, unknownGroupText, countText, emptyText, note, font, color, textColor, cardColor, lineColor, activeColor, activeTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const menu = (Array.isArray(items) ? items : []).filter((it) => it && (clean(it.name) || clean(it.price) || clean(it.desc)))
    const withList = menu.map((it) => {
        const list = splitList(it.allergens)
        return { ...it, list, unknown: list.length === 0 && !isNone(it.allergens) }
    })
    // 재료 칸을 비우면 메뉴에 적힌 재료를 차례대로 모아 단추로 쓴다.
    const given = (Array.isArray(allergens) ? allergens : []).map(clean).filter(Boolean)
    // 단추에 없는 재료가 메뉴에 적혀 있으면 단추를 저절로 더한다(거를 수 없는 재료가 남지 않게).
    const names = []
    for (const a of [...given, ...withList.flatMap((it) => it.list)]) if (!names.includes(a) && (given.includes(a) || !names.some((n) => same(a, n)))) names.push(a)
    const [off, setOff] = useState([])
    const active = off.filter((a) => names.includes(a))
    // 거르는 중이면 재료를 안 적은 메뉴는 거른 목록에 섞지 않고 맨 아래에 따로 묶는다(먹어도 되는 것처럼 보이지 않게).
    const filtering = active.length > 0
    const shown = withList.filter((it) => (filtering ? !it.unknown && !it.list.some((w) => active.some((a) => same(w, a))) : true))
    const unknownItems = filtering ? withList.filter((it) => it.unknown) : []
    const unknownCount = withList.filter((it) => it.unknown).length
    const noteText = clean(note) || NOTE // 이 안내는 늘 보이게 한다
    const toggle = (a) => setOff((o) => (o.includes(a) ? o.filter((x) => x !== a) : [...o, a]))
    const label = (a) => (clean(buttonText) || "{재료} 빼고 보기").replace("{재료}", a)

    const card = (it, i) => (
        <li key={i} style={{ minWidth: 0, padding: 12, border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 20), background: cardColor }}>
            <p style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "2px 10px", margin: 0, overflowWrap: "anywhere" }}>
                <strong style={{ minWidth: 0 }}>{clean(it.name) || "메뉴"}</strong>
                {clean(it.price) ? <span>{clean(it.price)}</span> : null}
            </p>
            {clean(it.desc) ? <p style={{ margin: "4px 0 0", fontSize: "0.9em", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{clean(it.desc)}</p> : null}
            <p style={{ margin: "6px 0 0", fontSize: "0.9em", fontWeight: it.unknown ? 700 : 400, overflowWrap: "anywhere" }}>
                {it.list.length ? `${clean(containsText) || "들어간 재료"}: ${it.list.join(", ")}` : it.unknown ? clean(unknownText) || UNKNOWN : clean(noneText) || NONE}
            </p>
        </li>
    )
    const grid = { listStyle: "none", margin: "10px 0 0", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 220px), 1fr))", gap: 10 }

    return (
        <div className="lbf-allergy" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-allergy button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {clean(title) ? <h3 style={{ margin: "0 0 12px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{clean(title)}</h3> : null}
            <p style={{ margin: "0 0 12px", padding: "10px 12px", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), fontWeight: 600, overflowWrap: "anywhere" }}>{noteText}</p>
            {names.length > 0 ? (
                <div role="group" aria-label="빼고 볼 재료" style={{ display: "flex", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
                    {names.map((a) => {
                        const on = active.includes(a)
                        return (
                            <button
                                key={a}
                                type="button"
                                aria-pressed={on}
                                onClick={() => toggle(a)}
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    minHeight: 44,
                                    minWidth: 44,
                                    maxWidth: "100%",
                                    padding: "8px 14px",
                                    border: `1px solid ${on ? activeColor : lineColor}`,
                                    borderRadius: Math.min(radius, 999),
                                    background: on ? activeColor : cardColor,
                                    color: on ? activeTextColor : textColor,
                                    font: "inherit",
                                    fontWeight: on ? 700 : 500,
                                    cursor: "pointer",
                                    overflowWrap: "anywhere",
                                }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
                                    {on ? <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />}
                                </svg>
                                <span style={{ minWidth: 0 }}>{label(a)}</span>
                            </button>
                        )
                    })}
                </div>
            ) : null}
            <p role="status" aria-live="polite" style={{ margin: "12px 0 0", fontSize: "0.92em", overflowWrap: "anywhere" }}>
                {menu.length === 0 ? (onCanvas ? "오른쪽 칸에 메뉴와 알레르기 재료를 넣어 주세요." : "") : shown.length ? String(countText || "").replace("{개수}", String(shown.length)) : clean(emptyText) || "고른 재료를 빼면 남는 메뉴가 없어요."}
            </p>
            {shown.length > 0 ? <ul style={grid}>{shown.map(card)}</ul> : null}
            {unknownItems.length > 0 ? (
                <section aria-label="재료를 확인하지 못한 메뉴" style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${lineColor}` }}>
                    <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>{(clean(unknownGroupText) || "재료를 확인하지 못한 메뉴 {개수}개").replace("{개수}", String(unknownItems.length))}</p>
                    <ul style={grid}>{unknownItems.map(card)}</ul>
                </section>
            ) : null}
            {onCanvas && unknownCount > 0 ? (
                <p style={{ margin: "10px 0 0", fontSize: 13, overflowWrap: "anywhere" }}>재료를 적지 않은 메뉴가 {unknownCount}개 있어요. 손님에게는 "가게에 꼭 물어봐 주세요"로 보이고, 거를 때는 따로 묶여요. 들어 있는 재료가 정말 없으면 "없음"이라고 적어 주세요.</p>
            ) : null}
        </div>
    )
}

AllergyFilter.defaultProps = {
    title: "알레르기 재료로 거르기",
    allergens: ["우유", "달걀", "밀", "대두", "땅콩", "견과류"],
    items: [
        { name: "예시 라떼", price: "5,000원", allergens: "우유", desc: "" },
        { name: "예시 샌드위치", price: "7,500원", allergens: "밀, 달걀, 우유", desc: "" },
        { name: "예시 샐러드", price: "8,000원", allergens: "대두", desc: "" },
        { name: "예시 쿠키", price: "3,000원", allergens: "밀, 달걀, 견과류", desc: "" },
    ],
    buttonText: "{재료} 빼고 보기",
    containsText: "들어간 재료",
    noneText: NONE,
    unknownText: UNKNOWN,
    unknownGroupText: "재료를 확인하지 못한 메뉴 {개수}개",
    countText: "메뉴 {개수}개",
    emptyText: "고른 재료를 빼면 남는 메뉴가 없어요.",
    note: NOTE,
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    activeColor: "#24281C",
    activeTextColor: "#FFFFFF",
    radius: 14,
    padding: 16,
}

addPropertyControls(AllergyFilter, {
    title: { type: ControlType.String, title: "제목", defaultValue: "알레르기 재료로 거르기", description: "비우면 제목 없이 보여요." },
    allergens: {
        type: ControlType.Array,
        title: "재료 단추",
        description: "비우면 메뉴에 적힌 재료가 차례대로 단추가 돼요. 메뉴의 재료와 글자가 똑같아야 걸러져요.",
        control: { type: ControlType.String, placeholder: "우유" },
    },
    items: {
        type: ControlType.Array,
        title: "메뉴",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", defaultValue: "예시 메뉴" },
                price: { type: ControlType.String, title: "값", defaultValue: "", placeholder: "5,000원" },
                allergens: { type: ControlType.String, title: "알레르기 재료", defaultValue: "", placeholder: "우유, 밀, 달걀", description: "쉼표로 나눠 적어요. 들어 있는 재료가 없으면 \"없음\"이라고 적어요." },
                desc: { type: ControlType.String, title: "설명", defaultValue: "", displayTextArea: true },
            },
        },
    },
    buttonText: { type: ControlType.String, title: "단추 글", defaultValue: "{재료} 빼고 보기", description: "{재료} 자리에 재료 이름이 들어가요." },
    containsText: { type: ControlType.String, title: "들어간 재료 글", defaultValue: "들어간 재료" },
    noneText: { type: ControlType.String, title: "재료 없음 글", defaultValue: NONE, description: "메뉴의 재료 칸에 \"없음\"이라고 적었을 때 보여요." },
    unknownText: { type: ControlType.String, title: "재료를 안 적었을 때 글", defaultValue: UNKNOWN },
    unknownGroupText: { type: ControlType.String, title: "확인 못 한 메뉴 묶음 글", defaultValue: "재료를 확인하지 못한 메뉴 {개수}개", description: "거르는 중일 때 재료를 안 적은 메뉴를 맨 아래에 따로 묶어요." },
    countText: { type: ControlType.String, title: "개수 글", defaultValue: "메뉴 {개수}개", description: "{개수} 자리에 보이는 메뉴 수가 들어가요." },
    emptyText: { type: ControlType.String, title: "남는 메뉴가 없을 때 글", defaultValue: "고른 재료를 빼면 남는 메뉴가 없어요." },
    note: { type: ControlType.String, title: "안내 글", defaultValue: NOTE, description: "비우면 처음 글이 나와요. 이 안내는 늘 보여요.", displayTextArea: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드·단추 색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    activeColor: { type: ControlType.Color, title: "누른 단추 색", defaultValue: "#24281C" },
    activeTextColor: { type: ControlType.Color, title: "누른 단추 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
