// 와이파이·편의 안내 (LAYOUT BENCH 무료 플러그인) v1.0
// 주차, 와이파이, 반려동물, 유아 의자 같은 편의 항목을 "있어요/없어요" 글과 함께 보여 준다. 그림이 안 보여도 글만으로 뜻이 통한다.
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const LABELS = { parking: "주차", wifi: "와이파이", pet: "반려동물", baby: "유아 의자", other: "편의" }

function Icon({ kind }) {
    const p = { width: 26, height: 26, viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as any
    if (kind === "parking")
        return (
            <svg {...p}>
                <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
                <path d="M10 17V7h3.5a3 3 0 0 1 0 6H10" />
            </svg>
        )
    if (kind === "wifi")
        return (
            <svg {...p}>
                <path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0" />
                <circle cx="12" cy="19" r="1" fill="currentColor" />
            </svg>
        )
    if (kind === "pet")
        return (
            <svg {...p}>
                <circle cx="6" cy="10" r="1.8" />
                <circle cx="9.5" cy="6" r="1.8" />
                <circle cx="14.5" cy="6" r="1.8" />
                <circle cx="18" cy="10" r="1.8" />
                <path d="M12 12c-3 0-5.5 3.5-5.5 5.5 0 1.6 1.4 2.5 3 2l2.5-.8 2.5.8c1.6.5 3-.4 3-2C17.5 15.5 15 12 12 12Z" />
            </svg>
        )
    if (kind === "baby")
        return (
            <svg {...p}>
                <path d="M7 3v18M17 3v18M7 11h10M7 15h10M4 21h3M17 21h3" />
            </svg>
        )
    return (
        <svg {...p}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8 12.5l2.5 2.5L16 9.5" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function Amenities(props) {
    const { title, items, yesText, noText, arrange, font, color, textColor, cardColor, lineColor, yesColor, noColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (Array.isArray(items) ? items : []).filter((it) => it && it.state !== "hide")
    const yes = String(yesText || "").trim() || "있어요"
    const no = String(noText || "").trim() || "없어요"
    const box = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }

    if (list.length === 0)
        return onCanvas ? (
            <div style={box}>
                <p style={{ margin: 0 }}>오른쪽 칸에 편의 항목(주차, 와이파이, 반려동물, 유아 의자)을 넣어 주세요.</p>
            </div>
        ) : null

    return (
        <div style={box}>
            {String(title || "").trim() ? <h3 style={{ margin: "0 0 12px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{String(title).trim()}</h3> : null}
            <ul
                style={{
                    listStyle: "none",
                    margin: 0,
                    padding: 0,
                    display: "grid",
                    gridTemplateColumns: arrange === "list" ? "1fr" : "repeat(auto-fill, minmax(min(100%, 160px), 1fr))",
                    gap: 10,
                }}
            >
                {list.map((it, i) => {
                    const kind = LABELS[it.kind] ? it.kind : "other"
                    const label = String(it.label || "").trim() || LABELS[kind]
                    const has = it.state !== "no"
                    const note = String(it.note || "").trim()
                    return (
                        <li key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", minWidth: 0, padding: 12, border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 20), background: cardColor }}>
                            <span style={{ position: "relative", flex: "none", display: "grid", placeItems: "center", width: 26, height: 26, color: has ? textColor : noColor, opacity: has ? 1 : 0.8 }}>
                                <Icon kind={kind} />
                                {!has ? (
                                    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
                                        <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                    </svg>
                                ) : null}
                            </span>
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <p style={{ margin: 0, overflowWrap: "anywhere" }}>
                                    <strong>{label}</strong> <span style={{ fontWeight: 700, color: has ? yesColor : noColor }}>{has ? yes : no}</span>
                                </p>
                                {note ? <p style={{ margin: "2px 0 0", fontSize: "0.9em", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{note}</p> : null}
                            </div>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

Amenities.defaultProps = {
    title: "편의 안내",
    items: [
        { kind: "parking", label: "주차", state: "yes", note: "주차할 곳과 요금을 적어 주세요." },
        { kind: "wifi", label: "와이파이", state: "yes", note: "와이파이 이름을 적어 주세요." },
        { kind: "pet", label: "반려동물", state: "no", note: "" },
        { kind: "baby", label: "유아 의자", state: "yes", note: "" },
    ],
    yesText: "있어요",
    noText: "없어요",
    arrange: "grid",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    yesColor: "#2E7D32",
    noColor: "#5C6152",
    radius: 14,
    padding: 16,
}

addPropertyControls(Amenities, {
    title: { type: ControlType.String, title: "제목", defaultValue: "편의 안내", description: "비우면 제목 없이 보여요." },
    items: {
        type: ControlType.Array,
        title: "항목",
        control: {
            type: ControlType.Object,
            controls: {
                kind: { type: ControlType.Enum, title: "종류", options: ["parking", "wifi", "pet", "baby", "other"], optionTitles: ["주차", "와이파이", "반려동물", "유아 의자", "그 밖의 것"], defaultValue: "parking" },
                label: { type: ControlType.String, title: "이름", defaultValue: "", placeholder: "비우면 종류 이름" },
                state: { type: ControlType.Enum, title: "있음·없음", options: ["yes", "no", "hide"], optionTitles: ["있음", "없음", "숨김"], defaultValue: "yes", displaySegmentedControl: true },
                note: { type: ControlType.String, title: "글", defaultValue: "", displayTextArea: true, description: "와이파이 비밀번호를 적으면 누구나 볼 수 있어요." },
            },
        },
    },
    yesText: { type: ControlType.String, title: "있음 글", defaultValue: "있어요" },
    noText: { type: ControlType.String, title: "없음 글", defaultValue: "없어요" },
    arrange: { type: ControlType.Enum, title: "놓는 모양", options: ["grid", "list"], optionTitles: ["카드", "한 줄씩"], defaultValue: "grid", displaySegmentedControl: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    yesColor: { type: ControlType.Color, title: "있음 글자색", defaultValue: "#2E7D32" },
    noColor: { type: ControlType.Color, title: "없음 글자색", defaultValue: "#5C6152" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
