// 오늘 영업 표시 (LAYOUT BENCH 무료 플러그인) v1.0
// 요일마다 여닫는 시간을 적으면, 한국 시간으로 "지금 영업 중, 오후 9시까지"나 "오늘은 쉬어요"를 보여 준다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
const DAY_NAMES = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"]
const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9

// 손님 기기의 시간대와 상관없이 한국 시간의 요일·분·날짜를 낸다.
function seoul(d) {
    const k = new Date(d.getTime() + KST)
    return { day: k.getUTCDay(), min: k.getUTCHours() * 60 + k.getUTCMinutes(), date: k.toISOString().slice(0, 10) }
}
function dayBefore(date) {
    return new Date(Date.parse(date + "T00:00:00Z") - 86400000).toISOString().slice(0, 10)
}
// "11:00-21:00" → { open: 660, close: 1260 }. 닫는 시간이 여는 시간보다 이르면 다음 날 새벽까지로 본다.
// 비었거나 "휴무"면 null(쉬는 날), 알아볼 수 없으면 "bad".
function parseRange(text, overnight = true) {
    const s = String(text || "").trim()
    if (!s || /휴무|쉼|쉬/.test(s)) return null
    const m = s.match(/^(\d{1,2})\s*:\s*(\d{2})\s*[-~]\s*(\d{1,2})\s*:\s*(\d{2})$/)
    if (!m) return "bad"
    const [h1, m1, h2, m2] = m.slice(1).map(Number)
    const open = h1 * 60 + m1
    let close = h2 * 60 + m2
    if (m1 > 59 || m2 > 59 || open >= 1440 || close > 1440 || open === close) return "bad"
    if (close < open) {
        if (!overnight) return "bad"
        close += 1440
    }
    return { open, close }
}
function inClosedDates(list, date) {
    return (list || []).some((raw) => {
        const s = String(raw || "").trim()
        const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:\s*~\s*(\d{4}-\d{2}-\d{2}))?$/)
        if (!m) return false
        return date >= m[1] && date <= (m[2] || m[1])
    })
}
function timeLabel(min, style) {
    const h = Math.floor(min / 60) % 24
    const m = min % 60
    if (style === "24h") return min === 1440 ? "24:00" : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    const word = h === 0 ? "밤 12시" : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? "낮 12시" : `오후 ${h - 12}시`
    return m ? `${word} ${m}분` : word
}

