// 주소 복사 (LAYOUT BENCH 무료 플러그인) v1.0
// 가게 주소와 복사 버튼. 복사가 막힌 브라우저에서는 주소 글자를 골라 두어 손님이 직접 복사하게 한다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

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
function Pin() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 2 }}>
            <path d="M12 2.5a7 7 0 0 0-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function AddressCopy(props) {
    const { address, detail, buttonText, doneText, selectText, font, color, textColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [msg, setMsg] = useState("")
    const textRef = useRef(null)
    const timer = useRef(null)
    const full = [address, detail].map((s) => String(s || "").trim()).filter(Boolean).join(" ")

    useEffect(() => () => clearTimeout(timer.current), [])
    // 복사가 막히면 주소 글자를 골라 둔다.
    useEffect(() => {
        if (msg !== "select" || !textRef.current) return
        const r = document.createRange()
        r.selectNodeContents(textRef.current)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(r)
    }, [msg])

    const copy = async () => {
        if (onCanvas || !full) return
        const ok = await copyText(full)
        setMsg(ok ? "copied" : "select")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setMsg(""), ok ? 3000 : 15000)
    }

    if (!full)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 가게 주소를 넣어 주세요.
            </div>
        )
    return (
        <div className="lbf-addr" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-addr button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                <div style={{ display: "flex", gap: 8, flex: "1 1 200px", minWidth: 0 }}>
                    <Pin />
                    <p ref={textRef} style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere", userSelect: "text" }}>
                        {String(address || "").trim()}
                        {String(detail || "").trim() ? " " + String(detail).trim() : ""}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={copy}
                    style={{ flex: "0 0 auto", minHeight: 44, minWidth: 44, padding: "8px 16px", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", maxWidth: "100%", overflowWrap: "anywhere" }}
                >
                    {msg === "copied" ? doneText : buttonText}
                </button>
            </div>
            <p role="status" aria-live="polite" style={{ margin: msg ? "8px 0 0" : 0, fontSize: "0.88em", overflowWrap: "anywhere" }}>
                {msg === "copied" ? doneText : msg === "select" ? selectText : ""}
            </p>
        </div>
    )
}

AddressCopy.defaultProps = {
    address: "예시시 예시구 예시로 12",
    detail: "3층 301호",
    buttonText: "주소 복사",
    doneText: "복사했어요",
    selectText: "복사가 막혀 주소를 골라 두었어요. 직접 복사해 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(AddressCopy, {
    address: { type: ControlType.String, title: "주소", defaultValue: "예시시 예시구 예시로 12", displayTextArea: true },
    detail: { type: ControlType.String, title: "층과 호수", defaultValue: "3층 301호", placeholder: "없으면 비움" },
    buttonText: { type: ControlType.String, title: "버튼 글", defaultValue: "주소 복사" },
    doneText: { type: ControlType.String, title: "복사한 뒤 글", defaultValue: "복사했어요" },
    selectText: { type: ControlType.String, title: "복사가 막혔을 때 글", defaultValue: "복사가 막혀 주소를 골라 두었어요. 직접 복사해 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
