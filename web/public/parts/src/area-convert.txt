// 평수 바꾸기 (LAYOUT BENCH 무료 플러그인) v1.0
// ㎡나 평 한쪽에 숫자를 넣으면 다른 쪽이 바로 바뀐다. 1평 = 3.3058㎡로 계산한다.
import { useId, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

const SQM_PER_PYEONG = 3.3058
const txt = (s) => String(s || "").trim()
// "1,234.5" → 1234.5. 비었으면 null, 숫자가 아니거나 0보다 작으면 NaN.
function parse(s) {
    const v = String(s || "").replace(/[,\s]/g, "")
    if (!v) return null
    if (!/^\d*\.?\d+$|^\d+\.$/.test(v)) return NaN
    return Number(v)
}
// 정한 소수 자리에서 반올림하고 끝의 0은 뺀다(10.00 → 10).
function show(n, digits) {
    const d = Math.max(0, Math.min(4, Math.round(Number(digits) || 0)))
    const s = n.toFixed(d)
    return d > 0 ? s.replace(/\.?0+$/, "") : s
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function AreaConvert(props) {
    const { title, sqmLabel, pyeongLabel, sqmPlaceholder, pyeongPlaceholder, decimals, noteText, badText, font, color, textColor, lineColor, fieldColor, radius, padding, style } = props
    const id = useId()
    // 손님이 마지막으로 적은 칸(src)과 그 글(raw)만 기억하고, 다른 칸은 그때그때 계산한다(소수 자리를 바꿔도 맞게).
    const [src, setSrc] = useState("m")
    const [raw, setRaw] = useState("")
    const cls = "lbf-area"
    const n = parse(raw)
    const bad = Number.isNaN(n)
    const other = n === null || bad ? "" : show(src === "m" ? n / SQM_PER_PYEONG : n * SQM_PER_PYEONG, decimals)
    const sqm = src === "m" ? raw : other
    const py = src === "p" ? raw : other
    const typed = (from) => (e) => {
        setSrc(from)
        setRaw(e.target.value)
    }
    const field = {
        display: "block",
        width: "100%",
        boxSizing: "border-box" as const,
        minHeight: 48,
        marginTop: 6,
        padding: "8px 12px",
        border: `1px solid ${lineColor}`,
        borderRadius: Math.min(radius, 12),
        background: fieldColor,
        color: textColor,
        font: "inherit",
        fontSize: "1.15em",
        fontWeight: 600,
        minWidth: 0,
    }
    const box = { flex: "1 1 180px", minWidth: 0 }

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} input:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {txt(title) && <p style={{ margin: "0 0 12px", fontWeight: 700, fontSize: "1.15em", overflowWrap: "anywhere" }}>{title}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
                <div style={box}>
                    <label htmlFor={id + "m"} style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                        {txt(sqmLabel) || "㎡"}
                    </label>
                    <input id={id + "m"} type="text" inputMode="decimal" autoComplete="off" value={sqm} placeholder={sqmPlaceholder} onChange={typed("m")} style={field} />
                </div>
                <div style={box}>
                    <label htmlFor={id + "p"} style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                        {txt(pyeongLabel) || "평"}
                    </label>
                    <input id={id + "p"} type="text" inputMode="decimal" autoComplete="off" value={py} placeholder={pyeongPlaceholder} onChange={typed("p")} style={field} />
                </div>
            </div>
            <p role="status" aria-live="polite" style={{ margin: bad ? "8px 0 0" : 0, fontWeight: 600, overflowWrap: "anywhere" }}>
                {bad ? txt(badText) || "숫자만 넣어 주세요." : ""}
            </p>
            {txt(noteText) && <p style={{ margin: "10px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{noteText}</p>}
        </div>
    )
}

AreaConvert.defaultProps = {
    title: "평수 바꾸기",
    sqmLabel: "제곱미터(㎡)",
    pyeongLabel: "평",
    sqmPlaceholder: "예: 84",
    pyeongPlaceholder: "예: 25",
    decimals: 2,
    noteText: "1평 = 3.3058㎡로 계산해요.",
    badText: "숫자만 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#8A8F80",
    fieldColor: "#FFFFFF",
    radius: 14,
    padding: 16,
}

addPropertyControls(AreaConvert, {
    title: { type: ControlType.String, title: "제목", defaultValue: "평수 바꾸기" },
    sqmLabel: { type: ControlType.String, title: "㎡ 칸 이름", defaultValue: "제곱미터(㎡)" },
    pyeongLabel: { type: ControlType.String, title: "평 칸 이름", defaultValue: "평" },
    sqmPlaceholder: { type: ControlType.String, title: "㎡ 칸 예시 글", defaultValue: "예: 84" },
    pyeongPlaceholder: { type: ControlType.String, title: "평 칸 예시 글", defaultValue: "예: 25" },
    decimals: { type: ControlType.Number, title: "소수 자리", defaultValue: 2, min: 0, max: 4, step: 1, displayStepper: true, description: "반올림할 자리예요. 끝의 0은 빼고 보여요." },
    noteText: { type: ControlType.String, title: "아래 안내 글", defaultValue: "1평 = 3.3058㎡로 계산해요." },
    badText: { type: ControlType.String, title: "잘못 넣었을 때 글", defaultValue: "숫자만 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "칸 테두리 색", defaultValue: "#8A8F80" },
    fieldColor: { type: ControlType.Color, title: "칸 바탕색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
