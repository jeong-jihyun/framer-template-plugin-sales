// 요금 견주기 (LAYOUT BENCH 무료 플러그인) v1.0
// 달마다·해마다를 바꾸면 요금제 값이 바뀐다. 아끼는 돈은 '달마다 값 × 12 − 해마다 값'으로만 계산하고, 아끼는 게 없으면 보여 주지 않는다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

const txt = (s) => String(s ?? "").trim()
const num = (v) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0)
const comma = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
const fill = (s, map) => Object.keys(map).reduce((t, k) => t.split(`{${k}}`).join(map[k]), String(s || ""))
// 해마다 값이 달마다 12번보다 쌀 때만 아끼는 돈이 있다. 퍼센트는 내림해서 부풀리지 않는다.
function saving(m, y) {
    if (!(m > 0 && y > 0)) return null
    const full = m * 12
    if (y >= full) return null
    return { amount: full - y, full, pct: Math.floor(((full - y) / full) * 100) }
}

function Check() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 3 }}>
            <path d="M5 12.5 10 17 19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 720
 */
export default function PricingSwitch(props) {
    const { plans, defaultPeriod, groupLabel, monthlyText, yearlyText, perMonth, perYear, moneyUnit, freeText, monthEquivText, saveText, compareText, noYearlyText, noMonthlyText, emptyText, cardWidth, font, color, textColor, lineColor, pickColor, pickTextColor, cardColor, saveColor, saveTextColor, radius, padding, style } = props
    const [period, setPeriod] = useState(defaultPeriod === "yearly" ? "yearly" : "monthly")
    useEffect(() => setPeriod(defaultPeriod === "yearly" ? "yearly" : "monthly"), [defaultPeriod])
    const list = (Array.isArray(plans) ? plans : []).filter((p) => p && txt(p.name))
    const won = txt(moneyUnit)
    const cls = "lbf-pricing"
    const yearly = period === "yearly"
    const btn = (on) => ({
        minHeight: 44,
        minWidth: 44,
        padding: "8px 18px",
        border: 0,
        borderRadius: 999,
        background: on ? pickColor : "transparent",
        color: on ? pickTextColor : textColor,
        font: "inherit",
        fontWeight: on ? 700 : 500,
        cursor: "pointer",
        maxWidth: "100%",
        overflowWrap: "anywhere" as const,
    })
    const minCard = Math.max(160, Math.min(480, Number(cardWidth) || 240))

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <div role="group" aria-label={txt(groupLabel) || "결제 주기"} style={{ display: "inline-flex", flexWrap: "wrap", gap: 4, padding: 4, border: `1px solid ${lineColor}`, borderRadius: 999, maxWidth: "100%", boxSizing: "border-box", marginBottom: 16 }}>
                <button type="button" aria-pressed={!yearly} onClick={() => setPeriod("monthly")} style={btn(!yearly)}>
                    {txt(monthlyText) || "달마다"}
                </button>
                <button type="button" aria-pressed={yearly} onClick={() => setPeriod("yearly")} style={btn(yearly)}>
                    {txt(yearlyText) || "해마다"}
                </button>
            </div>
            {list.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{emptyText}</p>
            ) : (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minCard}px), 1fr))`, gap: 16 }}>
                    {list.map((p, i) => {
                        const m = num(p.monthly)
                        const y = num(p.yearly)
                        const free = m === 0 && y === 0
                        const save = saving(m, y)
                        const features = String(p.features || "")
                            .split("\n")
                            .map((s) => s.trim())
                            .filter(Boolean)
                        let price = null
                        let sub = ""
                        if (free) price = <span>{txt(freeText) || "무료"}</span>
                        else if (!yearly && m > 0)
                            price = (
                                <>
                                    {comma(m) + won}
                                    <span style={{ fontSize: "0.5em", fontWeight: 600 }}> {perMonth}</span>
                                </>
                            )
                        else if (yearly && y > 0) {
                            price = (
                                <>
                                    {comma(y) + won}
                                    <span style={{ fontSize: "0.5em", fontWeight: 600 }}> {perYear}</span>
                                </>
                            )
                            sub = txt(monthEquivText) ? fill(monthEquivText, { 금액: comma(Math.ceil(y / 12)) + won }) : ""
                        }
                        const none = !price ? (yearly ? txt(noYearlyText) : txt(noMonthlyText)) : ""
                        return (
                            <li key={i + txt(p.name)} data-plan={txt(p.name)} style={{ minWidth: 0, boxSizing: "border-box", padding: 16, background: cardColor, border: `1px solid ${lineColor}`, borderRadius: radius, overflowWrap: "anywhere" }}>
                                <p style={{ margin: 0, fontWeight: 700, fontSize: "1.1em" }}>{txt(p.name)}</p>
                                <p data-price style={{ margin: "6px 0 0", fontSize: "1.8em", fontWeight: 800, lineHeight: 1.2 }}>
                                    {price || <span style={{ fontSize: "0.5em", fontWeight: 600 }}>{none}</span>}
                                </p>
                                {sub && <p style={{ margin: "2px 0 0", fontSize: "0.88em" }}>{sub}</p>}
                                {yearly && save && (
                                    <p data-save style={{ margin: "10px 0 0", padding: "8px 10px", borderRadius: Math.min(radius, 10), background: saveColor, color: saveTextColor, fontSize: "0.9em" }}>
                                        <b>{fill(saveText, { 금액: comma(save.amount) + won, 퍼센트: String(save.pct) })}</b>
                                        {txt(compareText) && <span style={{ display: "block" }}>{fill(compareText, { 금액: comma(save.full) + won })}</span>}
                                    </p>
                                )}
                                {features.length > 0 && (
                                    <ul style={{ listStyle: "none", margin: "12px 0 0", padding: 0 }}>
                                        {features.map((f, j) => (
                                            <li key={j} style={{ display: "flex", gap: 6, alignItems: "flex-start", padding: "3px 0" }}>
                                                <Check />
                                                <span style={{ minWidth: 0 }}>{f}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}

PricingSwitch.defaultProps = {
    plans: [
        { name: "예시 요금제 A", monthly: 10000, yearly: 100000, features: "예시 기능 1\n예시 기능 2" },
        { name: "예시 요금제 B", monthly: 20000, yearly: 0, features: "예시 기능 1\n예시 기능 2\n예시 기능 3" },
    ],
    defaultPeriod: "monthly",
    groupLabel: "결제 주기",
    monthlyText: "달마다",
    yearlyText: "해마다",
    perMonth: "/ 달",
    perYear: "/ 해",
    moneyUnit: "원",
    freeText: "무료",
    monthEquivText: "달로 치면 {금액}",
    saveText: "해마다 내면 1년에 {금액} 아껴요 ({퍼센트}%)",
    compareText: "달마다 12번 낸 값 {금액}과 견줘 계산했어요.",
    noYearlyText: "해마다 내기는 없어요",
    noMonthlyText: "달마다 내기는 없어요",
    emptyText: "요금은 가게에 물어봐 주세요.",
    cardWidth: 240,
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    pickColor: "#24281C",
    pickTextColor: "#FFFFFF",
    cardColor: "#FFFFFF",
    saveColor: "#FFF4B8",
    saveTextColor: "#24281C",
    radius: 14,
    padding: 0,
}

addPropertyControls(PricingSwitch, {
    plans: {
        type: ControlType.Array,
        title: "요금제",
        description: "기본 두 개는 예시예요. 실제 값으로 바꿔 주세요.",
        defaultValue: PricingSwitch.defaultProps.plans,
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", defaultValue: "" },
                monthly: { type: ControlType.Number, title: "달마다 값", defaultValue: 0, min: 0, step: 100, description: "한 달 값. 달마다 내기가 없으면 0." },
                yearly: { type: ControlType.Number, title: "해마다 값", defaultValue: 0, min: 0, step: 100, description: "1년치를 한 번에 낼 때의 전체 값. 없으면 0. 둘 다 0이면 '무료'." },
                features: { type: ControlType.String, title: "기능", defaultValue: "", displayTextArea: true, placeholder: "한 줄에 하나씩" },
            },
        },
    },
    defaultPeriod: { type: ControlType.Enum, title: "처음 보일 주기", options: ["monthly", "yearly"], optionTitles: ["달마다", "해마다"], defaultValue: "monthly", displaySegmentedControl: true },
    groupLabel: { type: ControlType.String, title: "주기 단추 묶음 이름", defaultValue: "결제 주기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    monthlyText: { type: ControlType.String, title: "달마다 단추 글", defaultValue: "달마다" },
    yearlyText: { type: ControlType.String, title: "해마다 단추 글", defaultValue: "해마다" },
    perMonth: { type: ControlType.String, title: "달 단위 글", defaultValue: "/ 달" },
    perYear: { type: ControlType.String, title: "해 단위 글", defaultValue: "/ 해" },
    moneyUnit: { type: ControlType.String, title: "돈 단위 글", defaultValue: "원" },
    freeText: { type: ControlType.String, title: "무료 글", defaultValue: "무료" },
    monthEquivText: { type: ControlType.String, title: "달로 치면 글", defaultValue: "달로 치면 {금액}", description: "해마다 값을 12로 나눠 올림해요. 비우면 안 보여요." },
    saveText: { type: ControlType.String, title: "아끼는 돈 글", defaultValue: "해마다 내면 1년에 {금액} 아껴요 ({퍼센트}%)", description: "달마다 값 × 12 − 해마다 값으로 저절로 계산해요. 아끼는 게 없으면 안 보여요." },
    compareText: { type: ControlType.String, title: "계산 근거 글", defaultValue: "달마다 12번 낸 값 {금액}과 견줘 계산했어요." },
    noYearlyText: { type: ControlType.String, title: "해마다 값이 없을 때 글", defaultValue: "해마다 내기는 없어요" },
    noMonthlyText: { type: ControlType.String, title: "달마다 값이 없을 때 글", defaultValue: "달마다 내기는 없어요" },
    emptyText: { type: ControlType.String, title: "요금제가 없을 때 글", defaultValue: "요금은 가게에 물어봐 주세요." },
    cardWidth: { type: ControlType.Number, title: "카드 최소 폭", defaultValue: 240, min: 160, max: 480, step: 10 },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    pickColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#24281C" },
    pickTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#FFFFFF" },
    cardColor: { type: ControlType.Color, title: "카드 바탕색", defaultValue: "#FFFFFF" },
    saveColor: { type: ControlType.Color, title: "아끼는 돈 바탕", defaultValue: "#FFF4B8" },
    saveTextColor: { type: ControlType.Color, title: "아끼는 돈 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 0, min: 0, max: 40 },
})
