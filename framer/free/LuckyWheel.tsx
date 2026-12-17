// 뽑기 원판 (LAYOUT BENCH 무료 플러그인) v1.0
// 가게가 적은 혜택과 확률대로 원판을 돌려 하나를 뽑는다. 화면에 적힌 확률과 실제 뽑는 확률이 같고, 한 기기에서 하루(한국 날짜) 한 번만 돌릴 수 있다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
function hash(s) {
    let h = 5381
    for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
    return h.toString(36)
}
// 비율(가게가 적은 수)을 백분율 글자로. 소수 첫째 자리까지, 끝의 .0은 뺀다.
const percentText = (w, sum) => String(Math.round((w / sum) * 1000) / 10).replace(/\.0$/, "") + "%"
// 적힌 비율 그대로 하나를 고른다: 0부터 합계 사이의 수를 뽑아 누적 구간에 떨어진 혜택.
function draw(items, sum) {
    const r = Math.random() * sum
    let acc = 0
    for (let i = 0; i < items.length; i++) {
        acc += items[i].weight
        if (r < acc) return i
    }
    return items.length - 1
}
const point = (deg, r) => {
    const a = (deg * Math.PI) / 180
    return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`
}
const short = (s) => (Array.from(s).length > 7 ? Array.from(s).slice(0, 6).join("") + "…" : s)

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function LuckyWheel(props) {
    const { title, prizes, spinText, spinningText, doneText, resultText, showText, oddsTitle, onceText, font, color, textColor, sliceColor1, sliceColor2, sliceColor3, sliceTextColor, pointerColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const items = (prizes || [])
        .map((p) => ({ label: String((p && p.label) || "").trim(), weight: Math.max(0, Number(p && p.weight) || 0) }))
        .filter((p) => p.label && p.weight > 0)
    const sum = items.reduce((a, p) => a + p.weight, 0)
    const key = "lb-wheel-" + hash(JSON.stringify(items))
    const [rotation, setRotation] = useState(0)
    const [animate, setAnimate] = useState(false)
    const [spinning, setSpinning] = useState(false)
    const [result, setResult] = useState(null) // { label, today: true면 오늘 이미 돌린 기록 }
    const timer = useRef(null)

    // 그린 뒤에 이 기기에서 오늘 이미 돌렸는지 본다. 저장이 막혀도 돌릴 수는 있다.
    useEffect(() => {
        setResult(null)
        setRotation(0)
        if (onCanvas) return
        try {
            const saved = JSON.parse(window.localStorage.getItem(key) || "null")
            if (saved && saved.date === seoulDate(new Date()) && items[saved.index] && items[saved.index].label === saved.label) {
                setResult({ label: saved.label, earlier: true })
                setRotation(360 - midOf(saved.index))
            }
        } catch (e) {}
    }, [key, onCanvas])
    useEffect(() => () => clearTimeout(timer.current), [])

    function midOf(i) {
        let before = 0
        for (let k = 0; k < i; k++) before += items[k].weight
        return ((before + items[i].weight / 2) / sum) * 360
    }
    const spin = () => {
        if (onCanvas || spinning || result || !sum) return
        const i = draw(items, sum)
        try {
            window.localStorage.setItem(key, JSON.stringify({ date: seoulDate(new Date()), index: i, label: items[i].label }))
        } catch (e) {}
        const target = 360 - midOf(i)
        const base = rotation - (((rotation % 360) + 360) % 360)
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        if (reduce) {
            setAnimate(false)
            setRotation(base + target)
            setResult({ label: items[i].label, earlier: false })
            return
        }
        setAnimate(true)
        setSpinning(true)
        setRotation(base + 360 * 5 + target)
        timer.current = setTimeout(() => {
            setSpinning(false)
            setResult({ label: items[i].label, earlier: false })
        }, 3700)
    }

    const colors = [sliceColor1, sliceColor2, sliceColor3]
    let acc = 0
    const slices = items.map((p, i) => {
        const a0 = (acc / sum) * 360
        acc += p.weight
        const a1 = (acc / sum) * 360
        // 이웃한 칸이 같은 색이 되지 않게: 차례로 1·2·3, 마지막 칸이 첫 칸과 겹치면 2번 색.
        const ci = i > 0 && i === items.length - 1 && i % 3 === 0 ? 1 : i % 3
        const fill = colors[ci] || "#FFF4B8"
        const big = a1 - a0 > 180 ? 1 : 0
        const d = items.length === 1 ? "M0 -96 A96 96 0 1 1 -0.01 -96 Z" : `M0 0 L${point(a0, 96)} A96 96 0 ${big} 1 ${point(a1, 96)} Z`
        const mid = (a0 + a1) / 2
        return { d, fill, mid, span: a1 - a0, label: p.label }
    })

    const btnLabel = spinning ? spinningText : result ? doneText : spinText
    return (
        <div className="lbf-wheel" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-wheel button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}@media (prefers-reduced-motion: reduce){.lbf-wheel g{transition:none!important}}`}</style>
            {title ? <p style={{ margin: "0 0 10px", fontWeight: 700, fontSize: "1.1em", textAlign: "center", overflowWrap: "anywhere" }}>{title}</p> : null}
            {sum > 0 ? (
                <>
                    <div style={{ position: "relative", width: "100%", maxWidth: 280, margin: "0 auto" }}>
                        <svg viewBox="-100 -100 200 200" width="100%" aria-hidden="true" style={{ display: "block" }}>
                            <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "0 0", transition: animate ? "transform 3.6s cubic-bezier(0.17, 0.67, 0.21, 1)" : "none" }}>
                                {slices.map((s, i) => (
                                    <g key={i}>
                                        <path d={s.d} fill={s.fill} stroke={textColor} strokeWidth="1" />
                                        {s.span >= 25 ? (
                                            <text x={point(s.mid, 60).split(" ")[0]} y={point(s.mid, 60).split(" ")[1]} fill={sliceTextColor} fontSize="11" fontWeight="700" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${s.mid} ${point(s.mid, 60)})`}>
                                                {short(s.label)}
                                            </text>
                                        ) : null}
                                    </g>
                                ))}
                            </g>
                            <circle r="10" fill={textColor} />
                            <path d="M0 -84 L-10 -102 L10 -102 Z" fill={pointerColor} stroke={color} strokeWidth="2" />
                        </svg>
                    </div>
                    <button type="button" onClick={spin} disabled={spinning || !!result} style={{ display: "block", width: "100%", maxWidth: 280, minHeight: 48, margin: "12px auto 0", padding: "10px 16px", boxSizing: "border-box", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: spinning || result ? "default" : "pointer", opacity: result ? 0.75 : 1, overflowWrap: "anywhere" }}>
                        {btnLabel}
                    </button>
                    <div role="status" aria-live="polite" style={{ marginTop: result ? 10 : 0, textAlign: "center", overflowWrap: "anywhere" }}>
                        {result ? (
                            <>
                                <p style={{ margin: 0, fontWeight: 800, fontSize: "1.15em" }}>{String(resultText || "").replace("{혜택}", result.label)}</p>
                                {showText ? <p style={{ margin: "4px 0 0" }}>{showText}</p> : null}
                            </>
                        ) : null}
                    </div>
                    <div style={{ marginTop: 12 }}>
                        {oddsTitle ? <p style={{ margin: "0 0 4px", fontWeight: 700 }}>{oddsTitle}</p> : null}
                        <ul data-odds style={{ listStyle: "none", margin: 0, padding: 0 }}>
                            {items.map((p, i) => (
                                <li key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", minWidth: 0 }}>
                                    <span aria-hidden="true" style={{ flex: "none", width: 12, height: 12, borderRadius: 3, background: slices[i].fill, border: `1px solid ${textColor}` }} />
                                    <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{p.label}</span>
                                    <span data-percent style={{ flex: "none", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                        {percentText(p.weight, sum)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {onceText ? <p style={{ margin: "6px 0 0", fontSize: "0.88em" }}>{onceText}</p> : null}
                    </div>
                </>
            ) : (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 혜택과 비율을 넣어 주세요. 비율이 0인 혜택은 빠져요." : "지금은 뽑기를 하지 않아요."}</p>
            )}
            {onCanvas && sum > 0 && Math.abs(sum - 100) > 1e-9 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>비율 합이 {sum}이라 각 비율을 합으로 나눈 값이 확률로 보여요.</p>}
        </div>
    )
}

LuckyWheel.defaultProps = {
    title: "오늘의 뽑기",
    prizes: [
        { label: "다음 기회에", weight: 50 },
        { label: "작은 선물", weight: 30 },
        { label: "음료 할인", weight: 20 },
    ],
    spinText: "돌리기",
    spinningText: "돌아가는 중…",
    doneText: "오늘은 이미 돌렸어요",
    resultText: "결과: {혜택}",
    showText: "이 화면을 가게에 보여 주세요.",
    oddsTitle: "뽑힐 확률",
    onceText: "하루에 한 번, 이 기기에서 돌릴 수 있어요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    sliceColor1: "#FFE45C",
    sliceColor2: "#FFF4B8",
    sliceColor3: "#FFFFFF",
    sliceTextColor: "#24281C",
    pointerColor: "#24281C",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    radius: 14,
    padding: 14,
}

addPropertyControls(LuckyWheel, {
    title: { type: ControlType.String, title: "제목", defaultValue: "오늘의 뽑기" },
    prizes: {
        type: ControlType.Array,
        title: "혜택과 확률",
        control: {
            type: ControlType.Object,
            controls: {
                label: { type: ControlType.String, title: "혜택", placeholder: "음료 할인" },
                weight: { type: ControlType.Number, title: "확률(%)", defaultValue: 10, min: 0, max: 100, step: 0.1, unit: "%" },
            },
        },
        defaultValue: [
            { label: "다음 기회에", weight: 50 },
            { label: "작은 선물", weight: 30 },
            { label: "음료 할인", weight: 20 },
        ],
        description: "적은 확률이 화면에 그대로 보이고 그대로 뽑혀요. 합이 100이 아니면 합으로 나눠 맞춰요. 실제로 줄 수 있는 혜택만 넣어 주세요.",
    },
    spinText: { type: ControlType.String, title: "돌리기 글", defaultValue: "돌리기" },
    spinningText: { type: ControlType.String, title: "돌아가는 중 글", defaultValue: "돌아가는 중…" },
    doneText: { type: ControlType.String, title: "이미 돌렸을 때 글", defaultValue: "오늘은 이미 돌렸어요" },
    resultText: { type: ControlType.String, title: "결과 글", defaultValue: "결과: {혜택}", description: "{혜택} 자리에 뽑힌 혜택이 들어가요." },
    showText: { type: ControlType.String, title: "결과 아래 안내", defaultValue: "이 화면을 가게에 보여 주세요." },
    oddsTitle: { type: ControlType.String, title: "확률 제목", defaultValue: "뽑힐 확률" },
    onceText: { type: ControlType.String, title: "하루 한 번 안내", defaultValue: "하루에 한 번, 이 기기에서 돌릴 수 있어요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    sliceColor1: { type: ControlType.Color, title: "칸 색 1", defaultValue: "#FFE45C" },
    sliceColor2: { type: ControlType.Color, title: "칸 색 2", defaultValue: "#FFF4B8" },
    sliceColor3: { type: ControlType.Color, title: "칸 색 3", defaultValue: "#FFFFFF" },
    sliceTextColor: { type: ControlType.Color, title: "칸 글자색", defaultValue: "#24281C" },
    pointerColor: { type: ControlType.Color, title: "바늘 색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "버튼 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "버튼 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
