// 휴무 안내 창 (LAYOUT BENCH 무료 플러그인) v1.0
// 명절이나 휴가 때 정한 기간에만 한 번 뜨는 안내 창. Esc로 닫히고, 닫으면 원래 있던 곳으로 선택이 돌아간다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").trim())
// 제목·글·기간을 바꾸면 새 안내로 보고, 전에 닫은 손님에게도 다시 띄운다.
function popupKey(parts) {
    let h = 5381
    for (const c of parts.join("|")) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
    return "lb-closed-" + h.toString(36)
}
// 저장이 막힌 브라우저에서도 창은 뜨고 닫힌다.
function read(store, key) {
    try {
        return (store === "session" ? window.sessionStorage : window.localStorage).getItem(key)
    } catch (e) {
        return null
    }
}
function write(store, key, value) {
    try {
        (store === "session" ? window.sessionStorage : window.localStorage).setItem(key, value)
    } catch (e) {}
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ClosedPopup(props) {
    const { title, text, startDate, endDate, hideTodayText, closeText, font, color, textColor, buttonColor, buttonTextColor, dimColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const uid = useId().replace(/:/g, "")
    const start = String(startDate || "").trim()
    const end = String(endDate || "").trim()
    const heading = String(title || "").trim()
    const message = String(text || "").trim()
    const key = popupKey([heading, message, start, end])
    const [open, setOpen] = useState(false)
    const [today, setToday] = useState("")
    const back = useRef(null)
    const panel = useRef(null)
    const first = useRef(null)
    const inPeriod = (d) => (!isDate(start) || d >= start) && (!isDate(end) || d <= end)

    // 기간과 닫은 기록은 손님 기기에서만 알 수 있어, 그린 뒤에 띄울지 정한다.
    useEffect(() => {
        const d = seoulDate(new Date())
        setToday(d)
        if (onCanvas || !(heading || message) || !inPeriod(d)) return
        if (read("local", key) === d) return // 오늘 안 보기를 누른 날
        if (read("session", key) === "1") return // 이번에 들어와서 이미 닫음
        back.current = document.activeElement
        setOpen(true)
    }, [key, onCanvas])
    // 창이 뜨면 첫 단추로 선택을 옮긴다.
    useEffect(() => {
        if (open && first.current) first.current.focus()
    }, [open])

    const close = (forToday) => {
        if (onCanvas) return
        write("session", key, "1")
        if (forToday) write("local", key, today)
        setOpen(false)
        const el = back.current
        if (el && el !== document.body && typeof el.focus === "function" && document.contains(el)) el.focus()
    }
    // Esc는 창 안 어디를 눌렀어도 닫히게 문서 전체에서 듣는다.
    useEffect(() => {
        if (!open) return
        const onEsc = (e) => {
            if (e.key !== "Escape") return
            e.preventDefault()
            close(false)
        }
        document.addEventListener("keydown", onEsc)
        return () => document.removeEventListener("keydown", onEsc)
    }, [open, key, today])
    // Tab은 창 안에서만 돈다.
    const onKey = (e) => {
        if (e.key !== "Tab" || !panel.current) return
        const items = Array.from(panel.current.querySelectorAll("button")) as HTMLElement[]
        if (items.length === 0) return
        const a = items[0]
        const z = items[items.length - 1]
        if (e.shiftKey && document.activeElement === a) {
            e.preventDefault()
            z.focus()
        } else if (!e.shiftKey && document.activeElement === z) {
            e.preventDefault()
            a.focus()
        }
    }

    const notes = []
    if (onCanvas) {
        if (!heading && !message) notes.push("오른쪽 칸에 제목과 안내 글을 넣어 주세요.")
        if ((start && !isDate(start)) || (end && !isDate(end))) notes.push("날짜는 2026-12-25처럼 적어 주세요.")
        if (!end) notes.push("끝 날짜를 비우면 계속 떠요.")
        if (today && !inPeriod(today)) notes.push("오늘은 기간이 아니라서 게시한 화면에서는 안 떠요.")
        notes.push("편집 화면에서는 창을 띄우지 않고 모양만 보여요.")
    }
    if (!onCanvas && !open) return null

    const btn = { minHeight: 44, minWidth: 44, padding: "10px 16px", borderRadius: Math.min(radius, 999), font: "inherit", fontWeight: 700, cursor: "pointer", maxWidth: "100%", overflowWrap: "anywhere" as const }
    const box = (
        <div
            ref={panel}
            className="lbf-closed"
            role={onCanvas ? undefined : "dialog"}
            aria-modal={onCanvas ? undefined : true}
            aria-labelledby={heading ? `${uid}-t` : undefined}
            aria-label={heading ? undefined : "휴무 안내"}
            aria-describedby={message ? `${uid}-d` : undefined}
            onKeyDown={onCanvas ? undefined : onKey}
            onClick={(e) => e.stopPropagation()}
            style={{
                fontSize: 16,
                lineHeight: 1.55,
                ...font,
                width: onCanvas ? "100%" : "min(420px, 100%)",
                maxHeight: onCanvas ? undefined : "100%",
                overflowY: onCanvas ? undefined : "auto",
                boxSizing: "border-box",
                padding,
                background: color,
                color: textColor,
                borderRadius: radius,
                boxShadow: onCanvas ? undefined : "0 12px 40px rgba(0,0,0,0.25)",
            }}
        >
            <style>{`.lbf-closed button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}@keyframes lbf-closed-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.lbf-closed-dim{animation:lbf-closed-in .2s ease-out}@media (prefers-reduced-motion: reduce){.lbf-closed-dim{animation:none}}`}</style>
            {heading || onCanvas ? (
                <h2 id={`${uid}-t`} style={{ margin: "0 0 10px", fontSize: "1.25em", lineHeight: 1.35, overflowWrap: "anywhere" }}>
                    {heading || "제목"}
                </h2>
            ) : null}
            {message ? (
                <p id={`${uid}-d`} style={{ margin: 0, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                    {message}
                </p>
            ) : null}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18, justifyContent: "flex-end" }}>
                {String(hideTodayText || "").trim() ? (
                    <button ref={first} type="button" onClick={() => close(true)} style={{ ...btn, flex: "1 1 auto", border: `1px solid ${textColor}`, background: "transparent", color: textColor }}>
                        {String(hideTodayText).trim()}
                    </button>
                ) : null}
                <button
                    ref={String(hideTodayText || "").trim() ? undefined : first}
                    type="button"
                    onClick={() => close(false)}
                    style={{ ...btn, flex: "1 1 auto", border: `1px solid ${buttonColor}`, background: buttonColor, color: buttonTextColor }}
                >
                    {String(closeText || "").trim() || "닫기"}
                </button>
            </div>
            {notes.length > 0 && <p style={{ margin: "12px 0 0", fontSize: 13, lineHeight: 1.45 }}>{notes.join(" ")}</p>}
        </div>
    )
    if (onCanvas) return <div style={{ ...style, width: "100%" }}>{box}</div>

    return (
        <div
            className="lbf-closed-dim"
            onClick={() => close(false)}
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 2147483000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxSizing: "border-box",
                padding: "16px 16px calc(16px + env(safe-area-inset-bottom))",
                background: dimColor,
            }}
        >
            {box}
        </div>
    )
}

