// 탭 메뉴판 (LAYOUT BENCH 무료 플러그인) v1.0
// 분류 탭을 누르면 그 분류의 사진 메뉴판으로 바뀐다. 품절은 흐린 사진만이 아니라 "품절" 글자로도 보인다.
import { useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s || "").trim()
// Framer 그림 칸은 { src, alt } 또는 주소 글자로 들어온다.
const imageSrc = (img) => (typeof img === "string" ? img.trim() : img && typeof img.src === "string" ? img.src : "")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function MenuTabs(props) {
    const { title, categories, items, otherText, soldOutText, noPhotoText, emptyText, showPhoto, font, color, textColor, cardColor, lineColor, activeColor, activeTextColor, soldColor, soldTextColor, photoColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const uid = useId().replace(/:/g, "")
    const other = clean(otherText) || "메뉴"
    const menu = (Array.isArray(items) ? items : []).filter((it) => it && (clean(it.name) || clean(it.price) || clean(it.desc) || imageSrc(it.image)))
    const catOf = (it) => clean(it.category) || other
    // 분류 칸을 비우면 메뉴에 적힌 분류를 차례대로 모아 탭으로 쓴다.
    const given = (Array.isArray(categories) ? categories : []).map(clean).filter(Boolean)
    const tabs = Array.from(new Set(given.length ? given : menu.map(catOf)))
    const lost = given.length ? menu.filter((it) => !tabs.includes(catOf(it))).length : 0
    const [picked, setPicked] = useState(0)
    const refs = useRef([])
    const cur = Math.min(picked, Math.max(tabs.length - 1, 0))
    const shown = tabs.length ? menu.filter((it) => catOf(it) === tabs[cur]) : []
    const soldWord = clean(soldOutText) || "품절"

    // 화살표·Home·End 키로 탭을 옮기고 바로 그 분류를 연다.
    const onKey = (e, i) => {
        const n = tabs.length
        let next = -1
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n
        else if (e.key === "Home") next = 0
        else if (e.key === "End") next = n - 1
        if (next < 0) return
        e.preventDefault()
        setPicked(next)
        const el = refs.current[next]
        if (el) el.focus()
    }

    const box = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }
    if (menu.length === 0)
        return (
            <div style={box}>
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 메뉴(이름, 값, 사진, 설명, 분류)를 넣어 주세요." : clean(emptyText) || "메뉴는 가게에 물어봐 주세요."}</p>
            </div>
        )

    return (
        <div className="lbf-menu" style={box}>
            <style>{`.lbf-menu button:focus-visible,.lbf-menu [role=tabpanel]:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {clean(title) ? <h3 style={{ margin: "0 0 12px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{clean(title)}</h3> : null}
            <div role="tablist" aria-label={clean(title) || "메뉴 분류"} style={{ display: "flex", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
                {tabs.map((t, i) => {
                    const on = i === cur
                    return (
                        <button
                            key={t}
                            ref={(el) => {
                                refs.current[i] = el
                            }}
                            type="button"
                            role="tab"
                            id={`${uid}-tab-${i}`}
                            aria-selected={on}
                            aria-controls={`${uid}-panel`}
                            tabIndex={on ? 0 : -1}
                            onClick={() => setPicked(i)}
                            onKeyDown={(e) => onKey(e, i)}
                            style={{
                                flex: "0 1 auto",
                                minHeight: 44,
                                minWidth: 44,
                                maxWidth: "100%",
                                padding: "8px 16px",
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
                            {t}
                        </button>
                    )
                })}
            </div>
            <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${cur}`} tabIndex={0} style={{ marginTop: 14, minWidth: 0, borderRadius: 4 }}>
                {shown.length === 0 ? (
                    <p style={{ margin: 0 }}>{clean(emptyText) || "메뉴는 가게에 물어봐 주세요."}</p>
                ) : (
                    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 160px), 1fr))", gap: 12 }}>
                        {shown.map((it, i) => {
                            const src = imageSrc(it.image)
                            const sold = !!it.soldOut
                            return (
                                <li key={i} style={{ minWidth: 0, display: "flex", flexDirection: "column", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 20), background: cardColor, overflow: "hidden" }}>
                                    {showPhoto !== false ? (
                                        <div style={{ position: "relative", width: "100%", aspectRatio: "4 / 3", background: photoColor }}>
                                            {src ? (
                                                <img src={src} alt={clean(it.image && it.image.alt)} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", opacity: sold ? 0.45 : 1, filter: sold ? "grayscale(1)" : undefined }} />
                                            ) : (
                                                <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: 8, fontSize: "0.85em", textAlign: "center", overflowWrap: "anywhere" }}>{clean(noPhotoText) || "사진 준비 중"}</span>
                                            )}
                                            {sold ? (
                                                <span aria-hidden="true" style={{ position: "absolute", top: 8, left: 8, padding: "2px 10px", borderRadius: 999, background: soldColor, color: soldTextColor, fontWeight: 700, fontSize: "0.85em" }}>
                                                    {soldWord}
                                                </span>
                                            ) : null}
                                        </div>
                                    ) : null}
                                    <div style={{ padding: 12, minWidth: 0 }}>
                                        <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere", textDecoration: sold ? "line-through" : undefined }}>{clean(it.name) || "메뉴"}</p>
                                        <p style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", margin: "2px 0 0", overflowWrap: "anywhere" }}>
                                            {clean(it.price) ? <span>{clean(it.price)}</span> : null}
                                            {sold ? (
                                                <strong style={{ padding: "0 8px", borderRadius: 999, background: soldColor, color: soldTextColor, fontSize: "0.85em" }}>{soldWord}</strong>
                                            ) : null}
                                        </p>
                                        {clean(it.desc) ? <p style={{ margin: "6px 0 0", fontSize: "0.9em", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{clean(it.desc)}</p> : null}
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
            {onCanvas && lost > 0 && <p style={{ margin: "10px 0 0", fontSize: 13 }}>분류 칸에 없는 분류가 적힌 메뉴 {lost}개는 보이지 않아요.</p>}
        </div>
    )
}

MenuTabs.defaultProps = {
    title: "메뉴",
    categories: [],
    items: [
        { category: "커피", name: "예시 아메리카노", price: "4,500원", desc: "메뉴 설명을 적어 주세요.", soldOut: false },
        { category: "커피", name: "예시 라떼", price: "5,000원", desc: "", soldOut: true },
        { category: "음료", name: "예시 레몬에이드", price: "5,500원", desc: "", soldOut: false },
        { category: "디저트", name: "예시 쿠키", price: "3,000원", desc: "", soldOut: false },
    ],
    otherText: "메뉴",
    soldOutText: "품절",
    noPhotoText: "사진 준비 중",
    emptyText: "메뉴는 가게에 물어봐 주세요.",
    showPhoto: true,
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    activeColor: "#24281C",
    activeTextColor: "#FFFFFF",
    soldColor: "#24281C",
    soldTextColor: "#FFFFFF",
    photoColor: "#EEF0E8",
    radius: 14,
    padding: 16,
}

addPropertyControls(MenuTabs, {
    title: { type: ControlType.String, title: "제목", defaultValue: "메뉴", description: "비우면 제목 없이 탭만 보여요." },
    categories: {
        type: ControlType.Array,
        title: "분류(탭) 순서",
        description: "비우면 메뉴에 적힌 분류가 차례대로 탭이 돼요.",
        control: { type: ControlType.String, placeholder: "커피" },
    },
    items: {
        type: ControlType.Array,
        title: "메뉴",
        control: {
            type: ControlType.Object,
            controls: {
                category: { type: ControlType.String, title: "분류", defaultValue: "커피" },
                name: { type: ControlType.String, title: "이름", defaultValue: "예시 메뉴" },
                price: { type: ControlType.String, title: "값", defaultValue: "", placeholder: "4,500원" },
                image: { type: ControlType.ResponsiveImage, title: "사진" },
                desc: { type: ControlType.String, title: "설명", defaultValue: "", displayTextArea: true },
                soldOut: { type: ControlType.Boolean, title: "품절", defaultValue: false, enabledTitle: "품절", disabledTitle: "팔아요" },
            },
        },
    },
    otherText: { type: ControlType.String, title: "분류 없는 메뉴 탭 이름", defaultValue: "메뉴" },
    soldOutText: { type: ControlType.String, title: "품절 글", defaultValue: "품절" },
    noPhotoText: { type: ControlType.String, title: "사진이 없을 때 글", defaultValue: "사진 준비 중" },
    emptyText: { type: ControlType.String, title: "메뉴가 없을 때 글", defaultValue: "메뉴는 가게에 물어봐 주세요." },
    showPhoto: { type: ControlType.Boolean, title: "사진 칸", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    activeColor: { type: ControlType.Color, title: "고른 탭 색", defaultValue: "#24281C" },
    activeTextColor: { type: ControlType.Color, title: "고른 탭 글자색", defaultValue: "#FFFFFF" },
    soldColor: { type: ControlType.Color, title: "품절 표시 색", defaultValue: "#24281C" },
    soldTextColor: { type: ControlType.Color, title: "품절 글자색", defaultValue: "#FFFFFF" },
    photoColor: { type: ControlType.Color, title: "빈 사진 칸 색", defaultValue: "#EEF0E8" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
