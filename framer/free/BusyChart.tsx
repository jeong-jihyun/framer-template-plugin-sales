// 지금 붐비는 정도 (LAYOUT BENCH 무료 플러그인) v1.0
// 가게가 적은 요일·시간대별 값(0~5)을 막대로 보여 주고, 한국 시간으로 지금 시간대를 강조한다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
const DAY_NAMES = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"]
const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const NOTE = "가게가 적은 평소 정도예요. 오늘은 다를 수 있어요."
const WORDS = ["한가해요", "여유 있어요", "조금 있어요", "보통이에요", "붐벼요", "아주 붐벼요"]
// 편집 화면에서 값이 없을 때만 모양을 보여 주는 예시(게시한 화면에는 나오지 않는다)
const SAMPLE = [1, 2, 3, 4, 3, 2, 2, 3, 4, 5, 3, 1]

function seoul(d) {
    const k = new Date(d.getTime() + KST)
    return { day: k.getUTCDay(), hour: k.getUTCHours() }
}
// "1,2,4,5" → { values: [1,2,4,5], bad: false }. 0~5가 아닌 값은 bad로 알리고 가까운 값으로 맞춘다.
function parseValues(text) {
    const parts = String(text || "")
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 24)
    let bad = false
    const values = parts.map((s) => {
        const n = Number(s)
        if (!Number.isInteger(n) || n < 0 || n > 5) bad = true
        return Number.isFinite(n) ? Math.max(0, Math.min(5, Math.round(n))) : 0
    })
    return { values, bad }
}
function hourLabel(h, style) {
    if (style === "24h") return `${String(h).padStart(2, "0")}시`
    return h === 0 ? "밤 12시" : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? "낮 12시" : `오후 ${h - 12}시`
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function BusyChart(props) {
    const { title, startHour, levelWords, nowText, outText, noDataText, note, timeStyle, chartHeight, font, color, textColor, barColor, nowColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 오늘 요일과 지금 시간은 손님 기기에서 그린 뒤에 채운다(게시한 화면은 미리 그려 두기 때문).
    const [now, setNow] = useState(null)
    useEffect(() => {
        setNow(seoul(new Date()))
        if (onCanvas) return
        const timer = setInterval(() => setNow(seoul(new Date())), 60000)
        return () => clearInterval(timer)
    }, [onCanvas])

    const parsed = DAYS.map((d) => parseValues(props[d]))
    const bad = DAYS.map((d, i) => (parsed[i].bad ? DAY_NAMES[i] : "")).filter(Boolean)
    const empty = parsed.every((p) => p.values.length === 0)
    const start = Number.isInteger(startHour) && startHour >= 0 && startHour <= 23 ? startHour : 0
    const words = WORDS.map((w, i) => String((Array.isArray(levelWords) && levelWords[i]) || "").trim() || w)
    const sample = onCanvas && empty
    const values = sample ? SAMPLE : now ? parsed[now.day].values : []
    const curIndex = now && !sample ? values.findIndex((_, i) => (start + i) % 24 === now.hour) : -1
    const height = chartHeight > 0 ? chartHeight : 120
    const step = values.length > 12 ? 3 : 1
    const noteText = String(note || "").trim() || NOTE // 이 안내는 늘 보이게 한다

    let status = ""
    if (now && !sample) {
        if (values.length === 0) status = String(noDataText || "").trim() || "오늘은 붐비는 정도가 적혀 있지 않아요."
        else if (curIndex < 0) status = String(outText || "").trim() || "지금 시간대는 적혀 있지 않아요."
        else status = String(nowText || "").replace("{시간}", hourLabel(now.hour, timeStyle)).replace("{정도}", words[values[curIndex]])
    }

    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            {String(title || "").trim() ? <h3 style={{ margin: "0 0 4px", fontSize: "1.15em", lineHeight: 1.35, overflowWrap: "anywhere" }}>{String(title).trim()}</h3> : null}
            <p role="status" aria-live="polite" style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere", minHeight: "1.5em" }}>
                {status}
            </p>
            {values.length > 0 ? (
                <ul
                    aria-label={sample ? "예시 막대" : `오늘(${now ? DAY_NAMES[now.day] : ""}) 시간대별 붐비는 정도`}
                    style={{ listStyle: "none", display: "flex", alignItems: "flex-end", gap: 3, margin: "12px 0 0", padding: "0 0 0", height: height + 22, borderBottom: `1px solid ${lineColor}`, minWidth: 0 }}
                >
                    {values.map((v, i) => {
                        const h = (start + i) % 24
                        const cur = i === curIndex
                        return (
                            <li key={i} aria-current={cur ? "time" : undefined} style={{ position: "relative", flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                                <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                    {hourLabel(h, timeStyle)} {words[v]}
                                    {cur ? ", 지금" : ""}
                                </span>
                                <span aria-hidden="true" style={{ display: "block", width: "100%", maxWidth: 28, height: Math.max(4, (v / 5) * height), background: cur ? nowColor : barColor, borderRadius: "4px 4px 0 0" }} />
                                <span aria-hidden="true" style={{ display: "block", height: 20, marginTop: 2, fontSize: 11, lineHeight: "20px", fontWeight: cur ? 700 : 400, whiteSpace: "nowrap" }}>
                                    {i % step === 0 || cur ? h : ""}
                                </span>
                            </li>
                        )
                    })}
                </ul>
            ) : null}
            <p style={{ margin: "10px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{noteText}</p>
            {sample && <p style={{ margin: "8px 0 0", fontSize: 13 }}>예시 모양이에요. 오른쪽 칸에 요일마다 시간대별 값(0~5)을 넣어 주세요.</p>}
            {onCanvas && bad.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{bad.join(", ")} 칸은 0부터 5까지 숫자를 쉼표로 나눠 적어 주세요.</p>}
        </div>
    )
}

BusyChart.defaultProps = {
    title: "지금 붐비는 정도",
    startHour: 10,
    mon: "",
    tue: "",
    wed: "",
    thu: "",
    fri: "",
    sat: "",
    sun: "",
    levelWords: WORDS,
    nowText: "지금({시간})은 {정도}",
    outText: "지금 시간대는 적혀 있지 않아요.",
    noDataText: "오늘은 붐비는 정도가 적혀 있지 않아요.",
    note: NOTE,
    timeStyle: "korean",
    chartHeight: 120,
    color: "#FFFFFF",
    textColor: "#24281C",
    barColor: "#8A8F80",
    nowColor: "#2E8B3A",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 16,
}

const day = (title) => ({ type: ControlType.String as const, title, defaultValue: "", placeholder: "1,2,3,4,5,4,3,2,2,3,2,1" })
addPropertyControls(BusyChart, {
    title: { type: ControlType.String, title: "제목", defaultValue: "지금 붐비는 정도", description: "비우면 제목 없이 보여요." },
    startHour: { type: ControlType.Number, title: "첫 시간", defaultValue: 10, min: 0, max: 23, step: 1, displayStepper: true, description: "요일 칸의 첫 값이 이 시간(0~23시)부터 한 시간씩이에요." },
    mon: day("월요일"),
    tue: day("화요일"),
    wed: day("수요일"),
    thu: day("목요일"),
    fri: day("금요일"),
    sat: day("토요일"),
    sun: { ...day("일요일"), description: "0(한가함)부터 5(아주 붐빔)까지 쉼표로 나눠 적어요. 쉬는 날은 비워요." },
    levelWords: {
        type: ControlType.Array,
        title: "정도 글(0~5)",
        maxCount: 6,
        defaultValue: WORDS,
        control: { type: ControlType.String },
        description: "위에서부터 0, 1, 2, 3, 4, 5일 때 글이에요.",
    },
    nowText: { type: ControlType.String, title: "지금 글", defaultValue: "지금({시간})은 {정도}", description: "{시간}, {정도} 자리에 글이 들어가요." },
    outText: { type: ControlType.String, title: "시간대 밖 글", defaultValue: "지금 시간대는 적혀 있지 않아요." },
    noDataText: { type: ControlType.String, title: "오늘 값이 없을 때 글", defaultValue: "오늘은 붐비는 정도가 적혀 있지 않아요." },
    note: { type: ControlType.String, title: "안내 글", defaultValue: NOTE, description: "비우면 처음 글이 나와요. 이 안내는 늘 보여요.", displayTextArea: true },
    timeStyle: { type: ControlType.Enum, title: "시간 쓰는 법", options: ["korean", "24h"], optionTitles: ["오후 2시", "14시"], defaultValue: "korean", displaySegmentedControl: true },
    chartHeight: { type: ControlType.Number, title: "막대 높이", defaultValue: 120, min: 60, max: 300, step: 10 },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    barColor: { type: ControlType.Color, title: "막대 색", defaultValue: "#8A8F80" },
    nowColor: { type: ControlType.Color, title: "지금 막대 색", defaultValue: "#2E8B3A" },
    lineColor: { type: ControlType.Color, title: "바닥 줄 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
