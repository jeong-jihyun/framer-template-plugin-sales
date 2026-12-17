// 일정에 넣기 (LAYOUT BENCH 무료 플러그인) v1.0
// 행사 제목·시간·장소를 적으면, 손님이 구글 달력에 넣거나 폰 달력용 .ics 파일을 받을 수 있다. 시간은 한국 시간으로 적는다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const WEEK = "일월화수목금토"
const pad = (n) => String(n).padStart(2, "0")

// "2026-12-24 18:00" → 한국 시간으로 본 그 순간(밀리초). "2026-12-24"만 적으면 하루 종일 행사. 알아볼 수 없으면 null.
function parseWhen(text) {
    const s = String(text || "").trim()
    const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2}))?$/)
    if (!m) return null
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const allDay = m[4] === undefined
    const h = allDay ? 0 : Number(m[4])
    const mi = allDay ? 0 : Number(m[5])
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null
    const utc = Date.UTC(y, mo - 1, d, h, mi)
    const back = new Date(utc)
    if (back.getUTCDate() !== d) return null // 2월 30일 같은 날짜
    return { ms: utc - KST, allDay }
}
// 한국 시간으로 본 날짜·시각 조각
function seoulParts(ms) {
    const k = new Date(ms + KST)
    return { y: k.getUTCFullYear(), mo: k.getUTCMonth() + 1, d: k.getUTCDate(), day: k.getUTCDay(), h: k.getUTCHours(), mi: k.getUTCMinutes() }
}
const utcStamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "") // 20261224T090000Z
const dateStamp = (ms) => {
    const p = seoulParts(ms)
    return `${p.y}${pad(p.mo)}${pad(p.d)}`
}
function timeWord(h, mi) {
    const word = h === 0 ? "밤 12시" : h < 6 ? `새벽 ${h}시` : h < 12 ? `오전 ${h}시` : h === 12 ? "낮 12시" : `오후 ${h - 12}시`
    return mi ? `${word} ${mi}분` : word
}
const dateWord = (p) => `${p.y}년 ${p.mo}월 ${p.d}일 (${WEEK[p.day]})`
function whenLabel(start, end, allDay) {
    const a = seoulParts(start)
    if (allDay) {
        const last = seoulParts(end - 86400000)
        const same = a.y === last.y && a.mo === last.mo && a.d === last.d
        return same ? dateWord(a) : `${dateWord(a)} ~ ${dateWord(last)}`
    }
    const b = seoulParts(end)
    const same = a.y === b.y && a.mo === b.mo && a.d === b.d
    return same ? `${dateWord(a)} ${timeWord(a.h, a.mi)} ~ ${timeWord(b.h, b.mi)}` : `${dateWord(a)} ${timeWord(a.h, a.mi)} ~ ${dateWord(b)} ${timeWord(b.h, b.mi)}`
}
// 달력 파일 글자에서 특별한 글자를 막는다.
const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")
// 한 줄이 75바이트를 넘으면 접는다(한글은 3바이트). 글자 중간에서 자르지 않는다.
function fold(line) {
    const out = []
    let cur = ""
    let bytes = 0
    for (const ch of line) {
        const b = new TextEncoder().encode(ch).length
        const limit = out.length === 0 ? 75 : 74
        if (bytes + b > limit) {
            out.push(cur)
            cur = ""
            bytes = 0
        }
        cur += ch
        bytes += b
    }
    out.push(cur)
    return out.join("\r\n ")
}
function hash(s) {
    let h = 5381
    for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
    return h.toString(36)
}
function buildIcs({ title, start, end, allDay, place, details, stamp }) {
    const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//LAYOUT BENCH//AddCalendar 1.0//KO",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        `UID:${hash(title + start + end)}-${start}@layoutbench`,
        `DTSTAMP:${utcStamp(stamp)}`,
        // 하루 종일 행사는 한국 날짜로, 시간이 있는 행사는 세계 표준시(Z)로 적어 어느 나라 폰에서도 같은 순간이 된다.
        allDay ? `DTSTART;VALUE=DATE:${dateStamp(start)}` : `DTSTART:${utcStamp(start)}`,
        allDay ? `DTEND;VALUE=DATE:${dateStamp(end)}` : `DTEND:${utcStamp(end)}`,
        `SUMMARY:${esc(title)}`,
    ]
    if (String(place || "").trim()) lines.push(`LOCATION:${esc(String(place).trim())}`)
    if (String(details || "").trim()) lines.push(`DESCRIPTION:${esc(String(details).trim())}`)
    lines.push("END:VEVENT", "END:VCALENDAR")
    return lines.map(fold).join("\r\n") + "\r\n"
}
function googleUrl({ title, start, end, allDay, place, details }) {
    const dates = allDay ? `${dateStamp(start)}/${dateStamp(end)}` : `${utcStamp(start)}/${utcStamp(end)}`
    const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates, ctz: "Asia/Seoul" })
    if (String(details || "").trim()) q.set("details", String(details).trim())
    if (String(place || "").trim()) q.set("location", String(place).trim())
    return "https://calendar.google.com/calendar/render?" + q.toString()
}
function Cal() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function AddCalendar(props) {
    const { title, start, end, place, details, googleText, icsText, fileName, timeNote, unknownText, font, color, textColor, buttonColor, buttonTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 파일을 만든 때(DTSTAMP)는 손님 기기에서 그린 뒤에 채운다. 그 전에는 행사 시작 때를 쓴다.
    const [stamp, setStamp] = useState(null)
    useEffect(() => setStamp(Date.now()), [])

    const name = String(title || "").trim()
    const s = parseWhen(start)
    const rawEnd = String(end || "").trim()
    const e = parseWhen(end)
    const notes = []
    let event = null
    if (name && s) {
        let endMs
        if (s.allDay) endMs = (e && e.allDay && e.ms >= s.ms ? e.ms : s.ms) + 86400000 // 끝 날짜까지 포함
        else endMs = e && !e.allDay && e.ms > s.ms ? e.ms : s.ms + 60 * 60 * 1000 // 끝을 비웠거나 잘못 적으면 1시간
        if (rawEnd && (!e || e.allDay !== s.allDay || (s.allDay ? e.ms < s.ms : e.ms <= s.ms))) notes.push("끝나는 때를 시작보다 뒤로, 시작과 같은 모양으로 적어 주세요. 지금은 시작부터 1시간(하루 종일이면 그날 하루)으로 넣어요.")
        event = { title: name, start: s.ms, end: endMs, allDay: s.allDay, place, details, stamp: stamp ?? s.ms }
    } else {
        if (!name) notes.push("오른쪽 칸에 행사 제목을 넣어 주세요.")
        if (!s) notes.push("시작을 2026-12-24 18:00처럼 한국 시간으로 적어 주세요. 하루 종일이면 2026-12-24만 적어요.")
    }

    const box = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box" as const, padding, background: color, color: textColor, borderRadius: radius }
    if (!event && !onCanvas) return null // 날짜가 없으면 손님 화면에서는 숨긴다(지난 예시 날짜가 보이지 않게)
    if (!event)
        return (
            <div style={box}>
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{name || ""}</p>
                <p style={{ margin: name ? "6px 0 0" : 0, overflowWrap: "anywhere" }}>{unknownText}</p>
                {onCanvas && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{notes.join(" ")}</p>}
            </div>
        )

    const ics = buildIcs(event)
    const file = (String(fileName || "").trim() || "event").replace(/[\\/:*?"<>|]/g, "").replace(/\.ics$/i, "") + ".ics"
    const btn = { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, flex: "1 1 180px", minHeight: 48, minWidth: 44, padding: "10px 14px", boxSizing: "border-box" as const, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, textDecoration: "none", fontWeight: 700, textAlign: "center" as const, overflowWrap: "anywhere" as const }
    const stop = (ev) => onCanvas && ev.preventDefault()
    return (
        <div className="lbf-addcal" style={box}>
            <style>{`.lbf-addcal a:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            <p style={{ margin: 0, fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{event.title}</p>
            <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>
                {whenLabel(event.start, event.end, event.allDay)}
                {timeNote ? <span style={{ fontSize: "0.88em" }}> · {timeNote}</span> : null}
            </p>
            {String(place || "").trim() ? <p style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>{String(place).trim()}</p> : null}
            {String(details || "").trim() ? <p style={{ margin: "8px 0 0", paddingTop: 8, borderTop: `1px solid ${lineColor}`, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{String(details).trim()}</p> : null}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {googleText ? (
                    <a href={googleUrl(event)} target="_blank" rel="noopener noreferrer" onClick={stop} style={btn}>
                        <Cal />
                        <span>{googleText}</span>
                    </a>
                ) : null}
                {icsText ? (
                    <a href={"data:text/calendar;charset=utf-8," + encodeURIComponent(ics)} download={file} onClick={stop} style={btn}>
                        <Cal />
                        <span>{icsText}</span>
                    </a>
                ) : null}
            </div>
            {onCanvas && notes.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{notes.join(" ")}</p>}
        </div>
    )
}

AddCalendar.defaultProps = {
    title: "행사 이름",
    start: "",
    end: "",
    place: "예시시 예시구 예시로 12",
    details: "",
    googleText: "구글 달력에 넣기",
    icsText: "폰 달력에 넣기",
    fileName: "event",
    timeNote: "한국 시간",
    unknownText: "행사 시간은 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 14,
}

addPropertyControls(AddCalendar, {
    title: { type: ControlType.String, title: "제목", defaultValue: "행사 이름" },
    start: { type: ControlType.String, title: "시작", defaultValue: "", placeholder: "2026-12-24 18:00", description: "한국 시간으로 적어요. 하루 종일이면 날짜만 적어요. 비우면 손님 화면에서 숨겨요." },
    end: { type: ControlType.String, title: "끝", defaultValue: "", placeholder: "2026-12-24 20:00 (비우면 1시간)" },
    place: { type: ControlType.String, title: "장소", defaultValue: "예시시 예시구 예시로 12", placeholder: "없으면 비움" },
    details: { type: ControlType.String, title: "글", defaultValue: "", displayTextArea: true, placeholder: "달력에 함께 넣을 안내 (없으면 비움)" },
    googleText: { type: ControlType.String, title: "구글 버튼 글", defaultValue: "구글 달력에 넣기", description: "비우면 이 버튼을 숨겨요." },
    icsText: { type: ControlType.String, title: "폰 달력 버튼 글", defaultValue: "폰 달력에 넣기", description: ".ics 파일을 받아요. 아이폰·갤럭시·아웃룩 달력이 열어요. 비우면 숨겨요." },
    fileName: { type: ControlType.String, title: "파일 이름", defaultValue: "event", placeholder: "영어로 적으면 안전해요" },
    timeNote: { type: ControlType.String, title: "시간 옆 글", defaultValue: "한국 시간" },
    unknownText: { type: ControlType.String, title: "시간을 모를 때 글", defaultValue: "행사 시간은 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
