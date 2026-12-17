// 행사 달력 (LAYOUT BENCH 무료 플러그인) v1.0
// 한 달 달력에 행사가 점으로 보이고, 날을 누르면 행사 내용이 나온다. 부품 폭이 좁으면(폰) 그달 행사 목록으로 바뀐다. 오늘은 한국 날짜로 정한다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const WEEK = "일월화수목금토"
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const pad = (n) => String(n).padStart(2, "0")
function validDate(s) {
    const m = String(s || "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    if (!m) return ""
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    if (mo < 1 || mo > 12 || d < 1) return ""
    const t = new Date(Date.UTC(y, mo - 1, d))
    if (t.getUTCDate() !== d) return ""
    return `${y}-${pad(mo)}-${pad(d)}`
}
const dayOfWeek = (date) => new Date(date + "T00:00:00Z").getUTCDay()
const monthKey = (y, m) => `${y}-${pad(m)}`
function Arrow({ left }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d={left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function EventCalendar(props) {
    const { title, events, listBelow, prevLabel, nextLabel, emptyText, todayLabel, font, color, textColor, dotColor, todayColor, selectColor, lineColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const root = useRef(null)
    const [today, setToday] = useState("")
    const [month, setMonth] = useState(null) // { y, m }
    const [wide, setWide] = useState(false) // 처음(미리 그린 화면)에는 넘치지 않는 목록으로
    const [picked, setPicked] = useState("")

    // 오늘과 이번 달은 손님 기기에서 그린 뒤에 정한다.
    useEffect(() => {
        const t = seoulDate(new Date())
        setToday(t)
        setMonth({ y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) })
    }, [])
    // 부품 폭을 재어 달력과 목록 중 하나를 고른다.
    useEffect(() => {
        const el = root.current
        if (!el) return
        const limit = Math.max(320, Number(listBelow) || 560)
        const measure = () => setWide(el.getBoundingClientRect().width >= limit)
        measure()
        if (typeof ResizeObserver === "undefined") {
            window.addEventListener("resize", measure)
            return () => window.removeEventListener("resize", measure)
        }
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [listBelow])

    const given = (events || []).filter((e) => e && String(e.title || "").trim())
    // 처음 값은 비어 있다. 지어낸 행사가 손님에게 보이지 않게, 예시는 편집 화면에서만 이번 달에 보여 준다.
    const sample = onCanvas && given.length === 0 && today
    const source = sample
        ? [
              { date: today.slice(0, 8) + "10", title: "예시 행사", text: "편집 화면에서만 보이는 예시예요." },
              { date: today.slice(0, 8) + "20", title: "예시 행사 2", text: "" },
          ]
        : events || []
    const all = source
        .map((e, i) => ({ date: validDate(e && e.date), title: String((e && e.title) || "").trim(), text: String((e && e.text) || "").trim(), i, raw: e }))
        .filter((e) => e.title)
    const good = all.filter((e) => e.date).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.i - b.i))
    const bad = all.filter((e) => !e.date)
    const byDate = {}
    for (const e of good) (byDate[e.date] = byDate[e.date] || []).push(e)

    const box = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }
    const focusStyle = <style>{`.lbf-evcal button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
    if (!month)
        return (
            <div ref={root} className="lbf-evcal" style={box}>
                {title ? <p style={{ margin: 0, fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{title}</p> : null}
            </div>
        )

    const key = monthKey(month.y, month.m)
    const inMonth = good.filter((e) => e.date.startsWith(key))
    const days = new Date(Date.UTC(month.y, month.m, 0)).getUTCDate()
    const first = dayOfWeek(`${key}-01`)
    // 고른 날이 없으면, 이번 달이면 오늘 이후 첫 행사 날, 아니면 그달 첫 행사 날을 보여 준다.
    const fallback = (inMonth.find((e) => today.startsWith(key) && e.date >= today) || inMonth[0] || { date: "" }).date
    const selected = picked && picked.startsWith(key) && byDate[picked] ? picked : fallback
    const move = (step) => {
        const n = month.m + step
        setMonth({ y: month.y + Math.floor((n - 1) / 12), m: ((n - 1 + 120) % 12) + 1 })
        setPicked("")
    }
    const dayWord = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 (${WEEK[dayOfWeek(date)]})`
    const navBtn = { width: 44, height: 44, flex: "none", display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: Math.min(radius, 22), background: buttonColor, color: buttonTextColor, cursor: "pointer" }

    const cells = []
    for (let i = 0; i < first; i++) cells.push(null)
    for (let d = 1; d <= days; d++) cells.push(`${key}-${pad(d)}`)
    while (cells.length % 7) cells.push(null)
    const weeks = []
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

    const eventList = (list) => (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {list.map((e) => (
                <li key={e.i} style={{ minWidth: 0 }}>
                    <strong style={{ overflowWrap: "anywhere" }}>{e.title}</strong>
                    {e.text ? <p style={{ margin: "2px 0 0", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{e.text}</p> : null}
                </li>
            ))}
        </ul>
    )

    return (
        <div ref={root} className="lbf-evcal" data-view={wide ? "grid" : "list"} style={box}>
            {focusStyle}
            {title ? <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{title}</p> : null}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <button type="button" onClick={() => move(-1)} aria-label={prevLabel || "지난달"} style={navBtn}>
                    <Arrow left />
                </button>
                <p aria-live="polite" style={{ flex: 1, minWidth: 0, margin: 0, textAlign: "center", fontWeight: 700, overflowWrap: "anywhere" }}>
                    {month.y}년 {month.m}월
                </p>
                <button type="button" onClick={() => move(1)} aria-label={nextLabel || "다음 달"} style={navBtn}>
                    <Arrow left={false} />
                </button>
            </div>

            {wide ? (
                <>
                    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", font: "inherit", color: "inherit" }}>
                        <caption style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                            {month.y}년 {month.m}월 행사 달력
                        </caption>
                        <thead>
                            <tr>
                                {WEEK.split("").map((w) => (
                                    <th key={w} scope="col" style={{ padding: "4px 0", fontSize: "0.85em", fontWeight: 600 }}>
                                        {w}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {weeks.map((w, wi) => (
                                <tr key={wi}>
                                    {w.map((date, di) => {
                                        if (!date) return <td key={di} style={{ borderTop: `1px solid ${lineColor}` }} />
                                        const list = byDate[date] || []
                                        const isToday = date === today
                                        const isSel = date === selected
                                        const n = Number(date.slice(8, 10))
                                        const inner = (
                                            <>
                                                <span style={{ fontWeight: isToday ? 800 : 500 }}>{n}</span>
                                                <span aria-hidden="true" style={{ display: "flex", gap: 3, justifyContent: "center", minHeight: 8 }}>
                                                    {list.slice(0, 3).map((e) => (
                                                        <span key={e.i} style={{ width: 7, height: 7, borderRadius: "50%", background: dotColor }} />
                                                    ))}
                                                </span>
                                            </>
                                        )
                                        const cellBox = { display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", gap: 2, width: "100%", minHeight: 52, padding: "4px 0", boxSizing: "border-box" as const, borderRadius: Math.max(0, Math.min(radius - 4, 12)), background: isSel ? selectColor : isToday ? todayColor : "transparent", color: "inherit", font: "inherit" }
                                        return (
                                            <td key={di} aria-current={isToday ? "date" : undefined} style={{ padding: 2, borderTop: `1px solid ${lineColor}`, textAlign: "center", verticalAlign: "top" }}>
                                                {list.length ? (
                                                    <button type="button" onClick={() => setPicked(date)} aria-pressed={isSel} aria-label={`${dayWord(date)}${isToday && todayLabel ? " " + todayLabel : ""}, 행사 ${list.length}개: ${list.map((e) => e.title).join(", ")}`} style={{ ...cellBox, minWidth: 44, border: 0, cursor: "pointer" }}>
                                                        {inner}
                                                    </button>
                                                ) : (
                                                    <div style={cellBox}>{inner}</div>
                                                )}
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div aria-live="polite" style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${lineColor}` }}>
                        {selected ? (
                            <>
                                <p style={{ margin: "0 0 6px", fontWeight: 700 }}>
                                    {dayWord(selected)}
                                    {selected === today && todayLabel ? ` · ${todayLabel}` : ""}
                                </p>
                                {eventList(byDate[selected])}
                            </>
                        ) : (
                            <p style={{ margin: 0, overflowWrap: "anywhere" }}>{emptyText}</p>
                        )}
                    </div>
                </>
            ) : inMonth.length ? (
                <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                    {Object.keys(byDate)
                        .filter((d) => d.startsWith(key))
                        .map((date) => (
                            <li key={date} aria-current={date === today ? "date" : undefined} style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", padding: "10px 8px", borderTop: `1px solid ${lineColor}`, background: date === today ? todayColor : "transparent", borderRadius: date === today ? 8 : 0 }}>
                                <span style={{ flex: "0 0 auto", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor }} />
                                    {dayWord(date)}
                                    {date === today && todayLabel ? ` · ${todayLabel}` : ""}
                                </span>
                                <div style={{ flex: "1 1 180px", minWidth: 0 }}>{eventList(byDate[date])}</div>
                            </li>
                        ))}
                </ol>
            ) : (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{emptyText}</p>
            )}
            {onCanvas && (sample || good.length === 0) && <p style={{ margin: "8px 0 0", fontSize: 13 }}>예시 행사는 편집 화면에서만 보여요. 오른쪽 칸에 실제 행사(날짜, 제목, 글)를 넣어 주세요.</p>}
            {onCanvas && bad.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{bad.map((e) => e.title).join(", ")}의 날짜를 2026-12-24처럼 적어 주세요.</p>}
        </div>
    )
}

EventCalendar.defaultProps = {
    title: "이달의 행사",
    events: [],
    listBelow: 560,
    prevLabel: "지난달",
    nextLabel: "다음 달",
    emptyText: "이 달에는 행사가 없어요.",
    todayLabel: "오늘",
    color: "#FFFFFF",
    textColor: "#24281C",
    dotColor: "#2E8B3A",
    todayColor: "#FFF4B8",
    selectColor: "#FFE45C",
    lineColor: "#E3E6DA",
    buttonColor: "#FFF4B8",
    buttonTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(EventCalendar, {
    title: { type: ControlType.String, title: "제목", defaultValue: "이달의 행사", description: "비우면 제목을 숨겨요." },
    events: {
        type: ControlType.Array,
        title: "행사",
        control: {
            type: ControlType.Object,
            controls: {
                date: { type: ControlType.String, title: "날짜", placeholder: "2026-12-24" },
                title: { type: ControlType.String, title: "제목", placeholder: "행사 이름" },
                text: { type: ControlType.String, title: "글", displayTextArea: true, placeholder: "시간, 장소 등 (없으면 비움)" },
            },
        },
        defaultValue: [],
        description: "날짜는 한국 날짜로 적어요. 비워 두면 편집 화면에서만 예시가 보여요.",
    },
    listBelow: { type: ControlType.Number, title: "목록으로 바뀌는 폭", defaultValue: 560, min: 320, max: 1000, step: 10, unit: "px", description: "부품 폭이 이보다 좁으면 달력 대신 목록으로 보여요." },
    prevLabel: { type: ControlType.String, title: "지난달 단추 이름", defaultValue: "지난달" },
    nextLabel: { type: ControlType.String, title: "다음 달 단추 이름", defaultValue: "다음 달" },
    emptyText: { type: ControlType.String, title: "행사가 없을 때 글", defaultValue: "이 달에는 행사가 없어요." },
    todayLabel: { type: ControlType.String, title: "오늘 표시 글", defaultValue: "오늘" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    dotColor: { type: ControlType.Color, title: "행사 점 색", defaultValue: "#2E8B3A" },
    todayColor: { type: ControlType.Color, title: "오늘 색", defaultValue: "#FFF4B8" },
    selectColor: { type: ControlType.Color, title: "고른 날 색", defaultValue: "#FFE45C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    buttonColor: { type: ControlType.Color, title: "넘기기 단추 색", defaultValue: "#FFF4B8" },
    buttonTextColor: { type: ControlType.Color, title: "넘기기 단추 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
