// 도장 모으기 (LAYOUT BENCH 무료 플러그인) v1.0
// 손님이 방문할 때 가게가 알려 준 확인 글자를 넣으면 도장이 하나 찍힌다. 도장은 그 손님의 기기(브라우저)에만 저장되고, 하루(한국 날짜)에 하나만 찍힌다(설정에서 끌 수 있음).
import { useEffect, useId, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const norm = (s) => String(s || "").normalize("NFC").replace(/\s+/g, "").toLowerCase()
function Check({ size }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function StampCard(props) {
    const { title, total, oncePerDay, reward, code, inputLabel, stampText, okText, wrongText, againText, countText, doneText, resetText, deviceText, blockedText, noCodeText, font, color, textColor, stampColor, stampTextColor, emptyColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const goal = Math.min(30, Math.max(1, Math.round(Number(total) || 10)))
    const key = `lb-stamp-${goal}` // 개수를 바꾸면 새 카드
    const [count, setCount] = useState(0)
    const [last, setLast] = useState("")
    const [blocked, setBlocked] = useState(false)
    const [typed, setTyped] = useState("")
    const [msg, setMsg] = useState("")
    const inputId = "lbf-stamp-" + useId().replace(/[^A-Za-z0-9_-]/g, "")

    // 저장된 도장은 그린 뒤에 읽는다. 저장이 막혀도 이 화면에서는 찍힌다.
    useEffect(() => {
        setCount(0)
        setLast("")
        setMsg("")
        if (onCanvas) return
        try {
            const saved = JSON.parse(window.localStorage.getItem(key) || "null")
            if (saved && typeof saved.count === "number") {
                setCount(Math.min(goal, Math.max(0, Math.floor(saved.count))))
                setLast(String(saved.last || ""))
            }
            setBlocked(false)
        } catch (e) {
            setBlocked(true)
        }
    }, [key, onCanvas])

    const save = (c, l) => {
        setCount(c)
        setLast(l)
        try {
            window.localStorage.setItem(key, JSON.stringify({ count: c, last: l }))
        } catch (e) {
            setBlocked(true)
        }
    }
    const answer = norm(code)
    const full = count >= goal
    const submit = (e) => {
        e.preventDefault()
        if (onCanvas || full || !answer) return
        const today = seoulDate(new Date())
        if (norm(typed) !== answer) return setMsg("wrong")
        if (oncePerDay !== false && last === today) return setMsg("again") // 끄면 하루에 여러 번 찍을 수 있다
        save(count + 1, today)
        setTyped("")
        setMsg("ok")
    }
    const restart = () => {
        if (onCanvas) return
        save(0, last) // 같은 날 새 카드에 바로 다시 찍지 않도록 마지막 날짜는 남긴다
        setMsg("")
    }
    const fill = (s) =>
        String(s || "")
            .replace("{개수}", String(count))
            .replace("{전체}", String(goal))
            .replace("{혜택}", String(reward || ""))
    const btn = { minHeight: 48, minWidth: 44, padding: "10px 16px", boxSizing: "border-box" as const, border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" as const }
    const message = msg === "ok" ? okText : msg === "wrong" ? wrongText : msg === "again" ? againText : ""

    return (
        <div className="lbf-stamp" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-stamp button:focus-visible,.lbf-stamp input:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {title ? <p style={{ margin: 0, fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{title}</p> : null}
            {reward ? <p style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}>{reward}</p> : null}
            <ul aria-label={fill(countText)} style={{ listStyle: "none", display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0 0", padding: 0 }}>
                {Array.from({ length: goal }, (_, i) => (
                    <li key={i} aria-hidden="true" data-stamped={i < count ? "1" : "0"} style={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: "50%", boxSizing: "border-box", background: i < count ? stampColor : emptyColor, color: stampTextColor, border: i < count ? "none" : `2px dashed ${textColor}`, fontSize: 13, fontWeight: 700 }}>
                        {i < count ? <Check size={22} /> : <span style={{ color: textColor }}>{i + 1}</span>}
                    </li>
                ))}
            </ul>
            <p style={{ margin: "8px 0 0", fontWeight: 700 }}>{fill(countText)}</p>

            {full ? (
                <div style={{ marginTop: 10 }}>
                    <p role="status" style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>
                        {fill(doneText)}
                    </p>
                    <button type="button" onClick={restart} style={{ ...btn, marginTop: 10 }}>
                        {resetText}
                    </button>
                </div>
            ) : answer ? (
                <form onSubmit={submit} style={{ marginTop: 12 }}>
                    <label htmlFor={inputId} style={{ display: "block", marginBottom: 4, overflowWrap: "anywhere" }}>
                        {inputLabel}
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <input id={inputId} type="text" autoComplete="off" autoCapitalize="off" value={typed} onChange={(e) => setTyped(e.target.value)} style={{ flex: "1 1 160px", minWidth: 0, minHeight: 48, padding: "8px 12px", boxSizing: "border-box", border: `2px solid ${textColor}`, borderRadius: Math.max(0, Math.min(radius, 999) - 4), background: "#FFFFFF", color: "#24281C", fontSize: 16, fontFamily: "inherit" }} />
                        <button type="submit" style={{ ...btn, flex: "0 0 auto" }}>
                            {stampText}
                        </button>
                    </div>
                </form>
            ) : (
                <p style={{ margin: "12px 0 0", overflowWrap: "anywhere" }}>{noCodeText}</p>
            )}
            <p role="status" aria-live="polite" style={{ margin: message ? "8px 0 0" : 0, fontWeight: 700, overflowWrap: "anywhere" }}>
                {message}
            </p>
            <p style={{ margin: "10px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{/* 이 안내는 칸을 비워도 늘 보인다 */}
                {(blocked ? blockedText : deviceText) || (blocked ? "이 기기에만 저장돼요. 지금은 저장이 막혀 있어요." : "이 기기에만 저장돼요.")}
            </p>
            {onCanvas && !answer && <p style={{ margin: "8px 0 0", fontSize: 13 }}>오른쪽 칸에 가게에서 손님에게 알려 줄 확인 글자를 넣어 주세요.</p>}
            {onCanvas && answer === norm("예시123") && <p style={{ margin: "8px 0 0", fontSize: 13 }}>예시 확인 글자예요. 가게만 아는 글자로 바꿔 주세요.</p>}
        </div>
    )
}

StampCard.defaultProps = {
    title: "도장 모으기",
    total: 10,
    oncePerDay: true,
    reward: "도장을 다 모으면 받을 혜택을 적어 주세요",
    code: "예시123",
    inputLabel: "가게에서 알려 준 글자",
    stampText: "도장 찍기",
    okText: "도장을 찍었어요!",
    wrongText: "글자가 맞지 않아요. 가게에 다시 물어봐 주세요.",
    againText: "오늘은 이미 도장을 찍었어요. 다음에 또 와 주세요.",
    countText: "도장 {개수} / {전체}개",
    doneText: "도장을 다 모았어요! 이 화면을 가게에 보여 주세요.",
    resetText: "새 카드로 시작",
    deviceText: "이 기기에만 저장돼요. 다른 폰에서 열거나 방문 기록을 지우면 도장이 사라져요.",
    blockedText: "이 기기에만 저장돼요. 지금은 저장이 막혀 있어 이 화면을 닫으면 도장이 사라져요.",
    noCodeText: "도장 확인 글자는 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    stampColor: "#2A7F35",
    stampTextColor: "#FFFFFF",
    emptyColor: "#FFFFFF",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    radius: 14,
    padding: 14,
}

addPropertyControls(StampCard, {
    title: { type: ControlType.String, title: "제목", defaultValue: "도장 모으기" },
    total: { type: ControlType.Number, title: "도장 개수", defaultValue: 10, min: 1, max: 30, step: 1, displayStepper: true, description: "개수를 바꾸면 손님 카드가 새로 시작돼요." },
    oncePerDay: { type: ControlType.Boolean, title: "하루 하나만", defaultValue: true, enabledTitle: "켬", disabledTitle: "끔", description: "켜 두면 같은 손님이 하루(한국 날짜)에 도장을 하나만 찍어요." },
    reward: { type: ControlType.String, title: "혜택", defaultValue: "도장을 다 모으면 받을 혜택을 적어 주세요", displayTextArea: true },
    code: { type: ControlType.String, title: "확인 글자", defaultValue: "예시123", description: "가게에서 손님에게 말로 알려 줄 글자예요. 이 칸은 누구나 볼 수 있으니 자주 바꿔 주세요. 띄어쓰기·대소문자는 가리지 않아요." },
    inputLabel: { type: ControlType.String, title: "입력 칸 이름", defaultValue: "가게에서 알려 준 글자" },
    stampText: { type: ControlType.String, title: "찍기 버튼 글", defaultValue: "도장 찍기" },
    okText: { type: ControlType.String, title: "찍은 뒤 글", defaultValue: "도장을 찍었어요!" },
    wrongText: { type: ControlType.String, title: "틀렸을 때 글", defaultValue: "글자가 맞지 않아요. 가게에 다시 물어봐 주세요." },
    againText: { type: ControlType.String, title: "오늘 이미 찍었을 때 글", defaultValue: "오늘은 이미 도장을 찍었어요. 다음에 또 와 주세요." },
    countText: { type: ControlType.String, title: "개수 글", defaultValue: "도장 {개수} / {전체}개" },
    doneText: { type: ControlType.String, title: "다 모았을 때 글", defaultValue: "도장을 다 모았어요! 이 화면을 가게에 보여 주세요.", displayTextArea: true, description: "{혜택} 자리에 혜택 글이 들어가요." },
    resetText: { type: ControlType.String, title: "새 카드 버튼 글", defaultValue: "새 카드로 시작" },
    deviceText: { type: ControlType.String, title: "저장 안내", defaultValue: "이 기기에만 저장돼요. 다른 폰에서 열거나 방문 기록을 지우면 도장이 사라져요.", displayTextArea: true },
    blockedText: { type: ControlType.String, title: "저장이 막혔을 때 안내", defaultValue: "이 기기에만 저장돼요. 지금은 저장이 막혀 있어 이 화면을 닫으면 도장이 사라져요.", displayTextArea: true },
    noCodeText: { type: ControlType.String, title: "확인 글자가 없을 때 글", defaultValue: "도장 확인 글자는 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    stampColor: { type: ControlType.Color, title: "도장 색", defaultValue: "#2A7F35" },
    stampTextColor: { type: ControlType.Color, title: "도장 표시 색", defaultValue: "#FFFFFF" },
    emptyColor: { type: ControlType.Color, title: "빈 칸 색", defaultValue: "#FFFFFF" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
