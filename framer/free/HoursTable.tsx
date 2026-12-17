// 영업시간표 (LAYOUT BENCH 무료 플러그인) v1.0
// 요일별 시간을 표로 보여 주고, 한국 시간으로 오늘 줄을 굵게 표시한다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
const DAY_NAMES = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"]
const ORDER = [1, 2, 3, 4, 5, 6, 0] // 표는 월요일부터
const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9

// 손님 기기의 시간대와 상관없이 한국의 오늘 요일(0=일요일)
function seoulDay(d) {
    return new Date(d.getTime() + KST).getUTCDay()
}
// "11:00-21:00" → { open, close }. 닫는 시간이 이르면 다음 날 새벽까지. 비었거나 "휴무"면 null, 알아볼 수 없으면 "bad".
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
function timeLabel(min, style) {
    const h = Math.floor(min / 60) % 24
    const m = min % 60
    if (style === "24h") return min === 1440 ? "24:00" : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    const word = h === 0 ? "밤 12시" : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? "낮 12시" : `오후 ${h - 12}시`
    return m ? `${word} ${m}분` : word
}
const span = (r, style) => `${timeLabel(r.open, style)} ~ ${timeLabel(r.close === 1440 ? 1440 : r.close % 1440 || 1440, style)}`

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function HoursTable(props) {
    const { title, breakTime, breakLabel, holidayNote, timeStyle, closedText, unknownText, todayLabel, font, color, textColor, todayColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 오늘 표시는 손님 기기에서 그린 뒤에 채운다(게시한 화면은 미리 그려 두기 때문).
    const [today, setToday] = useState(-1)
    useEffect(() => {
        setToday(seoulDay(new Date()))
        if (onCanvas) return
        const timer = setInterval(() => setToday(seoulDay(new Date())), 60000)
        return () => clearInterval(timer)
    }, [onCanvas])

    const pause = parseRange(breakTime, false)
    const bad = DAYS.map((d, i) => (parseRange(props[d]) === "bad" ? DAY_NAMES[i] : "")).filter(Boolean)
    if (pause === "bad") bad.push("쉬는 시간")
    const cell = { padding: "10px 4px", borderTop: `1px solid ${lineColor}`, overflowWrap: "anywhere" as const, verticalAlign: "top" as const }

    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", font: "inherit", color: "inherit" }}>
                {title ? <caption style={{ textAlign: "left", fontWeight: 700, fontSize: "1.1em", paddingBottom: 8 }}>{title}</caption> : null}
                <tbody>
                    {ORDER.map((i) => {
                        const r = parseRange(props[DAYS[i]])
                        const isToday = i === today
                        return (
                            <tr key={i} aria-current={isToday ? "date" : undefined} style={{ background: isToday ? todayColor : "transparent", fontWeight: isToday ? 700 : 400 }}>
                                <th scope="row" style={{ ...cell, width: "38%", textAlign: "left", fontWeight: "inherit", paddingLeft: 8 }}>
                                    {DAY_NAMES[i]}
                                    {isToday && todayLabel ? ` · ${todayLabel}` : ""}
                                </th>
                                <td style={{ ...cell, textAlign: "right", paddingRight: 8 }}>{r === "bad" ? unknownText : r ? span(r, timeStyle) : closedText}</td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
            {pause && pause !== "bad" ? (
                <p style={{ margin: "10px 0 0", overflowWrap: "anywhere" }}>
                    {breakLabel} {span(pause, timeStyle)}
                </p>
            ) : null}
            {holidayNote ? <p style={{ margin: "10px 0 0", overflowWrap: "anywhere", fontSize: "0.94em" }}>{holidayNote}</p> : null}
            {onCanvas && bad.length > 0 && (
                <p style={{ margin: "8px 0 0", fontSize: 13 }}>{bad.join(", ")} 칸을 11:00-21:00처럼 적어 주세요. 쉬는 날은 비워 두세요.</p>
            )}
        </div>
    )
}

HoursTable.defaultProps = {
    title: "영업시간",
    mon: "11:00-21:00",
    tue: "11:00-21:00",
    wed: "11:00-21:00",
    thu: "11:00-21:00",
    fri: "11:00-21:00",
    sat: "11:00-21:00",
    sun: "",
    breakTime: "",
    breakLabel: "쉬는 시간",
    holidayNote: "공휴일 영업은 가게에 물어봐 주세요.",
    timeStyle: "korean",
    closedText: "쉬어요",
    unknownText: "가게에 물어봐 주세요",
    todayLabel: "오늘",
    color: "#FFFFFF",
    textColor: "#24281C",
    todayColor: "#FFF4B8",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 14,
}

const day = (title) => ({ type: ControlType.String as const, title, defaultValue: "11:00-21:00", placeholder: "11:00-21:00 (쉬면 비움)" })
addPropertyControls(HoursTable, {
    title: { type: ControlType.String, title: "제목", defaultValue: "영업시간", description: "비우면 제목 없이 표만 보여요." },
    mon: day("월요일"),
    tue: day("화요일"),
    wed: day("수요일"),
    thu: day("목요일"),
    fri: day("금요일"),
    sat: day("토요일"),
    sun: { ...day("일요일"), defaultValue: "" },
    breakTime: { type: ControlType.String, title: "쉬는 시간", placeholder: "15:00-16:30 (없으면 비움)", description: "밤 12시를 넘겨 닫으면 21:00-02:00처럼 적어요." },
    breakLabel: { type: ControlType.String, title: "쉬는 시간 글", defaultValue: "쉬는 시간" },
    holidayNote: { type: ControlType.String, title: "공휴일 안내", defaultValue: "공휴일 영업은 가게에 물어봐 주세요.", displayTextArea: true },
    timeStyle: { type: ControlType.Enum, title: "시간 쓰는 법", options: ["korean", "24h"], optionTitles: ["오후 9시", "21:00"], defaultValue: "korean", displaySegmentedControl: true },
    closedText: { type: ControlType.String, title: "쉬는 날 글", defaultValue: "쉬어요" },
    unknownText: { type: ControlType.String, title: "시간을 모를 때 글", defaultValue: "가게에 물어봐 주세요" },
    todayLabel: { type: ControlType.String, title: "오늘 표시 글", defaultValue: "오늘" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    todayColor: { type: ControlType.Color, title: "오늘 줄 색", defaultValue: "#FFF4B8" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
