// 대출 달마다 낼 돈 (LAYOUT BENCH 무료 플러그인) v1.0
// 빌리는 돈, 연 이자, 기간을 넣으면 원리금 균등 상환으로 달마다 낼 돈을 계산한다. 이자 0%도 계산하고 "실제와 다를 수 있어요"가 늘 보인다.
import { useEffect, useId, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

const txt = (s) => String(s || "").trim()
const BASE_NOTICE = "실제와 다를 수 있어요. 정확한 금액은 은행에 물어봐 주세요."
// 안내 글을 비우거나 바꿔도 "실제와 다를 수 있어요"는 빠지지 않게 한다.
function notice(text) {
    const s = txt(text)
    if (!s) return BASE_NOTICE
    return s.includes("실제와 다를 수 있어요") ? s : `실제와 다를 수 있어요. ${s}`
}
function parse(s) {
    const v = String(s ?? "").replace(/[,\s]/g, "")
    if (!v || !/^\d*\.?\d+$|^\d+\.$/.test(v)) return NaN
    return Number(v)
}
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
// 원리금 균등: 달마다 같은 돈 = 원금 × r × (1+r)^n ÷ ((1+r)^n − 1), r = 연 이자 ÷ 12. 이자가 0이면 원금 ÷ n.
function monthly(principal, yearRate, months) {
    const r = yearRate / 100 / 12
    if (r === 0) return principal / months
    const g = Math.pow(1 + r, months)
    return (principal * r * g) / (g - 1)
}
const start = (v, zeroOk) => (typeof v === "number" && (v > 0 || (zeroOk && v === 0)) ? String(v) : "")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function LoanCalc(props) {
    const { title, amountLabel, rateLabel, yearsLabel, amountUnit, defaultAmount, defaultRate, defaultYears, resultLabel, interestLabel, totalLabel, moneyUnit, methodText, noticeText, badText, font, color, textColor, lineColor, fieldColor, resultColor, resultTextColor, radius, padding, style } = props
    const id = useId()
    const [amount, setAmount] = useState(start(defaultAmount, false))
    const [rate, setRate] = useState(start(defaultRate, true))
    const [years, setYears] = useState(start(defaultYears, false))
    // 편집 화면에서 기본값을 바꾸면 칸도 따라 바뀐다.
    useEffect(() => setAmount(start(defaultAmount, false)), [defaultAmount])
    useEffect(() => setRate(start(defaultRate, true)), [defaultRate])
    useEffect(() => setYears(start(defaultYears, false)), [defaultYears])
    const cls = "lbf-loan"

    const unit = Number(amountUnit) === 1 ? 1 : 10000
    const a = parse(amount) * unit
    const r = parse(rate)
    const y = parse(years)
    const months = Math.round(y * 12)
    const ok = a > 0 && r >= 0 && r <= 100 && y > 0 && y <= 50 && months >= 1
    const pay = ok ? monthly(a, r, months) : 0
    const total = pay * months
    const won = txt(moneyUnit)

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
        fontWeight: 600,
        minWidth: 0,
    }
    const inputs = [
        { key: "a", label: txt(amountLabel) || "빌리는 돈", value: amount, set: setAmount },
        { key: "r", label: txt(rateLabel) || "연 이자 (%)", value: rate, set: setRate },
        { key: "y", label: txt(yearsLabel) || "기간 (년)", value: years, set: setYears },
    ]

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} input:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {txt(title) && <p style={{ margin: "0 0 12px", fontWeight: 700, fontSize: "1.15em", overflowWrap: "anywhere" }}>{title}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {inputs.map((f) => (
                    <div key={f.key} style={{ flex: "1 1 140px", minWidth: 0 }}>
                        <label htmlFor={id + f.key} style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                            {f.label}
                        </label>
                        <input id={id + f.key} type="text" inputMode="decimal" autoComplete="off" value={f.value} onChange={(e) => f.set(e.target.value)} style={field} />
                    </div>
                ))}
            </div>
            <div role="status" aria-live="polite" style={{ marginTop: 14, padding: 14, borderRadius: Math.min(radius, 12), background: resultColor, color: resultTextColor, overflowWrap: "anywhere" }}>
                {ok ? (
                    <>
                        <p style={{ margin: 0, fontWeight: 600 }}>{txt(resultLabel) || "달마다 낼 돈"}</p>
                        <p data-monthly style={{ margin: "2px 0 8px", fontSize: "1.6em", fontWeight: 800, lineHeight: 1.25 }}>
                            {comma(pay)}
                            {won}
                        </p>
                        <p style={{ margin: 0, fontSize: "0.92em" }}>
                            {txt(interestLabel) || "이자 합계"} <b data-interest>{comma(total - a) + won}</b> · {txt(totalLabel) || "갚을 돈 합계"} <b data-total>{comma(total) + won}</b>
                        </p>
                    </>
                ) : (
                    <p style={{ margin: 0, fontWeight: 600 }}>{txt(badText) || "금액, 이자, 기간을 바르게 넣어 주세요."}</p>
                )}
            </div>
            {txt(methodText) && <p style={{ margin: "10px 0 0", fontSize: "0.9em", overflowWrap: "anywhere" }}>{methodText}</p>}
            <p role="note" data-notice style={{ margin: "6px 0 0", fontSize: "0.9em", fontWeight: 700, overflowWrap: "anywhere" }}>
                {notice(noticeText)}
            </p>
        </div>
    )
}

