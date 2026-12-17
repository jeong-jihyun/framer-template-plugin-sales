// 자주 묻는 질문 (LAYOUT BENCH 무료 플러그인) v1.0
// 누르면 답이 펼쳐지는 질문 목록과 찾기 칸. 찾은 질문이 없으면 어디로 물어보면 되는지 알려 준다.
import { useId, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s || "").trim()
const squash = (s) => String(s || "").toLowerCase().replace(/\s+/g, "")
// 띄어 쓴 낱말이 모두 질문·답·분류 안에 있으면 맞는 것으로 본다. "주차 할"과 "주차할"은 같게 본다.
function matches(item, query) {
    const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return true
    const hay = squash(item.question) + "|" + squash(item.answer) + "|" + squash(item.category)
    return words.every((w) => hay.includes(w))
}
const safeLink = (s) => {
    const v = String(s || "").trim()
    return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(v) ? v : ""
}
function Chevron({ open }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", transform: open ? "rotate(180deg)" : "none" }}>
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 600
 */
export default function FaqList(props) {
    const { items, showSearch, searchLabel, searchPlaceholder, foundText, noResultText, contactText, contactLink, contactLinkText, font, color, textColor, openColor, lineColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [query, setQuery] = useState("")
    const [opened, setOpened] = useState({})
    const uid = useId()
    const all = (items || []).map((it, i) => ({ ...(it || {}), i })).filter((it) => clean(it.question))
    const shown = showSearch ? all.filter((it) => matches(it, query)) : all
    const searching = showSearch && clean(query) !== ""

    if (all.length === 0)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 질문과 답을 넣어 주세요.
            </div>
        ) : null

    // 분류를 적었으면 분류마다 제목을 달고, 적은 순서대로 묶는다.
    const groups = []
    for (const it of shown) {
        const cat = clean(it.category)
        let g = groups.find((x) => x.cat === cat)
        if (!g) groups.push((g = { cat, list: [] }))
        g.list.push(it)
    }
    const url = safeLink(contactLink)
    const line = `1px solid ${lineColor}`

    return (
        <div className="lbf-faq" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", color: textColor }}>
            <style>{`.lbf-faq button:focus-visible,.lbf-faq a:focus-visible,.lbf-faq input:focus-visible{outline:3px solid ${textColor || "#24281C"};outline-offset:2px}`}</style>
            {showSearch && (
                <div style={{ marginBottom: 16 }}>
                    <label htmlFor={uid + "q"} style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                        {searchLabel || "질문 찾기"}
                    </label>
                    <input
                        id={uid + "q"}
                        type="search"
                        value={query}
                        placeholder={searchPlaceholder}
                        onChange={(e) => setQuery(e.target.value)}
                        style={{ width: "100%", boxSizing: "border-box", minHeight: 48, padding: "10px 14px", font: "inherit", color: "inherit", background: color, border: "1px solid #8A8F80", borderRadius: Math.min(radius, 12) }}
                    />
                </div>
            )}
            <p role="status" aria-live="polite" style={{ margin: searching ? "0 0 10px" : 0, fontSize: "0.94em" }}>
                {searching && shown.length > 0 ? String(foundText || "{개수}개 찾았어요").replace("{개수}", String(shown.length)) : ""}
            </p>
            {groups.map((g, gi) => (
                <section key={gi} style={{ marginTop: gi ? 20 : 0 }}>
                    {g.cat && <h3 style={{ margin: "0 0 8px", fontSize: "1em", fontWeight: 700 }}>{g.cat}</h3>}
                    <div style={{ background: color, border: line, borderRadius: radius, overflow: "hidden" }}>
                        {g.list.map((it, k) => {
                            const isOpen = !!opened[it.i]
                            const id = `${uid}a${it.i}`
                            return (
                                <div key={it.i} style={{ borderTop: k ? line : "none" }}>
                                    <h4 style={{ margin: 0, font: "inherit" }}>
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            aria-controls={id}
                                            onClick={() => setOpened((o) => ({ ...o, [it.i]: !o[it.i] }))}
                                            style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", boxSizing: "border-box", border: 0, background: isOpen ? openColor : "transparent", color: "inherit", font: "inherit", fontWeight: 700, textAlign: "left", cursor: "pointer" }}
                                        >
                                            <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{clean(it.question)}</span>
                                            <Chevron open={isOpen} />
                                        </button>
                                    </h4>
                                    <div id={id} role="region" aria-label={clean(it.question)} hidden={!isOpen} style={{ padding: "4px 16px 16px", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                                        {clean(it.answer)}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </section>
            ))}
            {shown.length === 0 && (
                <div data-noresult="" style={{ padding: 16, background: color, border: line, borderRadius: radius, overflowWrap: "anywhere" }}>
                    <p style={{ margin: 0, fontWeight: 700 }}>{noResultText || "찾는 질문이 없어요."}</p>
                    <p style={{ margin: "6px 0 0" }}>
                        {contactText || "가게로 직접 물어봐 주세요."}
                        {url && (
                            <>
                                {" "}
                                <a href={url} style={{ color: "inherit", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
                                    {contactLinkText || url.replace(/^(tel:|mailto:)/i, "")}
                                </a>
                            </>
                        )}
                    </p>
                </div>
            )}
            {onCanvas && contactLink && !url && <p style={{ margin: "8px 0 0", fontSize: 13 }}>문의 링크는 https://, tel:, mailto: 로 시작하게 적어 주세요.</p>}
        </div>
    )
}

FaqList.defaultProps = {
    items: [
        { question: "주차할 수 있나요?", answer: "주차 안내를 여기에 적어 주세요.", category: "이용 안내" },
        { question: "예약해야 하나요?", answer: "예약 안내를 여기에 적어 주세요.", category: "예약" },
        { question: "예약을 바꾸거나 취소하려면요?", answer: "바꾸는 방법을 여기에 적어 주세요.", category: "예약" },
    ],
    showSearch: true,
    searchLabel: "질문 찾기",
    searchPlaceholder: "궁금한 낱말을 적어 보세요",
    foundText: "{개수}개 찾았어요",
    noResultText: "찾는 질문이 없어요.",
    contactText: "가게로 직접 물어봐 주세요.",
    contactLink: "tel:01000000000",
    contactLinkText: "010-0000-0000 전화하기",
    color: "#FFFFFF",
    textColor: "#24281C",
    openColor: "#FFF4B8",
    lineColor: "#E3E6DA",
    radius: 14,
}

addPropertyControls(FaqList, {
    items: {
        type: ControlType.Array,
        title: "질문",
        control: {
            type: ControlType.Object,
            controls: {
                question: { type: ControlType.String, title: "질문", placeholder: "주차할 수 있나요?" },
                answer: { type: ControlType.String, title: "답", displayTextArea: true },
                category: { type: ControlType.String, title: "분류", placeholder: "이용 안내 (없으면 비움)" },
            },
        },
        defaultValue: [
            { question: "주차할 수 있나요?", answer: "주차 안내를 여기에 적어 주세요.", category: "이용 안내" },
            { question: "예약해야 하나요?", answer: "예약 안내를 여기에 적어 주세요.", category: "예약" },
            { question: "예약을 바꾸거나 취소하려면요?", answer: "바꾸는 방법을 여기에 적어 주세요.", category: "예약" },
        ],
    },
    showSearch: { type: ControlType.Boolean, title: "찾기 칸", defaultValue: true, enabledTitle: "있음", disabledTitle: "없음" },
    searchLabel: { type: ControlType.String, title: "찾기 칸 이름", defaultValue: "질문 찾기", hidden: (p) => !p.showSearch },
    searchPlaceholder: { type: ControlType.String, title: "찾기 칸 안내", defaultValue: "궁금한 낱말을 적어 보세요", hidden: (p) => !p.showSearch },
    foundText: { type: ControlType.String, title: "찾은 개수 글", defaultValue: "{개수}개 찾았어요", hidden: (p) => !p.showSearch },
    noResultText: { type: ControlType.String, title: "못 찾았을 때 글", defaultValue: "찾는 질문이 없어요." },
    contactText: { type: ControlType.String, title: "문의 안내 글", defaultValue: "가게로 직접 물어봐 주세요.", description: "찾은 질문이 없을 때 함께 보여요." },
    contactLink: { type: ControlType.Link, title: "문의 링크", description: "tel:0200000000, mailto:메일 주소, 카카오톡 채널 주소 등" },
    contactLinkText: { type: ControlType.String, title: "문의 링크 글", defaultValue: "010-0000-0000 전화하기" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    openColor: { type: ControlType.Color, title: "펼친 질문 바탕색", defaultValue: "#FFF4B8" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
