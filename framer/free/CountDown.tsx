// 남은 날 세기 (LAYOUT BENCH 무료 플러그인) v1.0
// 가게가 정한 끝나는 때(한국 시간)까지 남은 날·시간을 보여 준다. 끝나는 때에서 거꾸로 세므로 새로고침해도 시간이 다시 늘지 않는다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9

// "2026-12-31 23:59" → 한국 시간으로 본 그 순간(밀리초). 날짜만 적으면 그날 밤 12시(다음 날 0시)까지. 알아볼 수 없으면 null.
function parseEnd(text) {
    const s = String(text || "").trim()
    const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2}))?$/)
    if (!m) return null
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const dateOnly = m[4] === undefined
    const h = dateOnly ? 24 : Number(m[4])
    const mi = dateOnly ? 0 : Number(m[5])
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || (!dateOnly && h > 23) || mi > 59) return null
    if (new Date(Date.UTC(y, mo - 1, d)).getUTCDate() !== d) return null
    return Date.UTC(y, mo - 1, d, h, mi) - KST
}
const pad = (n) => String(n).padStart(2, "0")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function CountDown(props) {
    const { title, endAt, showSeconds, endedText, dayLabel, hourLabel, minuteLabel, secondLabel, font, color, textColor, boxColor, boxTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const end = parseEnd(endAt)
    // 남은 시간은 손님 기기에서 그린 뒤에 채운다(게시한 화면은 미리 그려 두므로).
    const [now, setNow] = useState(null)
    useEffect(() => {
        setNow(Date.now())
        if (onCanvas || end === null) return
        const timer = setInterval(() => setNow(Date.now()), showSeconds ? 1000 : 15000)
        return () => clearInterval(timer)
    }, [onCanvas, end, showSeconds])

    const box = { ...style, fontSize: 16, lineHeight: 1.4, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }
    if (end === null) {
        // 끝나는 때가 없으면 게시한 화면에는 아무것도 보이지 않는다(지어낸 마감 시간을 보여 주지 않기 위해).
        if (!onCanvas) return null
        return (
            <div style={{ ...box, border: "1px dashed #8A8F80" }}>
                <p style={{ margin: 0, fontSize: 15 }}>{String(endAt || "").trim() ? "끝나는 때를 2026-12-31 23:59처럼 한국 시간으로 적어 주세요." : "오른쪽 칸에 실제 행사가 끝나는 때를 넣어 주세요."}</p>
            </div>
        )
    }

    const left = now === null ? null : Math.max(0, end - now)
    const ended = left === 0
    const total = left === null ? 0 : showSeconds ? Math.floor(left / 1000) : Math.ceil(left / 60000) * 60 // 초를 안 보이면 분을 올려 세어 끝나기 전에 0분이 되지 않게
    const parts = [
        { n: Math.floor(total / 86400), label: dayLabel },
        { n: Math.floor((total % 86400) / 3600), label: hourLabel },
        { n: Math.floor((total % 3600) / 60), label: minuteLabel },
    ]
    if (showSeconds) parts.push({ n: total % 60, label: secondLabel })
    const spoken = parts.map((p) => `${p.n}${p.label}`).join(" ")

    return (
        <div style={box}>
            {title && !ended ? <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{title}</p> : null}
            {ended ? (
                <p role="status" style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>
                    {endedText}
                </p>
            ) : (
                <div role="timer" aria-live="off" aria-label={left === null ? undefined : spoken} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {parts.map((p, i) => (
                        <div key={i} aria-hidden="true" style={{ flex: "1 1 60px", minWidth: 0, padding: "10px 6px", borderRadius: Math.max(0, radius - 4), background: boxColor, color: boxTextColor, textAlign: "center" }}>
                            <div style={{ fontSize: "1.8em", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{left === null ? "--" : i === 0 ? p.n : pad(p.n)}</div>
                            <div style={{ fontSize: "0.85em", overflowWrap: "anywhere" }}>{p.label}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

CountDown.defaultProps = {
    title: "행사까지 남은 시간",
    endAt: "",
    showSeconds: true,
    endedText: "행사가 끝났어요. 다음 행사에서 만나요.",
    dayLabel: "일",
    hourLabel: "시간",
    minuteLabel: "분",
    secondLabel: "초",
    color: "#FFFFFF",
    textColor: "#24281C",
    boxColor: "#FFF4B8",
    boxTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(CountDown, {
    title: { type: ControlType.String, title: "제목", defaultValue: "행사까지 남은 시간" },
    endAt: { type: ControlType.String, title: "끝나는 때", defaultValue: "", placeholder: "2026-12-31 23:59", description: "실제 행사가 끝나는 때를 한국 시간으로 적어요. 비우면 게시한 화면에 보이지 않아요." },
    showSeconds: { type: ControlType.Boolean, title: "초 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    endedText: { type: ControlType.String, title: "끝난 뒤 글", defaultValue: "행사가 끝났어요. 다음 행사에서 만나요.", displayTextArea: true },
    dayLabel: { type: ControlType.String, title: "날 글", defaultValue: "일" },
    hourLabel: { type: ControlType.String, title: "시간 글", defaultValue: "시간" },
    minuteLabel: { type: ControlType.String, title: "분 글", defaultValue: "분" },
    secondLabel: { type: ControlType.String, title: "초 글", defaultValue: "초", hidden: (p) => !p.showSeconds },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    boxColor: { type: ControlType.Color, title: "숫자 칸 색", defaultValue: "#FFF4B8" },
    boxTextColor: { type: ControlType.Color, title: "숫자 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
