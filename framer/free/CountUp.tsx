// 숫자로 보기 (LAYOUT BENCH 무료 플러그인) v1.0
// 화면에 들어오면 숫자가 0부터 올라간다. 근거 칸을 채운 숫자만 보이고, 움직임 줄이기를 켠 손님에게는 바로 끝 숫자가 나온다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()
const decimalsOf = (n) => {
    const m = String(n).match(/\.(\d+)$/)
    return m ? Math.min(m[1].length, 2) : 0
}
const show = (n, d) => n.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d })

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 600
 */
export default function CountUp(props) {
    const { items, duration, basisPrefix, emptyText, font, color, textColor, numberColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (items || [])
        .map((it) => ({ value: Number(it && it.value), unit: clean(it && it.unit), label: clean(it && it.label), basis: clean(it && it.basis) }))
        // 근거 없는 숫자는 손님을 속일 수 있어 보여 주지 않는다.
        .filter((it) => isFinite(it.value) && it.basis)
    // 처음(미리 그린 화면)에는 끝 숫자를 그대로 둔다. 움직여도 되는 손님에게만 0으로 돌렸다가 올린다.
    const [progress, setProgress] = useState(1)
    const box = useRef(null)
    const ms = Math.max(0, Number(duration) || 0) * 1000
    const key = list.map((it) => it.value).join("|")

    useEffect(() => {
        if (onCanvas || !ms || !list.length) return setProgress(1)
        let reduce = false
        try {
            reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        } catch (e) {}
        if (reduce || typeof window.IntersectionObserver !== "function" || typeof window.requestAnimationFrame !== "function") return setProgress(1)
        setProgress(0)
        let frame = 0
        let start = 0
        const step = (t) => {
            if (!start) start = t
            const p = Math.min(1, (t - start) / ms)
            setProgress(p)
            if (p < 1) frame = window.requestAnimationFrame(step)
        }
        const io = new window.IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
                io.disconnect()
                frame = window.requestAnimationFrame(step)
            }
        })
        if (box.current) io.observe(box.current)
        return () => {
            io.disconnect()
            window.cancelAnimationFrame(frame)
        }
    }, [onCanvas, ms, key])

    if (!list.length) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                {clean(emptyText) || "실제 숫자와 그 근거를 넣어 주세요."}
                {(items || []).length > 0 && <div style={{ marginTop: 6, fontSize: 13 }}>근거 칸이 빈 숫자는 보이지 않아요.</div>}
            </div>
        )
    }

    const eased = 1 - Math.pow(1 - progress, 3)
    const prefix = clean(basisPrefix)
    return (
        <div ref={box} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: 12 }}>
                {list.map((it, i) => {
                    const d = decimalsOf(it.value)
                    const now = progress >= 1 ? it.value : it.value * eased
                    const end = show(it.value, d) + it.unit
                    return (
                        <li key={i} style={{ position: "relative", minWidth: 0, padding: 14, boxSizing: "border-box", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 16), overflowWrap: "anywhere" }}>
                            {/* 화면 낭독기에는 늘 끝 숫자를 읽어 준다. */}
                            <div aria-hidden="true" style={{ fontSize: "2em", fontWeight: 800, lineHeight: 1.2, color: numberColor, fontVariantNumeric: "tabular-nums" }}>
                                {show(now, d)}
                                <span style={{ fontSize: "0.55em", fontWeight: 700, marginLeft: 2 }}>{it.unit}</span>
                            </div>
                            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{end}</span>
                            {it.label && <div style={{ fontWeight: 600, marginTop: 4 }}>{it.label}</div>}
                            <div style={{ fontSize: "0.82em", marginTop: 4 }}>{prefix ? `${prefix} ${it.basis}` : it.basis}</div>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

CountUp.defaultProps = {
    items: [],
    duration: 1.5,
    basisPrefix: "근거:",
    emptyText: "실제 숫자와 그 근거를 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    numberColor: "#24281C",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 14,
}

addPropertyControls(CountUp, {
    items: {
        type: ControlType.Array,
        title: "숫자",
        description: "실제 숫자만 넣어 주세요. 근거 칸을 비우면 보이지 않아요.",
        control: {
            type: ControlType.Object,
            controls: {
                value: { type: ControlType.Number, title: "숫자", defaultValue: 0, displayStepper: false, step: 0.1 },
                unit: { type: ControlType.String, title: "단위", defaultValue: "", placeholder: "예: 명, 년, %" },
                label: { type: ControlType.String, title: "설명", defaultValue: "", placeholder: "예: 함께한 가게" },
                basis: { type: ControlType.String, title: "근거", defaultValue: "", placeholder: "예: 2026년 11월 우리 장부 기준" },
            },
        },
    },
    duration: { type: ControlType.Number, title: "올라가는 시간(초)", defaultValue: 1.5, min: 0, max: 5, step: 0.1, description: "0이면 움직이지 않고 끝 숫자만 보여요." },
    basisPrefix: { type: ControlType.String, title: "근거 앞 글", defaultValue: "근거:" },
    emptyText: { type: ControlType.String, title: "숫자가 없을 때 안내", defaultValue: "실제 숫자와 그 근거를 넣어 주세요.", description: "편집 화면에서만 보여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    numberColor: { type: ControlType.Color, title: "숫자 색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
