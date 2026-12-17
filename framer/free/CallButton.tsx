// 전화 걸기 버튼 (LAYOUT BENCH 무료 플러그인) v1.0
// 폰에서는 바로 전화를 걸고, PC에서는 번호를 복사한다. 받는 시간이 아니면 안내 글을 보여 준다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const WEEK = "일월화수목금토"

function seoul(d) {
    const k = new Date(d.getTime() + KST)
    return { day: k.getUTCDay(), min: k.getUTCHours() * 60 + k.getUTCMinutes() }
}
// "09:00-18:00" → { open, close }. 닫는 시간이 이르면 다음 날 새벽까지. 비면 null(늘 받음), 알아볼 수 없으면 "bad".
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
// 받는 요일(예: "월화수목금")과 시간 안이면 true. 요일을 비우면 날마다, 시간을 비우면 하루 종일.
function answering(now, days, range) {
    if (range === "bad") return true // 잘못 적었으면 막지 않는다(편집 화면에 안내가 나온다)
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
async function copyText(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch (e) {}
    const back = document.activeElement as HTMLElement | null
    try {
        const area = document.createElement("textarea")
        area.value = text
        area.setAttribute("readonly", "")
        area.style.cssText = "position:fixed;top:0;left:0;opacity:0"
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand("copy")
        area.remove()
        if (back && back.focus) back.focus()
        return ok
    } catch (e) {
        if (back && back.focus) back.focus()
        return false
    }
}
function Phone({ size }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M6.6 3.5 9 3l1.6 4.2-2 1.4a12 12 0 0 0 6.8 6.8l1.4-2L21 15l-.5 2.4a2.5 2.5 0 0 1-2.6 2C10.3 19 5 13.7 4.6 6.1a2.5 2.5 0 0 1 2-2.6Z" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 320
 */
export default function CallButton(props) {
    const { number, label, showNumber, days, hours, offText, hoursLabel, copiedText, selectText, font, color, textColor, noteColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const digits = String(number || "").replace(/[^0-9+]/g, "")
    const range = parseRange(hours)
    const [phone, setPhone] = useState(true) // 미리 그린 화면에서는 전화 링크로 둔다
    const [open, setOpen] = useState(true)
    const [msg, setMsg] = useState("")
    const numberRef = useRef(null)
    const timer = useRef(null)

    useEffect(() => {
        const touch = window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches
        setPhone(touch || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent))
        const check = () => setOpen(answering(new Date(), days, range))
        check()
        if (onCanvas) return
        const t = setInterval(check, 30000)
        return () => clearInterval(t)
    }, [onCanvas, days, hours])
    useEffect(() => () => clearTimeout(timer.current), [])

    const press = async (e) => {
        if (onCanvas) return e.preventDefault()
        if (phone) return // 폰은 tel: 링크가 전화를 건다
        e.preventDefault()
        const ok = await copyText(String(number || "").trim())
        setMsg(ok ? "copied" : "select")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setMsg(""), ok ? 4000 : 15000)
    }
    // 복사가 막힌 브라우저에서는 번호 글자를 골라 두어 손님이 직접 복사하게 한다.
    useEffect(() => {
        if (msg !== "select" || !numberRef.current) return
        const r = document.createRange()
        r.selectNodeContents(numberRef.current)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(r)
    }, [msg])

    const when = range && range !== "bad" ? `${days ? days + " " : ""}${timeLabel(range.open)} ~ ${timeLabel(range.close % 1440 || 1440)}` : days
    if (digits.replace("+", "").length < 3)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 전화번호를 넣어 주세요.
            </div>
        )
    return (
        <div className="lbf-call" style={{ ...style, fontSize: 17, lineHeight: 1.4, ...font, width: "100%", boxSizing: "border-box" }}>
            <style>{`.lbf-call a:focus-visible{outline:3px solid ${noteColor};outline-offset:3px}`}</style>
            {!open && (
                <p style={{ margin: "0 0 8px", fontSize: "0.88em", color: noteColor, overflowWrap: "anywhere" }}>
                    {offText}
                    {when ? ` · ${hoursLabel} ${when}` : ""}
                </p>
            )}
            <a
                href={`tel:${digits}`}
                onClick={press}
                aria-label={`${label} ${number}`}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "4px 10px", minHeight: 52, padding: "10px 16px", boxSizing: "border-box", borderRadius: radius, background: color, color: textColor, textDecoration: "none", fontWeight: 700, textAlign: "center", overflowWrap: "anywhere" }}
            >
                <Phone size={20} />
                <span>{label}</span>
                {showNumber && <span style={{ fontWeight: 500 }}>{number}</span>}
            </a>
            <p role="status" aria-live="polite" style={{ margin: msg ? "8px 0 0" : 0, fontSize: "0.88em", color: noteColor, overflowWrap: "anywhere" }}>
                {msg === "copied" ? copiedText : ""}
                {msg === "select" ? selectText + " " : ""}
                {msg === "select" && (
                    <span ref={numberRef} style={{ fontWeight: 700, userSelect: "all" }}>
                        {number}
                    </span>
                )}
            </p>
            {onCanvas && range === "bad" && <p style={{ margin: "8px 0 0", fontSize: 13, color: noteColor }}>받는 시간을 09:00-18:00처럼 적어 주세요.</p>}
            {onCanvas && digits === "01000000000" && <p style={{ margin: "8px 0 0", fontSize: 13, color: noteColor }}>예시 번호예요. 가게 번호로 바꿔 주세요.</p>}
        </div>
    )
}

CallButton.defaultProps = {
    number: "010-0000-0000",
    label: "전화 걸기",
    showNumber: true,
    days: "월화수목금",
    hours: "09:00-18:00",
    offText: "지금은 전화를 받지 않아요",
    hoursLabel: "받는 시간",
    copiedText: "번호를 복사했어요",
    selectText: "복사가 막혀 번호를 골라 두었어요:",
    color: "#24281C",
    textColor: "#FFFFFF",
    noteColor: "#3F4536",
    radius: 14,
}

addPropertyControls(CallButton, {
    number: { type: ControlType.String, title: "전화번호", defaultValue: "010-0000-0000", placeholder: "02-000-0000" },
    label: { type: ControlType.String, title: "버튼 글", defaultValue: "전화 걸기" },
    showNumber: { type: ControlType.Boolean, title: "번호 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    days: { type: ControlType.String, title: "받는 요일", defaultValue: "월화수목금", placeholder: "월화수목금 (비우면 날마다)" },
    hours: { type: ControlType.String, title: "받는 시간", defaultValue: "09:00-18:00", placeholder: "09:00-18:00 (비우면 하루 종일)" },
    offText: { type: ControlType.String, title: "안 받는 시간 글", defaultValue: "지금은 전화를 받지 않아요" },
    hoursLabel: { type: ControlType.String, title: "받는 시간 앞 글", defaultValue: "받는 시간" },
    copiedText: { type: ControlType.String, title: "복사한 뒤 글", defaultValue: "번호를 복사했어요", description: "PC에서는 누르면 번호를 복사해요." },
    selectText: { type: ControlType.String, title: "복사가 막혔을 때 글", defaultValue: "복사가 막혀 번호를 골라 두었어요:" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "버튼 색", defaultValue: "#24281C" },
    textColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#FFFFFF" },
    noteColor: { type: ControlType.Color, title: "안내 글자색", defaultValue: "#3F4536" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
