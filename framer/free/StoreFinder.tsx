// 매장 여러 곳 찾기 (LAYOUT BENCH 무료 플러그인) v1.0
// 지역을 고르면 그 지역 매장의 이름, 주소, 전화가 나온다. 맞는 매장이 없으면 안내 글이 나온다.
import { useId, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s || "").trim()
const telHref = (s) => {
    const d = clean(s).replace(/[^\d+]/g, "")
    return d.length >= 3 ? "tel:" + d : ""
}
function Phone() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M6.6 3.5 9 3l1.6 4-2 1.4a11 11 0 0 0 7 7l1.4-2 4 1.6-.5 2.4a2 2 0 0 1-2.2 1.6A17 17 0 0 1 3 5.7a2 2 0 0 1 1.6-2.2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
    )
}
function Pin() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 3 }}>
            <path d="M12 2.5a7 7 0 0 0-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function StoreFinder(props) {
    const { title, stores, regions, selectLabel, allText, countText, emptyText, font, color, textColor, cardColor, lineColor, linkColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const uid = useId().replace(/:/g, "")
    const list = (Array.isArray(stores) ? stores : []).filter((s) => s && (clean(s.name) || clean(s.address) || clean(s.phone)))
    // 지역 칸을 비우면 매장 목록에 적힌 지역을 차례대로 모아 쓴다.
    const given = (Array.isArray(regions) ? regions : []).map(clean).filter(Boolean)
    const options = Array.from(new Set(given.length ? given : list.map((s) => clean(s.region)).filter(Boolean)))
    const all = clean(allText)
    const [picked, setPicked] = useState("")
    // 고른 지역이 목록에서 빠지면 '전체'(없으면 첫 지역)로 돌아간다.
    const region = options.includes(picked) ? picked : all ? "" : options[0] || ""
    const shown = region ? list.filter((s) => clean(s.region) === region) : list
    const box = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }

    if (list.length === 0 && onCanvas)
        return (
            <div style={box}>
                <p style={{ margin: 0 }}>오른쪽 칸에 매장(이름, 지역, 주소, 전화)을 넣어 주세요.</p>
            </div>
        )

    return (
        <div className="lbf-store" style={box}>
            <style>{`.lbf-store select:focus-visible,.lbf-store a:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {clean(title) ? <h3 style={{ margin: "0 0 12px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{clean(title)}</h3> : null}
            {options.length > 0 || all ? (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <label htmlFor={`${uid}-r`} style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                        {clean(selectLabel) || "지역"}
                    </label>
                    <select
                        id={`${uid}-r`}
                        value={region}
                        onChange={(e) => setPicked(e.target.value)}
                        style={{ flex: "1 1 160px", minWidth: 0, maxWidth: "100%", minHeight: 44, padding: "8px 12px", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), background: cardColor, color: textColor, font: "inherit", cursor: "pointer" }}
                    >
                        {all ? <option value="">{all}</option> : null}
                        {options.map((r) => (
                            <option key={r} value={r}>
                                {r}
                            </option>
                        ))}
                    </select>
                </div>
            ) : null}
            <p role="status" aria-live="polite" style={{ margin: "12px 0 0", fontSize: "0.92em", overflowWrap: "anywhere" }}>
                {shown.length > 0 ? String(countText || "").replace("{개수}", String(shown.length)) : clean(emptyText) || "고른 지역에는 매장이 없어요."}
            </p>
            {shown.length > 0 ? (
                <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 240px), 1fr))", gap: 10 }}>
                    {shown.map((s, i) => {
                        const href = telHref(s.phone)
                        return (
                            <li key={i} style={{ minWidth: 0, padding: 14, border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 20), background: cardColor }}>
                                <p style={{ margin: 0, fontWeight: 700, fontSize: "1.05em", overflowWrap: "anywhere" }}>
                                    {clean(s.name) || "매장"}
                                    {clean(s.region) && !region ? <span style={{ fontWeight: 400, fontSize: "0.88em" }}> · {clean(s.region)}</span> : null}
                                </p>
                                {clean(s.address) ? (
                                    <p style={{ display: "flex", gap: 6, margin: "6px 0 0", minWidth: 0, overflowWrap: "anywhere" }}>
                                        <Pin />
                                        <span style={{ minWidth: 0 }}>{clean(s.address)}</span>
                                    </p>
                                ) : null}
                                {clean(s.phone) ? (
                                    href ? (
                                        <a href={href} style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, minWidth: 44, marginTop: 4, color: linkColor, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, overflowWrap: "anywhere" }}>
                                            <Phone />
                                            <span>{clean(s.phone)}</span>
                                        </a>
                                    ) : (
                                        <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{clean(s.phone)}</p>
                                    )
                                ) : null}
                            </li>
                        )
                    })}
                </ul>
            ) : null}
        </div>
    )
}

StoreFinder.defaultProps = {
    title: "매장 찾기",
    stores: [
        { name: "예시 본점", region: "서울", address: "예시시 예시구 예시로 12", phone: "010-0000-0000" },
        { name: "예시 2호점", region: "서울", address: "예시시 예시구 예시로 34", phone: "010-0000-0000" },
        { name: "예시 3호점", region: "경기", address: "예시시 예시구 예시로 56", phone: "010-0000-0000" },
    ],
    regions: [],
    selectLabel: "지역",
    allText: "전체 지역",
    countText: "매장 {개수}곳",
    emptyText: "고른 지역에는 아직 매장이 없어요. 다른 지역을 골라 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    linkColor: "#24281C",
    radius: 14,
    padding: 16,
}

addPropertyControls(StoreFinder, {
    title: { type: ControlType.String, title: "제목", defaultValue: "매장 찾기", description: "비우면 제목 없이 보여요." },
    stores: {
        type: ControlType.Array,
        title: "매장 목록",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", defaultValue: "예시 본점" },
                region: { type: ControlType.String, title: "지역", defaultValue: "서울" },
                address: { type: ControlType.String, title: "주소", defaultValue: "예시시 예시구 예시로 12", displayTextArea: true },
                phone: { type: ControlType.String, title: "전화", defaultValue: "010-0000-0000", placeholder: "없으면 비움" },
            },
        },
    },
    regions: {
        type: ControlType.Array,
        title: "지역 순서",
        description: "비우면 매장 목록에 적힌 지역이 차례대로 나와요. 아직 매장이 없는 지역도 넣을 수 있어요.",
        control: { type: ControlType.String, placeholder: "서울" },
    },
    selectLabel: { type: ControlType.String, title: "고르기 이름", defaultValue: "지역" },
    allText: { type: ControlType.String, title: "전체 글", defaultValue: "전체 지역", description: "비우면 '전체'가 빠지고 첫 지역부터 보여요." },
    countText: { type: ControlType.String, title: "개수 글", defaultValue: "매장 {개수}곳", description: "{개수} 자리에 매장 수가 들어가요." },
    emptyText: { type: ControlType.String, title: "매장이 없을 때 글", defaultValue: "고른 지역에는 아직 매장이 없어요. 다른 지역을 골라 주세요.", displayTextArea: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    linkColor: { type: ControlType.Color, title: "전화 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
