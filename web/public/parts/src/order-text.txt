// 주문 글 만들기 (LAYOUT BENCH 무료 플러그인) v1.0
// 손님이 메뉴와 개수를 고르면 주문 글을 만들어 복사해 준다. 카카오톡이나 문자에 붙여 넣기 좋고, 주문이 가게로 보내지지는 않는다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const MAX = 99
const NOTICE = "아직 주문이 들어간 것이 아니에요. 복사한 글을 가게에 보내 주세요."
const clean = (s) => String(s == null ? "" : s).trim()
const money = (n) => Math.round(n).toLocaleString("ko-KR")
// 값 칸이 비었거나 0 이하이면 값 없이 이름만 적는다.
const priceOf = (v) => {
    const n = Number(v)
    return isFinite(n) && n > 0 ? n : 0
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
function Sign({ plus }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d={plus ? "M5 12h14M12 5v14" : "M5 12h14"} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function OrderText(props) {
    const { items, header, countUnit, totalText, moneyUnit, buttonText, doneText, selectText, emptyText, noticeText, font, color, textColor, lineColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const menu = (items || []).map((it) => ({ name: clean(it && it.name), price: priceOf(it && it.price) })).filter((it) => it.name)
    const [counts, setCounts] = useState({})
    const [msg, setMsg] = useState("")
    const textRef = useRef(null)
    const timer = useRef(null)

    useEffect(() => () => clearTimeout(timer.current), [])
    // 복사가 막히면 주문 글을 골라 둔다.
    useEffect(() => {
        if (msg !== "select" || !textRef.current) return
        const r = document.createRange()
        r.selectNodeContents(textRef.current)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(r)
    }, [msg])

    const unit = clean(countUnit)
    const won = clean(moneyUnit)
    const picked = menu.map((it, i) => ({ ...it, n: counts[i] || 0 })).filter((it) => it.n > 0)
    const priced = picked.some((it) => it.price > 0)
    const total = picked.reduce((s, it) => s + it.price * it.n, 0)
    const lines = []
    if (clean(header)) lines.push(clean(header))
    for (const it of picked) lines.push(`${it.name} ${it.n}${unit}` + (it.price ? ` (${money(it.price * it.n)}${won})` : ""))
    if (picked.length && priced) lines.push(`${clean(totalText)} ${money(total)}${won}`.trim())
    const orderText = picked.length ? lines.join("\n") : ""

    const change = (i, d) => {
        setMsg("")
        setCounts((c) => ({ ...c, [i]: Math.max(0, Math.min(MAX, (c[i] || 0) + d)) }))
    }
    const copy = async () => {
        if (onCanvas) return
        clearTimeout(timer.current)
        if (!orderText) {
            setMsg("empty")
            return
        }
        const ok = await copyText(orderText)
        setMsg(ok ? "copied" : "select")
        timer.current = setTimeout(() => setMsg(""), ok ? 3000 : 15000)
    }

    if (!menu.length) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 메뉴 이름과 값을 넣어 주세요.
            </div>
        )
    }
    const btn = { flex: "none", width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 22), background: color, color: textColor, cursor: "pointer" } as const
    const status = msg === "copied" ? doneText : msg === "select" ? selectText : msg === "empty" ? emptyText : ""

    return (
        <div className="lbf-order" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-order button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}.lbf-order button:disabled{opacity:.45;cursor:default}`}</style>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {menu.map((it, i) => {
                    const n = counts[i] || 0
                    return (
                        <li key={i} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: `1px solid ${lineColor}` }}>
                            <div style={{ flex: "1 1 140px", minWidth: 0, overflowWrap: "anywhere" }}>
                                <div style={{ fontWeight: 600 }}>{it.name}</div>
                                {it.price > 0 && <div style={{ fontSize: "0.9em" }}>{money(it.price) + won}</div>}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flex: "none" }}>
                                <button type="button" aria-label={`${it.name} 하나 빼기`} disabled={n === 0} onClick={() => change(i, -1)} style={btn}>
                                    <Sign plus={false} />
                                </button>
                                <span aria-label={`${it.name} ${n}${unit}`} style={{ minWidth: 28, textAlign: "center", fontWeight: 700 }}>
                                    {n}
                                </span>
                                <button type="button" aria-label={`${it.name} 하나 더하기`} disabled={n >= MAX} onClick={() => change(i, 1)} style={btn}>
                                    <Sign plus />
                                </button>
                            </div>
                        </li>
                    )
                })}
            </ul>
            {picked.length > 0 && (
                <pre ref={textRef} aria-label="만들어진 주문 글" style={{ margin: "12px 0 0", padding: 12, whiteSpace: "pre-wrap", overflowWrap: "anywhere", font: "inherit", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), userSelect: "text" }}>
                    {orderText}
                </pre>
            )}
            <button
                type="button"
                onClick={copy}
                style={{ marginTop: 12, width: "100%", minHeight: 44, padding: "8px 16px", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" }}
            >
                {msg === "copied" ? doneText : buttonText}
            </button>
            <p role="status" aria-live="polite" style={{ margin: status ? "8px 0 0" : 0, fontSize: "0.9em", overflowWrap: "anywhere" }}>
                {status}
            </p>
            <p style={{ margin: "8px 0 0", fontSize: "0.9em", fontWeight: 600, overflowWrap: "anywhere" }}>{clean(noticeText) || NOTICE}</p>
        </div>
    )
}

OrderText.defaultProps = {
    items: [
        { name: "아메리카노", price: 4500 },
        { name: "카페라테", price: 5000 },
        { name: "오늘의 케이크", price: 6500 },
    ],
    header: "주문하고 싶어요.",
    countUnit: "개",
    totalText: "합계",
    moneyUnit: "원",
    buttonText: "주문 글 복사",
    doneText: "복사했어요. 카카오톡이나 문자에 붙여 넣어 주세요.",
    selectText: "복사가 막혀 주문 글을 골라 두었어요. 직접 복사해 주세요.",
    emptyText: "먼저 메뉴를 골라 주세요.",
    noticeText: NOTICE,
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(OrderText, {
    items: {
        type: ControlType.Array,
        title: "메뉴",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", defaultValue: "메뉴 이름" },
                price: { type: ControlType.Number, title: "값(원)", defaultValue: 0, min: 0, step: 100, displayStepper: false, description: "0이면 값 없이 이름만 적어요." },
            },
        },
    },
    header: { type: ControlType.String, title: "글 머리말", defaultValue: "주문하고 싶어요.", placeholder: "없으면 비움" },
    countUnit: { type: ControlType.String, title: "개수 단위", defaultValue: "개" },
    totalText: { type: ControlType.String, title: "합계 글", defaultValue: "합계" },
    moneyUnit: { type: ControlType.String, title: "돈 단위", defaultValue: "원" },
    buttonText: { type: ControlType.String, title: "버튼 글", defaultValue: "주문 글 복사" },
    doneText: { type: ControlType.String, title: "복사한 뒤 글", defaultValue: "복사했어요. 카카오톡이나 문자에 붙여 넣어 주세요." },
    selectText: { type: ControlType.String, title: "복사가 막혔을 때 글", defaultValue: "복사가 막혀 주문 글을 골라 두었어요. 직접 복사해 주세요." },
    emptyText: { type: ControlType.String, title: "아무것도 안 골랐을 때 글", defaultValue: "먼저 메뉴를 골라 주세요." },
    noticeText: { type: ControlType.String, title: "주문 전 안내 글", defaultValue: NOTICE, displayTextArea: true, description: "손님이 주문이 끝난 줄 알지 않게 늘 보여요. 비우면 기본 글이 나와요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
