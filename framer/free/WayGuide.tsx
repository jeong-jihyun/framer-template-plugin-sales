// 주차·교통 안내 (LAYOUT BENCH 무료 플러그인) v1.0
// 지하철, 버스, 자가용처럼 탭으로 나눈 오시는 길. 탭마다 글과 그림을 넣고, 화살표 키로도 탭을 옮길 수 있다.
import { useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// Framer 그림 칸은 { src, alt } 또는 주소 글자로 들어온다.
const imageSrc = (img) => (typeof img === "string" ? img.trim() : img && typeof img.src === "string" ? img.src : "")

function TabIcon({ kind }) {
    const p = { width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": true, style: { flex: "none" } } as any
    if (kind === "subway")
        return (
            <svg {...p}>
                <rect x="5" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M5 11h14M8.5 14h.01M15.5 14h.01M8 17l-2 4M16 17l2 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
        )
    if (kind === "bus")
        return (
            <svg {...p}>
                <rect x="4" y="3" width="16" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M4 10h16M8 14h.01M16 14h.01M7 18v3M17 18v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
        )
    if (kind === "car")
        return (
            <svg {...p}>
                <path d="M5 16V12l2-5h10l2 5v4M3 16h18v3H3zM5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
        )
    if (kind === "walk")
        return (
            <svg {...p}>
                <circle cx="13" cy="4.5" r="2" fill="currentColor" />
                <path d="M11 21l2-6-3-3 1-4 3 2 3 1M9 12l-2 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    return null
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function WayGuide(props) {
    const { title, tabs, emptyText, font, color, textColor, tabColor, tabTextColor, activeColor, activeTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const uid = useId().replace(/:/g, "")
    const list = (Array.isArray(tabs) ? tabs : [])
        .filter((t) => t && (String(t.label || "").trim() || String(t.text || "").trim() || imageSrc(t.image)))
        .map((t, i) => ({ ...t, label: String(t.label || "").trim() || `탭 ${i + 1}` }))
    const [picked, setPicked] = useState(0)
    const refs = useRef([])
    const cur = Math.min(picked, Math.max(list.length - 1, 0))

    // 화살표·Home·End 키로 탭을 옮기고 바로 그 탭을 연다.
    const onKey = (e, i) => {
        const n = list.length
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

    const box = { ...style, fontSize: 16, lineHeight: 1.55, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }
    if (list.length === 0)
        return (
            <div style={box}>
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 탭(지하철, 버스, 자가용)을 넣어 주세요." : String(emptyText || "").trim() || "오시는 길은 가게에 물어봐 주세요."}</p>
            </div>
        )
    const tab = list[cur]
    const src = imageSrc(tab.image)
    const alt = String(tab.imageAlt || (tab.image && tab.image.alt) || "").trim()

    return (
        <div className="lbf-way" style={box}>
            <style>{`.lbf-way button:focus-visible,.lbf-way [role=tabpanel]:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {String(title || "").trim() ? <h3 style={{ margin: "0 0 12px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{String(title).trim()}</h3> : null}
            <div role="tablist" aria-label={String(title || "").trim() || "오시는 길"} style={{ display: "flex", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
                {list.map((t, i) => {
                    const on = i === cur
                    return (
                        <button
                            key={i}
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
                                flex: "1 1 auto",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                minHeight: 44,
                                minWidth: 44,
                                maxWidth: "100%",
                                padding: "8px 14px",
                                border: `1px solid ${on ? activeColor : lineColor}`,
                                borderRadius: Math.min(radius, 999),
                                background: on ? activeColor : tabColor,
                                color: on ? activeTextColor : tabTextColor,
                                font: "inherit",
                                fontWeight: on ? 700 : 500,
                                cursor: "pointer",
                                overflowWrap: "anywhere",
                            }}
                        >
                            <TabIcon kind={t.icon} />
                            <span style={{ minWidth: 0 }}>{t.label}</span>
                        </button>
                    )
                })}
            </div>
            <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${cur}`} tabIndex={0} style={{ marginTop: 14, minWidth: 0, borderRadius: 4 }}>
                {String(tab.text || "").trim() ? <p style={{ margin: 0, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{String(tab.text).trim()}</p> : null}
                {src ? (
                    <img src={src} alt={alt} style={{ display: "block", width: "100%", maxWidth: "100%", height: "auto", marginTop: String(tab.text || "").trim() ? 12 : 0, borderRadius: Math.min(radius, 24) }} />
                ) : null}
            </div>
        </div>
    )
}

WayGuide.defaultProps = {
    title: "오시는 길",
    tabs: [
        { label: "지하철", icon: "subway", text: "가까운 역과 출구, 걸리는 시간을 적어 주세요.\n예: 예시역 1번 출구에서 걸어서 5분", imageAlt: "" },
        { label: "버스", icon: "bus", text: "내리는 정류장과 버스 번호를 적어 주세요.\n예: 예시정류장에서 내려 길 건너 2분", imageAlt: "" },
        { label: "자가용", icon: "car", text: "주차할 곳과 요금을 적어 주세요.\n예: 예시시 예시구 예시로 12 건물 지하 주차장", imageAlt: "" },
    ],
    emptyText: "오시는 길은 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    tabColor: "#FFFFFF",
    tabTextColor: "#24281C",
    activeColor: "#24281C",
    activeTextColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 16,
}

addPropertyControls(WayGuide, {
    title: { type: ControlType.String, title: "제목", defaultValue: "오시는 길", description: "비우면 제목 없이 탭만 보여요." },
    tabs: {
        type: ControlType.Array,
        title: "탭",
        maxCount: 8,
        control: {
            type: ControlType.Object,
            controls: {
                label: { type: ControlType.String, title: "탭 이름", defaultValue: "지하철" },
                icon: { type: ControlType.Enum, title: "아이콘", options: ["subway", "bus", "car", "walk", "none"], optionTitles: ["지하철", "버스", "자가용", "걷기", "없음"], defaultValue: "subway" },
                text: { type: ControlType.String, title: "안내 글", defaultValue: "", displayTextArea: true },
                image: { type: ControlType.ResponsiveImage, title: "그림" },
                imageAlt: { type: ControlType.String, title: "그림 설명", defaultValue: "", description: "그림을 못 보는 손님에게 읽어 주는 글이에요. 예: 1번 출구에서 가게까지 가는 길" },
            },
        },
    },
    emptyText: { type: ControlType.String, title: "탭이 없을 때 글", defaultValue: "오시는 길은 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    tabColor: { type: ControlType.Color, title: "탭 색", defaultValue: "#FFFFFF" },
    tabTextColor: { type: ControlType.Color, title: "탭 글자색", defaultValue: "#24281C" },
    activeColor: { type: ControlType.Color, title: "고른 탭 색", defaultValue: "#24281C" },
    activeTextColor: { type: ControlType.Color, title: "고른 탭 글자색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
