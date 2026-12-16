// 쿠폰 번호 복사 (LAYOUT BENCH 무료 플러그인) v1.0
// 쿠폰을 누르면 번호가 복사된다. 끝나는 날(한국 날짜)이 지나면 누를 수 없고 까닭이 보인다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").trim())
const dateWord = (s) => {
    const [y, m, d] = s.split("-").map(Number)
    return `${y}년 ${m}월 ${d}일`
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
function Ticket() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V14a2 2 0 0 0 0-4Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M14 7v10" stroke="currentColor" strokeWidth="2" strokeDasharray="2 2" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function CouponCopy(props) {
    const { code, benefit, condition, endDate, tapText, copiedText, selectText, untilText, expiredText, font, color, textColor, couponColor, couponTextColor, expiredColor, expiredTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const number = String(code || "").trim()
    const end = String(endDate || "").trim()
    const [today, setToday] = useState("")
    const [msg, setMsg] = useState("")
    const codeRef = useRef(null)
    const timer = useRef(null)

    // 오늘 날짜는 손님 기기에서 그린 뒤에 채우고, 밤 12시가 지나면 다시 본다.
    useEffect(() => {
        setToday(seoulDate(new Date()))
        if (onCanvas) return
        const t = setInterval(() => setToday(seoulDate(new Date())), 60000)
        return () => clearInterval(t)
    }, [onCanvas])
    useEffect(() => () => clearTimeout(timer.current), [])
    useEffect(() => {
        if (msg !== "select" || !codeRef.current) return
        const r = document.createRange()
        r.selectNodeContents(codeRef.current)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(r)
    }, [msg])

    const expired = isDate(end) && today !== "" && today > end
    const copy = async () => {
        if (onCanvas || expired || !number) return
        const ok = await copyText(number)
        setMsg(ok ? "copied" : "select")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setMsg(""), ok ? 3000 : 15000)
    }

    if (!number)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                {onCanvas ? "오른쪽 칸에 쿠폰 번호를 넣어 주세요." : "쿠폰 번호는 가게에 물어봐 주세요."}
            </div>
        )
    const reasonId = "lbf-coupon-why-" + number.replace(/[^A-Za-z0-9]/g, "").slice(0, 20)
    return (
        <div className="lbf-coupon" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-coupon button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            {benefit ? <p style={{ margin: "0 0 8px", fontWeight: 800, fontSize: "1.2em", overflowWrap: "anywhere" }}>{benefit}</p> : null}
            <button
                type="button"
                onClick={copy}
                disabled={expired}
                aria-describedby={expired ? reasonId : undefined}
                style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "6px 12px", width: "100%", minHeight: 56, padding: "10px 14px", boxSizing: "border-box", border: `2px dashed ${expired ? expiredTextColor : couponTextColor}`, borderRadius: Math.max(0, radius - 4), background: expired ? expiredColor : couponColor, color: expired ? expiredTextColor : couponTextColor, font: "inherit", textAlign: "left", cursor: expired ? "not-allowed" : "pointer" }}
            >
                <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <Ticket />
                    <span style={{ fontWeight: 800, letterSpacing: "0.06em", overflowWrap: "anywhere", textDecoration: expired ? "line-through" : "none" }}>
                        {number}
                    </span>
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.9em" }}>{expired ? "" : msg === "copied" ? copiedText : tapText}</span>
            </button>
            {condition ? <p style={{ margin: "8px 0 0", fontSize: "0.92em", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{condition}</p> : null}
            {isDate(end) && !expired ? <p style={{ margin: "4px 0 0", fontSize: "0.92em" }}>{String(untilText || "").replace("{날짜}", dateWord(end))}</p> : null}
            {expired ? (
                <p id={reasonId} style={{ margin: "8px 0 0", fontWeight: 700, overflowWrap: "anywhere" }}>
                    {String(expiredText || "").replace("{날짜}", dateWord(end))}
                </p>
            ) : null}
            <p role="status" aria-live="polite" style={{ margin: msg ? "8px 0 0" : 0, fontSize: "0.88em", overflowWrap: "anywhere" }}>
                {msg === "copied" ? copiedText : msg === "select" ? selectText + " " : ""}
                {msg === "select" && (
                    <span ref={codeRef} style={{ fontWeight: 700, userSelect: "all" }}>
                        {number}
                    </span>
                )}
            </p>
            {onCanvas && end && !isDate(end) && <p style={{ margin: "8px 0 0", fontSize: 13 }}>끝나는 날을 2026-12-31처럼 적어 주세요.</p>}
            {onCanvas && expired && <p style={{ margin: "8px 0 0", fontSize: 13 }}>끝나는 날이 지나서 손님은 누를 수 없어요.</p>}
        </div>
    )
}

CouponCopy.defaultProps = {
    code: "COUPON-0000",
    benefit: "쿠폰 혜택을 적어 주세요",
    condition: "",
    endDate: "",
    tapText: "눌러서 복사",
    copiedText: "복사했어요",
    selectText: "복사가 막혀 번호를 골라 두었어요:",
    untilText: "{날짜}까지 쓸 수 있어요",
    expiredText: "{날짜}에 끝난 쿠폰이라 쓸 수 없어요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    couponColor: "#FFF4B8",
    couponTextColor: "#24281C",
    expiredColor: "#F2F3EE",
    expiredTextColor: "#545A4A",
    radius: 14,
    padding: 14,
}

addPropertyControls(CouponCopy, {
    code: { type: ControlType.String, title: "쿠폰 번호", defaultValue: "COUPON-0000" },
    benefit: { type: ControlType.String, title: "혜택", defaultValue: "쿠폰 혜택을 적어 주세요", placeholder: "음료 1,000원 할인" },
    condition: { type: ControlType.String, title: "조건", defaultValue: "", displayTextArea: true, placeholder: "1인 1회, 매장에서만 (없으면 비움)" },
    endDate: { type: ControlType.String, title: "끝나는 날", defaultValue: "", placeholder: "2026-12-31 (비우면 기한 없음)", description: "한국 날짜로 이날 밤 12시까지 쓸 수 있어요." },
    tapText: { type: ControlType.String, title: "누르기 안내 글", defaultValue: "눌러서 복사" },
    copiedText: { type: ControlType.String, title: "복사한 뒤 글", defaultValue: "복사했어요" },
    selectText: { type: ControlType.String, title: "복사가 막혔을 때 글", defaultValue: "복사가 막혀 번호를 골라 두었어요:" },
    untilText: { type: ControlType.String, title: "기한 글", defaultValue: "{날짜}까지 쓸 수 있어요" },
    expiredText: { type: ControlType.String, title: "기한이 지났을 때 글", defaultValue: "{날짜}에 끝난 쿠폰이라 쓸 수 없어요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    couponColor: { type: ControlType.Color, title: "쿠폰 색", defaultValue: "#FFF4B8" },
    couponTextColor: { type: ControlType.Color, title: "쿠폰 글자색", defaultValue: "#24281C" },
    expiredColor: { type: ControlType.Color, title: "지난 쿠폰 색", defaultValue: "#F2F3EE" },
    expiredTextColor: { type: ControlType.Color, title: "지난 쿠폰 글자색", defaultValue: "#545A4A" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
