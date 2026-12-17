// 준비물 확인표 (LAYOUT BENCH 무료 플러그인) v1.0
// 손님이 항목을 하나씩 눌러 확인한다. 확인한 것은 그 손님의 브라우저에만 남아 다시 와도 보이고, 인쇄하면 한 장으로 깔끔하게 나온다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s || "").trim()
// 항목을 바꾸면 새 확인표로 보고 예전 표시를 쓰지 않는다.
function listKey(parts) {
    let h = 5381
    for (const c of parts.join("|")) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
    return "lb-check-" + h.toString(36)
}
function Tick() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 480
 */
export default function Checklist(props) {
    const { title, items, progressText, savedNote, font, color, textColor, subColor, checkColor, checkTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (items || []).filter((it) => it && clean(it.title)).map((it) => ({ title: clean(it.title), desc: clean(it.desc) }))
    const key = listKey([clean(title), ...list.map((it) => it.title)])
    const [done, setDone] = useState({})
    const [loaded, setLoaded] = useState("")

    // 미리 그린 화면에서는 모두 빈칸으로 두고, 손님 기기에서 저장해 둔 표시를 읽는다.
    useEffect(() => {
        let saved = {}
        try {
            const raw = window.localStorage.getItem(key)
            const arr = raw ? JSON.parse(raw) : []
            if (Array.isArray(arr)) arr.forEach((i) => typeof i === "number" && (saved[i] = true))
        } catch (e) {} // 저장이 막혀도 이번 방문 동안은 표시된다
        setDone(saved)
        setLoaded(key)
    }, [key])
    useEffect(() => {
        if (loaded !== key || onCanvas) return
        try {
            const arr = Object.keys(done).filter((i) => done[i]).map(Number)
            window.localStorage.setItem(key, JSON.stringify(arr))
        } catch (e) {}
    }, [done, loaded, key, onCanvas])

    if (list.length === 0)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 확인할 항목을 넣어 주세요.
            </div>
        ) : null

    const count = list.filter((_, i) => done[i]).length
    const toggle = (i) => setDone((o) => ({ ...o, [i]: !o[i] }))
    return (
        <div className="lbf-chk" style={{ ...style, fontSize: 16, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-chk button:focus-visible{outline:3px solid ${textColor || "#24281C"};outline-offset:2px}
@media print{
.lbf-chk{background:#fff!important;color:#000!important;padding:0!important;border-radius:0!important;font-size:11pt!important;line-height:1.3!important;break-inside:avoid-page;page-break-inside:avoid;box-shadow:none!important}
.lbf-chk ul{gap:0!important}
.lbf-chk li{break-inside:avoid;page-break-inside:avoid;border:0!important;border-bottom:0.5pt solid #999!important;border-radius:0!important;background:none!important}
.lbf-chk button{min-height:0!important;padding:3pt 0!important;background:none!important;color:#000!important}
.lbf-chk .lbf-chk-box{width:12pt!important;height:12pt!important;border:1pt solid #000!important;background:#fff!important;color:#000!important}
.lbf-chk .lbf-chk-desc{color:#333!important}
.lbf-chk .lbf-noprint{display:none!important}
}`}</style>
            {clean(title) && <h3 style={{ margin: "0 0 4px", fontSize: "1.15em", fontWeight: 700, overflowWrap: "anywhere" }}>{clean(title)}</h3>}
            <p role="status" aria-live="polite" style={{ margin: "0 0 12px", color: subColor, fontSize: "0.94em" }}>
                {String(progressText || "{전체}개 중 {확인}개 확인했어요")
                    .replace("{전체}", String(list.length))
                    .replace("{확인}", String(count))}
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
                {list.map((it, i) => {
                    const on = !!done[i]
                    return (
                        <li key={i} style={{ border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), minWidth: 0 }}>
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={on}
                                onClick={() => toggle(i)}
                                style={{ width: "100%", minHeight: 48, display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", boxSizing: "border-box", border: 0, borderRadius: Math.min(radius, 12), background: "transparent", color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" }}
                            >
                                <span
                                    className="lbf-chk-box"
                                    aria-hidden="true"
                                    style={{ flex: "none", width: 24, height: 24, display: "grid", placeItems: "center", boxSizing: "border-box", borderRadius: 6, border: `2px solid ${on ? checkColor : "#6B7060"}`, background: on ? checkColor : "transparent", color: checkTextColor }}
                                >
                                    {on && <Tick />}
                                </span>
                                <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                                    <span style={{ display: "block", fontWeight: 700 }}>{it.title}</span>
                                    {it.desc && (
                                        <span className="lbf-chk-desc" style={{ display: "block", color: subColor, fontSize: "0.92em", marginTop: 2 }}>
                                            {it.desc}
                                        </span>
                                    )}
                                </span>
                            </button>
                        </li>
                    )
                })}
            </ul>
            {clean(savedNote) && (
                <p className="lbf-noprint" style={{ margin: "12px 0 0", color: subColor, fontSize: "0.88em" }}>
                    {clean(savedNote)}
                </p>
            )}
        </div>
    )
}

const DEFAULT_ITEMS = [
    { title: "신분증", desc: "본인 확인에 필요해요." },
    { title: "예약 확인 문자", desc: "" },
    { title: "편한 옷", desc: "" },
]
Checklist.defaultProps = {
    title: "준비물 확인표",
    items: DEFAULT_ITEMS,
    progressText: "{전체}개 중 {확인}개 확인했어요",
    savedNote: "확인한 표시는 이 기기에만 남아요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    subColor: "#4A5040",
    checkColor: "#2A7F35",
    checkTextColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 16,
}

addPropertyControls(Checklist, {
    title: { type: ControlType.String, title: "제목", defaultValue: "준비물 확인표" },
    items: {
        type: ControlType.Array,
        title: "항목",
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "항목", placeholder: "신분증" },
                desc: { type: ControlType.String, title: "설명", placeholder: "없으면 비움" },
            },
        },
        defaultValue: DEFAULT_ITEMS,
    },
    progressText: { type: ControlType.String, title: "확인 개수 글", defaultValue: "{전체}개 중 {확인}개 확인했어요" },
    savedNote: { type: ControlType.String, title: "저장 안내 글", defaultValue: "확인한 표시는 이 기기에만 남아요.", description: "인쇄할 때는 빠져요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    subColor: { type: ControlType.Color, title: "설명 글자색", defaultValue: "#4A5040" },
    checkColor: { type: ControlType.Color, title: "확인 표시 색", defaultValue: "#2A7F35" },
    checkTextColor: { type: ControlType.Color, title: "확인 표시 안 색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