LoanCalc.defaultProps = {
    title: "대출 달마다 낼 돈",
    amountLabel: "빌리는 돈 (만원)",
    rateLabel: "연 이자 (%)",
    yearsLabel: "기간 (년)",
    amountUnit: "10000",
    defaultAmount: 30000,
    defaultRate: 4,
    defaultYears: 30,
    resultLabel: "달마다 낼 돈",
    interestLabel: "이자 합계",
    totalLabel: "갚을 돈 합계",
    moneyUnit: "원",
    methodText: "원리금 균등 상환(달마다 같은 돈)으로 계산했어요. 원 단위에서 반올림했어요.",
    noticeText: BASE_NOTICE,
    badText: "금액, 이자, 기간을 바르게 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#8A8F80",
    fieldColor: "#FFFFFF",
    resultColor: "#FFF4B8",
    resultTextColor: "#24281C",
    radius: 14,
    padding: 16,
}

addPropertyControls(LoanCalc, {
    title: { type: ControlType.String, title: "제목", defaultValue: "대출 달마다 낼 돈" },
    amountUnit: { type: ControlType.Enum, title: "금액 단위", options: ["10000", "1"], optionTitles: ["만원", "원"], defaultValue: "10000", displaySegmentedControl: true, description: "손님이 금액 칸에 적는 단위예요. 칸 이름도 같이 바꿔 주세요." },
    amountLabel: { type: ControlType.String, title: "금액 칸 이름", defaultValue: "빌리는 돈 (만원)" },
    rateLabel: { type: ControlType.String, title: "이자 칸 이름", defaultValue: "연 이자 (%)" },
    yearsLabel: { type: ControlType.String, title: "기간 칸 이름", defaultValue: "기간 (년)" },
    defaultAmount: { type: ControlType.Number, title: "처음 금액", defaultValue: 30000, min: 0, step: 100, description: "예시로 처음에 채워 둘 값이에요." },
    defaultRate: { type: ControlType.Number, title: "처음 이자 (%)", defaultValue: 4, min: 0, max: 100, step: 0.1 },
    defaultYears: { type: ControlType.Number, title: "처음 기간 (년)", defaultValue: 30, min: 0, max: 50, step: 1 },
    resultLabel: { type: ControlType.String, title: "결과 이름", defaultValue: "달마다 낼 돈" },
    interestLabel: { type: ControlType.String, title: "이자 합계 이름", defaultValue: "이자 합계" },
    totalLabel: { type: ControlType.String, title: "갚을 돈 합계 이름", defaultValue: "갚을 돈 합계" },
    moneyUnit: { type: ControlType.String, title: "돈 단위 글", defaultValue: "원" },
    methodText: { type: ControlType.String, title: "계산 방법 글", defaultValue: "원리금 균등 상환(달마다 같은 돈)으로 계산했어요. 원 단위에서 반올림했어요.", displayTextArea: true },
    noticeText: { type: ControlType.String, title: "안내 글", defaultValue: BASE_NOTICE, displayTextArea: true, description: "늘 보여요. '실제와 다를 수 있어요'를 빼면 저절로 앞에 붙어요." },
    badText: { type: ControlType.String, title: "잘못 넣었을 때 글", defaultValue: "금액, 이자, 기간을 바르게 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "칸 테두리 색", defaultValue: "#8A8F80" },
    fieldColor: { type: ControlType.Color, title: "칸 바탕색", defaultValue: "#FFFFFF" },
    resultColor: { type: ControlType.Color, title: "결과 바탕색", defaultValue: "#FFF4B8" },
    resultTextColor: { type: ControlType.Color, title: "결과 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
