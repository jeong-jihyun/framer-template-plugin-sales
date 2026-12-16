// 할인 값 표시 (LAYOUT BENCH 무료 플러그인) v1.0
// 원래 값과 할인 값을 넣으면 할인율을 저절로 계산해 보여 준다. 할인 기간(한국 날짜)이 끝나면 원래 값만 보인다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").trim())
const won = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
const monthDay = (s) => `${Number(s.slice(5, 7))}월 ${Number(s.slice(8, 10))}일`
const hidden = { position: "absolute" as const, width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" as const, border: 0 }

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 300
 */
export default function PriceTag(props) {
    const { original, sale, startDate, endDate, unit, originalLabel, saleLabel, percentText, endText, showPercent, emptyText, font, color, textColor, saleColor, oldColor, badgeColor, badgeTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const start = String(startDate || "").trim()
    const end = String(endDate || "").trim()
    const timed = isDate(start) || isDate(end)
    // 기간이 있으면 오늘 날짜는 손님 기기에서 그린 뒤에 알 수 있어, 그 전에는 원래 값만 보인다(끝난 할인을 잘못 보이지 않게).
    const [today, setToday] = useState("")
    useEffect(() => {
        if (!timed) return
        setToday(seoulDate(new Date()))
        if (onCanvas) return
        const timer = setInterval(() => setToday(seoulDate(new Date())), 60000) // 밤 12시가 지나면 다시 본다
        return () => clearInterval(timer)
    }, [onCanvas, timed])

    const o = Number(original) || 0
    const s = Number(sale) || 0
    const valid = o > 0 && s > 0 && s < o
    const inPeriod = (d) => (!isDate(start) || d >= start) && (!isDate(end) || d <= end)
    const onSale = valid && (!timed || (today !== "" && inPeriod(today)))
    const pct = valid ? Math.floor(((o - s) / o) * 100) : 0 // 내림: 실제보다 크게 보이지 않게
    const u = String(unit || "")

    const notes = []
    if (onCanvas) {
        if (o > 0 && s > 0 && s >= o) notes.push("할인 값이 원래 값보다 작아야 할인으로 보여요.")
        if ((start && !isDate(start)) || (end && !isDate(end))) notes.push("날짜는 2026-12-25처럼 적어 주세요.")
        if (valid && timed && today && !inPeriod(today)) notes.push("오늘은 할인 기간이 아니라서 원래 값만 보여요.")
    }

    if (o <= 0)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                {String(emptyText || "").trim() || "오른쪽 칸에 원래 값을 넣어 주세요."}
            </div>
        )
    return (
        <div className="lbf-price" style={{ ...style, fontSize: 16, lineHeight: 1.4, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, padding, background: color, color: textColor, borderRadius: radius }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px", minWidth: 0 }}>
                {onSale && showPercent && pct >= 1 && (
                    <span data-part="percent" style={{ padding: "2px 10px", borderRadius: 999, background: badgeColor, color: badgeTextColor, fontWeight: 800, fontSize: "0.9em" }}>
                        {String(percentText || "{n}%").replace("{n}", String(pct))}
                    </span>
                )}
                {onSale && (
                    <del data-part="original" style={{ color: oldColor, overflowWrap: "anywhere" }}>
                        <span style={hidden}>{originalLabel} </span>
                        {won(o)}
                        {u}
                    </del>
                )}
                <strong data-part="price" style={{ fontSize: "1.4em", fontWeight: 800, color: onSale ? saleColor : textColor, overflowWrap: "anywhere" }}>
                    {onSale && <span style={hidden}>{saleLabel} </span>}
                    {won(onSale ? s : o)}
                    {u}
                </strong>
            </div>
            {onSale && isDate(end) && String(endText || "").trim() && <p style={{ margin: "6px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{String(endText).replace("{날짜}", monthDay(end))}</p>}
            {notes.length > 0 && <div style={{ marginTop: 8, fontSize: 13 }}>{notes.join(" ")}</div>}
        </div>
    )
}

PriceTag.defaultProps = {
    original: 30000,
    sale: 24000,
    startDate: "",
    endDate: "",
    unit: "원",
    originalLabel: "원래 값",
    saleLabel: "할인 값",
    percentText: "{n}% 할인",
    endText: "{날짜}까지 할인",
    showPercent: true,
    emptyText: "오른쪽 칸에 원래 값을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    saleColor: "#24281C",
    oldColor: "#5E6354",
    badgeColor: "#FFE45C",
    badgeTextColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(PriceTag, {
    original: { type: ControlType.Number, title: "원래 값", defaultValue: 30000, min: 0, step: 100, displayStepper: false },
    sale: { type: ControlType.Number, title: "할인 값", defaultValue: 24000, min: 0, step: 100, displayStepper: false, description: "0이면 할인 없이 원래 값만 보여요." },
    startDate: { type: ControlType.String, title: "할인 시작", placeholder: "2026-12-20 (비우면 바로)" },
    endDate: { type: ControlType.String, title: "할인 끝", placeholder: "2026-12-31 (비우면 계속)", description: "한국 날짜로 이날 밤 12시까지 할인이에요. 지나면 원래 값만 보여요." },
    unit: { type: ControlType.String, title: "값 단위", defaultValue: "원" },
    originalLabel: { type: ControlType.String, title: "원래 값 읽는 이름", defaultValue: "원래 값", description: "화면 읽기 프로그램이 줄 그은 값 앞에 읽어 줘요." },
    saleLabel: { type: ControlType.String, title: "할인 값 읽는 이름", defaultValue: "할인 값" },
    percentText: { type: ControlType.String, title: "할인율 글", defaultValue: "{n}% 할인", description: "{n} 자리에 저절로 계산한 할인율이 들어가요(소수점 아래는 버림)." },
    endText: { type: ControlType.String, title: "끝나는 날 글", defaultValue: "{날짜}까지 할인", placeholder: "비우면 안 보임", description: "할인 끝 날짜를 넣었을 때만 보여요." },
    showPercent: { type: ControlType.Boolean, title: "할인율 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    emptyText: { type: ControlType.String, title: "값이 없을 때 글", defaultValue: "오른쪽 칸에 원래 값을 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    saleColor: { type: ControlType.Color, title: "할인 값 글자색", defaultValue: "#24281C" },
    oldColor: { type: ControlType.Color, title: "원래 값 글자색", defaultValue: "#5E6354" },
    badgeColor: { type: ControlType.Color, title: "할인율 바탕색", defaultValue: "#FFE45C" },
    badgeTextColor: { type: ControlType.Color, title: "할인율 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
