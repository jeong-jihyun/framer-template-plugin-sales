// 문의 전 안내 (LAYOUT BENCH 무료 플러그인) v1.0
// 전화·카카오톡·방문처럼 물어볼 방법마다 받는 시간과 답하는 시간을 보여 주고, 한국 시간으로 지금 되는 방법을 맨 위로 올린다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const WEEK = "일월화수목금토"

function seoul(d) {
    const k = new Date(d.getTime() + KST)
    return { day: k.getUTCDay(), min: k.getUTCHours() * 60 + k.getUTCMinutes() }
}
// "09:00-18:00" → { open, close }. 닫는 시간이 이르면 다음 날 새벽까지. 비면 null(하루 종일), 알아볼 수 없으면 "bad".
function parseRange(text) {
    const s = String(text || "").trim()
    if (!s) return null
    const m = s.match(/^(\d{1,2})\s*:\s*(\d{2})\s*[-~]\s*(\d{1,2})\s*:\s*(\d{2})$/)
    if (!m) return "bad"
    const [h1, m1, h2, m2] = m.slice(1).map(Number)
    const open = h1 * 60 + m1
    let close = h2 * 60 + m2
    if (m1 > 59 || m2 > 59 || open >= 1440 || close > 1440 || open === close) return "bad"
    if (close < open) close += 1440
    return { open, close }
}
// 받는 요일과 시간 안이면 true, 아니면 false. 잘못 적었으면 null(모름).
function available(now, days, range) {
    if (range === "bad") return null
    const t = seoul(now)
    const set = String(days || "").replace(/[^일월화수목금토]/g, "")
    const on = (d) => !set || set.includes(WEEK[d])
    if (!range) return on(t.day)
    if (on(t.day) && t.min >= range.open && t.min < range.close) return true
    const y = (t.day + 6) % 7 // 어젯밤부터 이어지는 시간
    return range.close > 1440 && on(y) && t.min < range.close - 1440
}
function timeLabel(min) {
    const h = Math.floor(min / 60) % 24
    const m = min % 60
    const word = h === 0 ? "밤 12시" : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? "낮 12시" : `오후 ${h - 12}시`
    return m ? `${word} ${m}분` : word
}
const safeLink = (s) => {
    const v = String(s || "").trim()
    return /^(https?:\/\/|\/|#|mailto:|tel:|sms:)/i.test(v) ? v : ""
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ContactGuide(props) {
    const { title, methods, nowText, laterText, hoursLabel, allDayText, emptyText, font, color, textColor, cardColor, nowColor, nowTextColor, lineColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 지금 되는지는 손님 기기에서 그린 뒤에 정한다(게시한 화면은 미리 그려 두므로).
    const [now, setNow] = useState(null)
    useEffect(() => {
        setNow(new Date())
        if (onCanvas) return
        const timer = setInterval(() => setNow(new Date()), 30000)
        return () => clearInterval(timer)
    }, [onCanvas])

    const list = (methods || []).filter((m) => m && String(m.name || "").trim())
    const items = list.map((m, i) => {
        const range = parseRange(m.hours)
        return { ...m, i, range, ok: now ? available(now, m.days, range) : null }
    })
    // 지금 되는 방법을 위로. 같은 무리 안에서는 가게가 적은 차례를 지킨다.
    const rank = (x) => (x.ok === true ? 0 : x.ok === null ? 1 : 2)
    const sorted = now ? [...items].sort((a, b) => rank(a) - rank(b) || a.i - b.i) : items
    const bad = items.filter((x) => x.range === "bad").map((x) => x.name)

    return (
        <div className="lbf-cguide" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-cguide a:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            {title ? <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{title}</p> : null}
            {sorted.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 문의 방법을 넣어 주세요." : emptyText}</p>
            ) : (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
                    {sorted.map((m) => {
                        const when = m.range && m.range !== "bad" ? `${m.days ? m.days + " " : ""}${timeLabel(m.range.open)} ~ ${timeLabel(m.range.close % 1440 || 1440)}` : m.range === null ? (m.days ? `${m.days} ${allDayText}` : allDayText) : ""
                        const url = safeLink(m.link)
                        return (
                            <li key={m.i} data-ok={m.ok === true ? "now" : m.ok === false ? "later" : "unknown"} style={{ padding: 12, borderRadius: Math.max(0, radius - 4), background: cardColor, border: `1px solid ${lineColor}`, minWidth: 0 }}>
                                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px" }}>
                                    <strong style={{ minWidth: 0, overflowWrap: "anywhere", fontSize: "1.05em" }}>{m.name}</strong>
                                    {m.ok === true && nowText ? <span style={{ padding: "2px 8px", borderRadius: 999, background: nowColor, color: nowTextColor, fontSize: "0.85em", fontWeight: 700 }}>{nowText}</span> : null}
                                    {m.ok === false && laterText ? <span style={{ fontSize: "0.88em" }}>{laterText}</span> : null}
                                </div>
                                {m.reply ? <p style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>{m.reply}</p> : null}
                                {when ? (
                                    <p style={{ margin: "4px 0 0", fontSize: "0.9em", overflowWrap: "anywhere" }}>
                                        {hoursLabel} {when}
                                    </p>
                                ) : null}
                                {url && m.action ? (
                                    <a href={url} target={/^https?:/i.test(url) ? "_blank" : undefined} rel="noopener noreferrer" onClick={(e) => onCanvas && e.preventDefault()} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", marginTop: 8, minHeight: 44, minWidth: 44, maxWidth: "100%", padding: "8px 16px", boxSizing: "border-box", borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, textDecoration: "none", fontWeight: 700, overflowWrap: "anywhere" }}>
                                        {m.action}
                                    </a>
                                ) : null}
                            </li>
                        )
                    })}
                </ul>
            )}
            {onCanvas && bad.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{bad.join(", ")}의 받는 시간을 09:00-18:00처럼 적어 주세요.</p>}
        </div>
    )
}

ContactGuide.defaultProps = {
    title: "어디로 물어보면 빠를까요?",
    methods: [
        { name: "전화", reply: "받는 시간에는 바로 받아요.", days: "월화수목금", hours: "09:00-18:00", action: "전화 걸기", link: "tel:010-0000-0000" },
        { name: "카카오톡", reply: "받는 시간 안에 차례로 답해요.", days: "", hours: "09:00-22:00", action: "", link: "" },
        { name: "방문", reply: "가게에 오시면 바로 알려 드려요.", days: "화수목금토일", hours: "11:00-21:00", action: "", link: "" },
    ],
    nowText: "지금 돼요",
    laterText: "지금은 안 돼요",
    hoursLabel: "받는 시간",
    allDayText: "하루 종일",
    emptyText: "문의 방법은 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    nowColor: "#2A7F35",
    nowTextColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(ContactGuide, {
    title: { type: ControlType.String, title: "제목", defaultValue: "어디로 물어보면 빠를까요?", description: "비우면 제목을 숨겨요." },
    methods: {
        type: ControlType.Array,
        title: "문의 방법",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "방법 이름", placeholder: "전화" },
                reply: { type: ControlType.String, title: "답하는 시간", placeholder: "보통 1시간 안에 답해요", displayTextArea: true },
                days: { type: ControlType.String, title: "받는 요일", placeholder: "월화수목금 (비우면 날마다)" },
                hours: { type: ControlType.String, title: "받는 시간", placeholder: "09:00-18:00 (비우면 하루 종일)" },
                action: { type: ControlType.String, title: "버튼 글", placeholder: "전화 걸기 (없으면 비움)" },
                link: { type: ControlType.String, title: "버튼 주소", placeholder: "tel:02-000-0000 또는 https://" },
            },
        },
        defaultValue: [
            { name: "전화", reply: "받는 시간에는 바로 받아요.", days: "월화수목금", hours: "09:00-18:00", action: "전화 걸기", link: "tel:010-0000-0000" },
            { name: "카카오톡", reply: "받는 시간 안에 차례로 답해요.", days: "", hours: "09:00-22:00", action: "", link: "" },
            { name: "방문", reply: "가게에 오시면 바로 알려 드려요.", days: "화수목금토일", hours: "11:00-21:00", action: "", link: "" },
        ],
        description: "지금 받는 시간인 방법이 맨 위로 올라가요(한국 시간).",
    },
    nowText: { type: ControlType.String, title: "지금 되는 표시", defaultValue: "지금 돼요" },
    laterText: { type: ControlType.String, title: "지금 안 되는 표시", defaultValue: "지금은 안 돼요" },
    hoursLabel: { type: ControlType.String, title: "받는 시간 앞 글", defaultValue: "받는 시간" },
    allDayText: { type: ControlType.String, title: "하루 종일 글", defaultValue: "하루 종일" },
    emptyText: { type: ControlType.String, title: "방법이 없을 때 글", defaultValue: "문의 방법은 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "칸 색", defaultValue: "#FFFFFF" },
    nowColor: { type: ControlType.Color, title: "지금 돼요 색", defaultValue: "#2A7F35" },
    nowTextColor: { type: ControlType.Color, title: "지금 돼요 글자색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