ClosedPopup.defaultProps = {
    title: "휴무 안내",
    text: "쉬는 기간과 다시 여는 날을 여기에 적어 주세요.\n예: 12월 24일부터 12월 26일까지 쉬고, 27일에 다시 열어요.",
    startDate: "",
    endDate: "",
    hideTodayText: "오늘 안 보기",
    closeText: "닫기",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    dimColor: "rgba(20, 22, 16, 0.55)",
    radius: 16,
    padding: 22,
}

addPropertyControls(ClosedPopup, {
    title: { type: ControlType.String, title: "제목", defaultValue: "휴무 안내" },
    text: { type: ControlType.String, title: "안내 글", defaultValue: "쉬는 기간과 다시 여는 날을 여기에 적어 주세요.\n예: 12월 24일부터 12월 26일까지 쉬고, 27일에 다시 열어요.", displayTextArea: true },
    startDate: { type: ControlType.String, title: "띄우기 시작", placeholder: "2026-12-20 (비우면 바로)" },
    endDate: { type: ControlType.String, title: "띄우기 끝", placeholder: "2026-12-26 (비우면 계속)", description: "한국 날짜로 이날 밤 12시까지 떠요." },
    hideTodayText: { type: ControlType.String, title: "오늘 안 보기 글", defaultValue: "오늘 안 보기", description: "누르면 그 손님 기기에서 오늘은 다시 안 떠요. 비우면 단추가 빠져요." },
    closeText: { type: ControlType.String, title: "닫기 글", defaultValue: "닫기", description: "누르면 이번에 들어와 있는 동안은 다시 안 떠요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "창 바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "닫기 단추 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "닫기 단추 글자색", defaultValue: "#FFFFFF" },
    dimColor: { type: ControlType.Color, title: "뒤 화면 어둡게", defaultValue: "rgba(20, 22, 16, 0.55)" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 16, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 22, min: 0, max: 40 },
})