// 지금 상태: open(영업 중) · break(쉬는 시간) · before(아직 안 열었음) · after(오늘 끝남) · closed(쉬는 날) · unknown(시간을 알아볼 수 없음)
function openState(now, week, breakText, closedDates) {
    const t = seoul(now)
    const range = parseRange(breakText, false)
    const pause = range && range !== "bad" ? range : null
    const paused = (min) => pause && min >= pause.open && min < pause.close
    // 어제 연 가게가 밤 12시를 넘겨 아직 열려 있는지 먼저 본다.
    const yesterday = week[(t.day + 6) % 7]
    if (yesterday && yesterday !== "bad" && yesterday.close > 1440 && t.min < yesterday.close - 1440 && !inClosedDates(closedDates, dayBefore(t.date)))
        return paused(t.min) ? { kind: "break", at: pause.close } : { kind: "open", at: yesterday.close - 1440 }
    const today = week[t.day]
    if (inClosedDates(closedDates, t.date)) return { kind: "closed" }
    if (today === "bad") return { kind: "unknown" }
    if (!today) return { kind: "closed" }
    if (t.min < today.open) return { kind: "before", at: today.open }
    if (t.min < today.close) return paused(t.min) ? { kind: "break", at: pause.close } : { kind: "open", at: today.close % 1440 || 1440 }
    return { kind: "after" }
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function OpenNow(props) {
    const { breakTime, closedDates, timeStyle, openText, breakText, beforeText, afterText, closedText, unknownText, font, color, textColor, openDot, closedDot, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 게시한 화면은 미리 그려 두므로, 시간에 따른 글은 손님 기기에서 그린 뒤에 채운다.
    const [now, setNow] = useState(null)
    useEffect(() => {
        setNow(new Date())
        if (onCanvas) return
        const timer = setInterval(() => setNow(new Date()), 30000)
        return () => clearInterval(timer)
    }, [onCanvas])

    const week = DAYS.map((d) => parseRange(props[d]))
    const bad = DAYS.map((d, i) => (week[i] === "bad" ? DAY_NAMES[i] : "")).filter(Boolean)
    if (parseRange(breakTime, false) === "bad") bad.push("쉬는 시간")
    const empty = week.every((r) => r === null) // 요일을 모두 비웠으면 쉬는 날로 보지 않고 '물어봐 주세요'
    const state = !now ? null : empty ? { kind: "unknown" } : openState(now, week, breakTime, closedDates)
    const words = { open: openText, break: breakText, before: beforeText, after: afterText, closed: closedText, unknown: unknownText }
    const text = state ? String(words[state.kind] || "").replace("{시간}", state.at ? timeLabel(state.at, timeStyle) : "") : ""
    const lit = state && state.kind === "open"

    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <div role="status" aria-live="polite" style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span aria-hidden="true" style={{ flex: "none", width: 10, height: 10, borderRadius: "50%", background: lit ? openDot : closedDot }} />
                <span style={{ minWidth: 0, overflowWrap: "anywhere", fontWeight: 600 }}>{text || " "}</span>
            </div>
            {onCanvas && empty && <div style={{ marginTop: 8, fontSize: 13, fontWeight: 400 }}>오른쪽 칸에 요일마다 여닫는 시간을 넣어 주세요.</div>}
            {onCanvas && bad.length > 0 && (
                <div style={{ marginTop: 8, fontSize: 13, fontWeight: 400 }}>{bad.join(", ")} 칸을 11:00-21:00처럼 적어 주세요. 쉬는 날은 비워 두세요.</div>
            )}
        </div>
    )
}

OpenNow.defaultProps = {
    mon: "11:00-21:00",
    tue: "11:00-21:00",
    wed: "11:00-21:00",
    thu: "11:00-21:00",
    fri: "11:00-21:00",
    sat: "11:00-21:00",
    sun: "",
    breakTime: "",
    closedDates: [],
    timeStyle: "korean",
    openText: "지금 영업 중, {시간}까지",
    breakText: "쉬는 시간이에요, {시간}에 다시 열어요",
    beforeText: "오늘 {시간}에 열어요",
    afterText: "오늘 영업이 끝났어요",
    closedText: "오늘은 쉬어요",
    unknownText: "영업시간은 가게에 물어봐 주세요",
    color: "#FFFFFF",
    textColor: "#24281C",
    openDot: "#2E8B3A",
    closedDot: "#8A8F80",
    radius: 14,
    padding: 14,
}

const day = (title) => ({ type: ControlType.String as const, title, defaultValue: "11:00-21:00", placeholder: "11:00-21:00 (쉬면 비움)" })
addPropertyControls(OpenNow, {
    mon: day("월요일"),
    tue: day("화요일"),
    wed: day("수요일"),
    thu: day("목요일"),
    fri: day("금요일"),
    sat: day("토요일"),
    sun: { ...day("일요일"), defaultValue: "" },
    breakTime: { type: ControlType.String, title: "쉬는 시간", placeholder: "15:00-16:30 (없으면 비움)", description: "날마다 같은 시간에 쉬면 적어요. 밤 12시를 넘겨 닫으면 21:00-02:00처럼 적어요." },
    closedDates: {
        type: ControlType.Array,
        title: "임시 휴무 날짜",
        control: { type: ControlType.String, placeholder: "2026-12-25 또는 2026-02-16~2026-02-18" },
    },
    timeStyle: { type: ControlType.Enum, title: "시간 쓰는 법", options: ["korean", "24h"], optionTitles: ["오후 9시", "21:00"], defaultValue: "korean", displaySegmentedControl: true },
    openText: { type: ControlType.String, title: "영업 중 글", defaultValue: "지금 영업 중, {시간}까지", description: "{시간} 자리에 닫는 시간이 들어가요." },
    breakText: { type: ControlType.String, title: "쉬는 시간 글", defaultValue: "쉬는 시간이에요, {시간}에 다시 열어요" },
    beforeText: { type: ControlType.String, title: "열기 전 글", defaultValue: "오늘 {시간}에 열어요" },
    afterText: { type: ControlType.String, title: "끝난 뒤 글", defaultValue: "오늘 영업이 끝났어요" },
    closedText: { type: ControlType.String, title: "쉬는 날 글", defaultValue: "오늘은 쉬어요" },
    unknownText: { type: ControlType.String, title: "시간을 모를 때 글", defaultValue: "영업시간은 가게에 물어봐 주세요" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    openDot: { type: ControlType.Color, title: "영업 중 점", defaultValue: "#2E8B3A" },
    closedDot: { type: ControlType.Color, title: "쉬는 중 점", defaultValue: "#8A8F80" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
