// 함께 일하는 사람 (LAYOUT BENCH 무료 플러그인) v1.0
// 사람마다 사진, 이름, 맡은 일을 카드로 보여 준다. 사진이 없거나 열리지 않으면 이름 첫 글자를 동그라미에 넣는다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// Framer 그림 칸은 { src } 묶음이나 주소 글자로 온다.
const imageSrc = (v) => String((v && typeof v === "object" ? v.src : v) || "").trim()
// 이름의 첫 글자(한글은 한 글자, 영어는 대문자 한 글자).
const initial = (name) => {
    const first = Array.from(String(name || "").trim())[0] || ""
    return first.toUpperCase()
}
function Person({ size }) {
    return (
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4.2" fill="currentColor" />
            <path d="M3.5 21a8.5 8.5 0 0 1 17 0Z" fill="currentColor" />
        </svg>
    )
}

function Face({ src, name, size, bg, fg }) {
    const [broken, setBroken] = useState("")
    const letter = initial(name)
    const box = { width: size, height: size, flex: "none", borderRadius: "50%", overflow: "hidden" } as const
    if (src && broken !== src)
        return <img src={src} alt="" onError={() => setBroken(src)} style={{ ...box, display: "block", objectFit: "cover", background: bg }} />
    return (
        <div aria-hidden="true" data-initial={letter} style={{ ...box, display: "grid", placeItems: "center", background: bg, color: fg, fontWeight: 700, fontSize: Math.round(size * 0.42), lineHeight: 1 }}>
            {letter || <Person size={size} />}
        </div>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 720
 */
export default function TeamCards(props) {
    const { people, photoSize, cardWidth, font, color, textColor, roleColor, initialColor, initialTextColor, lineColor, radius, gap, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (people || []).filter((p) => p && (String(p.name || "").trim() || String(p.role || "").trim() || imageSrc(p.photo)))
    const size = photoSize > 0 ? photoSize : 88
    const minW = cardWidth > 0 ? cardWidth : 180

    if (list.length === 0)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 함께 일하는 사람을 넣어 주세요.
            </div>
        ) : null
    const noName = list.some((p) => !String(p.name || "").trim())

    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", color: textColor }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minW}px), 1fr))`, gap: gap >= 0 ? gap : 16 }}>
                {list.map((p, i) => (
                    <li
                        key={i}
                        style={{ minWidth: 0, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: 20, textAlign: "center", background: color, border: `1px solid ${lineColor}`, borderRadius: radius }}
                    >
                        <Face src={imageSrc(p.photo)} name={p.name} size={size} bg={initialColor} fg={initialTextColor} />
                        <div style={{ minWidth: 0, maxWidth: "100%" }}>
                            {String(p.name || "").trim() && <p style={{ margin: 0, fontWeight: 700, fontSize: "1.08em", overflowWrap: "anywhere" }}>{String(p.name).trim()}</p>}
                            {String(p.role || "").trim() && <p style={{ margin: "4px 0 0", color: roleColor, overflowWrap: "anywhere" }}>{String(p.role).trim()}</p>}
                        </div>
                    </li>
                ))}
            </ul>
            {onCanvas && noName && <p style={{ margin: "8px 0 0", fontSize: 13 }}>이름이 빈 사람이 있어요. 사진이 없을 때 첫 글자를 보여 주려면 이름을 넣어 주세요.</p>}
        </div>
    )
}

TeamCards.defaultProps = {
    people: [
        { name: "김예시", role: "대표" },
        { name: "이예시", role: "디자이너" },
        { name: "박예시", role: "상담" },
    ],
    photoSize: 88,
    cardWidth: 180,
    color: "#FFFFFF",
    textColor: "#24281C",
    roleColor: "#4A5040",
    initialColor: "#FFF4B8",
    initialTextColor: "#24281C",
    lineColor: "#E3E6DA",
    radius: 16,
    gap: 16,
}

addPropertyControls(TeamCards, {
    people: {
        type: ControlType.Array,
        title: "사람 목록",
        control: {
            type: ControlType.Object,
            controls: {
                photo: { type: ControlType.ResponsiveImage, title: "사진", description: "본인이 허락한 사진만 넣어 주세요. 비우면 이름 첫 글자가 나와요." },
                name: { type: ControlType.String, title: "이름", placeholder: "김예시" },
                role: { type: ControlType.String, title: "맡은 일", placeholder: "대표" },
            },
        },
        defaultValue: [
            { name: "김예시", role: "대표" },
            { name: "이예시", role: "디자이너" },
            { name: "박예시", role: "상담" },
        ],
    },
    photoSize: { type: ControlType.Number, title: "사진 크기", defaultValue: 88, min: 40, max: 200, unit: "px" },
    cardWidth: { type: ControlType.Number, title: "카드 최소 폭", defaultValue: 180, min: 120, max: 400, unit: "px", description: "화면이 좁으면 한 줄에 하나씩 놓여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "카드 바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "이름 글자색", defaultValue: "#24281C" },
    roleColor: { type: ControlType.Color, title: "맡은 일 글자색", defaultValue: "#4A5040" },
    initialColor: { type: ControlType.Color, title: "첫 글자 바탕색", defaultValue: "#FFF4B8" },
    initialTextColor: { type: ControlType.Color, title: "첫 글자 색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 16, min: 0, max: 40 },
    gap: { type: ControlType.Number, title: "카드 사이", defaultValue: 16, min: 0, max: 48 },
})
