// 묶음 할인 계산 (LAYOUT BENCH 무료 플러그인) v1.0
// 손님이 개수를 고르면 개수별 할인을 넣어 얼마인지 바로 보여 준다. 실제 주문이나 결제는 하지 않는다.
import { useEffect, useId, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const won = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
const fill = (t, map) => Object.keys(map).reduce((s, k) => s.split(`{${k}}`).join(map[k]), String(t || ""))
function Sign({ plus }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d={plus ? "M5 12h14M12 5v14" : "M5 12h14"} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function BundleSum(props) {
    const { itemName, price, unit, countUnit, tiers, startCount, maxCount, countLabel, minusLabel, plusLabel, zeroText, totalText, saveText, tierTitle, tierText, note, emptyText, font, color, textColor, buttonColor, buttonTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const max = Math.max(1, Math.floor(Number(maxCount) || 99))
    const first = Math.min(max, Math.max(0, Math.floor(Number(startCount) || 0)))
    const [qty, setQty] = useState(first)
    useEffect(() => setQty(first), [first]) // 처음 개수를 바꾸면 바로 반영
    const id = useId()
    const each = Number(price) || 0
    const cu = String(countUnit || "")
    const u = String(unit || "")
    // 개수 1 이상, 할인 0% 초과 100% 미만인 줄만 쓴다. 같은 개수가 여러 번이면 할인이 큰 쪽.
    const raw = (tiers || []).filter((t) => t && typeof t === "object")
    const steps = raw
        .map((t) => ({ count: Math.floor(Number(t.count) || 0), percent: Number(t.percent) || 0 }))
        .filter((t) => t.count >= 1 && t.percent > 0 && t.percent < 100)
        .sort((a, b) => a.count - b.count || b.percent - a.percent)
        .filter((t, i, a) => i === 0 || t.count !== a[i - 1].count)
    const set = (n) => setQty(Math.min(max, Math.max(0, Math.floor(Number(n) || 0))))

    if (each <= 0)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                {String(emptyText || "").trim() || "오른쪽 칸에 상품 값을 넣어 주세요."}
            </div>
        )
    const tier = steps.filter((t) => qty >= t.count).pop()
    const base = each * qty
    const off = tier ? Math.floor((base * tier.percent) / 100) : 0 // 내림: 실제보다 많이 깎아 주는 것처럼 보이지 않게
    const pay = base - off
    const btn = { flex: "none", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: Math.min(radius, 22), background: buttonColor, color: buttonTextColor, cursor: "pointer" } as const
    const name = String(itemName || "").trim()

    return (
        <div className="lbf-bundle" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-bundle button:focus-visible,.lbf-bundle input:focus-visible{outline:3px solid ${textColor};outline-offset:2px}.lbf-bundle button[aria-disabled=true]{opacity:.45;cursor:not-allowed}.lbf-bundle input::-webkit-inner-spin-button{margin:0}`}</style>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ flex: "1 1 120px", minWidth: 0, overflowWrap: "anywhere" }}>
                    <label htmlFor={id} style={{ display: "block", fontWeight: 700 }}>
                        {[name, String(countLabel || "").trim()].filter(Boolean).join(" ") || " "}
                    </label>
                    <span style={{ display: "block", fontSize: "0.9em" }}>
                        {won(each)}
                        {u} / 1{cu}
                    </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button type="button" aria-label={String(minusLabel || "").trim() || "하나 빼기"} aria-controls={id} aria-disabled={qty <= 0} onClick={() => set(qty - 1)} style={btn}>
                        <Sign plus={false} />
                    </button>
                    <input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={max}
                        step={1}
                        value={qty}
                        onChange={(e) => set(e.target.value)}
                        style={{ width: 64, height: 44, boxSizing: "border-box", padding: "0 6px", border: `2px solid ${lineColor}`, borderRadius: Math.min(radius, 12), background: "transparent", color: "inherit", font: "inherit", fontWeight: 700, textAlign: "center" }}
                    />
                    <button type="button" aria-label={String(plusLabel || "").trim() || "하나 더하기"} aria-controls={id} aria-disabled={qty >= max} onClick={() => set(qty + 1)} style={btn}>
                        <Sign plus />
                    </button>
                </div>
            </div>
            <div role="status" aria-live="polite" data-part="result" style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${lineColor}`, overflowWrap: "anywhere" }}>
                {qty <= 0 ? (
                    <p style={{ margin: 0 }}>{String(zeroText || "").trim() || "몇 개 살지 골라 주세요."}</p>
                ) : (
                    <>
                        <p style={{ margin: 0, fontSize: "1.2em", fontWeight: 800 }}>{fill(String(totalText || "").trim() || "{개수} · {금액}", { 개수: String(qty) + cu, 금액: won(pay) + u })}</p>
                        {off > 0 && (
                            <p style={{ margin: "4px 0 0" }}>
                                <del>
                                    {won(base)}
                                    {u}
                                </del>{" "}
                                {fill(saveText, { 할인: String(tier.percent), 금액: won(off) + u })}
                            </p>
                        )}
                    </>
                )}
            </div>
            {steps.length > 0 && (
                <div style={{ marginTop: 12, fontSize: "0.9em" }}>
                    {String(tierTitle || "").trim() && <p style={{ margin: "0 0 4px", fontWeight: 700 }}>{tierTitle}</p>}
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                        {steps.map((t) => (
                            <li key={t.count} style={{ fontWeight: tier && tier.count === t.count ? 700 : 400 }}>
                                {fill(tierText, { 개수: String(t.count) + cu, 할인: String(t.percent) })}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            {String(note || "").trim() && <p style={{ margin: "10px 0 0", fontSize: "0.88em" }}>{String(note).trim()}</p>}
            {onCanvas && steps.length < raw.length && <div style={{ marginTop: 8, fontSize: 13 }}>개수가 1보다 작거나 할인이 0~100% 밖인 줄, 같은 개수의 줄은 빼고 계산해요.</div>}
        </div>
    )
}

BundleSum.defaultProps = {
    itemName: "상품",
    price: 10000,
    unit: "원",
    countUnit: "개",
    tiers: [
        { count: 3, percent: 5 },
        { count: 5, percent: 10 },
    ],
    startCount: 1,
    maxCount: 99,
    countLabel: "개수",
    minusLabel: "하나 빼기",
    plusLabel: "하나 더하기",
    zeroText: "몇 개 살지 골라 주세요.",
    totalText: "{개수} · {금액}",
    saveText: "{할인}% 할인으로 {금액} 아껴요",
    tierTitle: "묶음 할인",
    tierText: "{개수} 이상 {할인}% 할인",
    note: "실제 값은 주문할 때 가게에서 한 번 더 확인해 주세요.",
    emptyText: "오른쪽 칸에 상품 값을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    lineColor: "#C9CDBE",
    radius: 14,
    padding: 16,
}

addPropertyControls(BundleSum, {
    itemName: { type: ControlType.String, title: "상품 이름", defaultValue: "상품" },
    price: { type: ControlType.Number, title: "한 개 값", defaultValue: 10000, min: 0, step: 100, displayStepper: false },
    unit: { type: ControlType.String, title: "값 단위", defaultValue: "원" },
    countUnit: { type: ControlType.String, title: "개수 단위", defaultValue: "개", placeholder: "개, 박스, 세트" },
    tiers: {
        type: ControlType.Array,
        title: "개수별 할인",
        maxCount: 10,
        control: {
            type: ControlType.Object,
            controls: {
                count: { type: ControlType.Number, title: "몇 개부터", defaultValue: 3, min: 1, step: 1, displayStepper: true },
                percent: { type: ControlType.Number, title: "할인(%)", defaultValue: 5, min: 0, max: 99, step: 1, unit: "%" },
            },
        },
        defaultValue: [
            { count: 3, percent: 5 },
            { count: 5, percent: 10 },
        ],
    },
    startCount: { type: ControlType.Number, title: "처음 개수", defaultValue: 1, min: 0, step: 1, displayStepper: true },
    maxCount: { type: ControlType.Number, title: "최대 개수", defaultValue: 99, min: 1, step: 1, displayStepper: true },
    countLabel: { type: ControlType.String, title: "개수 칸 이름", defaultValue: "개수" },
    minusLabel: { type: ControlType.String, title: "빼기 단추 이름", defaultValue: "하나 빼기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    plusLabel: { type: ControlType.String, title: "더하기 단추 이름", defaultValue: "하나 더하기" },
    zeroText: { type: ControlType.String, title: "0개일 때 글", defaultValue: "몇 개 살지 골라 주세요." },
    totalText: { type: ControlType.String, title: "합계 글", defaultValue: "{개수} · {금액}", description: "{개수}, {금액}(할인한 뒤) 자리에 값이 들어가요." },
    saveText: { type: ControlType.String, title: "할인 글", defaultValue: "{할인}% 할인으로 {금액} 아껴요", description: "{할인}, {금액}(아끼는 돈) 자리에 값이 들어가요." },
    tierTitle: { type: ControlType.String, title: "할인 목록 제목", defaultValue: "묶음 할인", placeholder: "비우면 안 보임" },
    tierText: { type: ControlType.String, title: "할인 목록 글", defaultValue: "{개수} 이상 {할인}% 할인" },
    note: { type: ControlType.String, title: "아래 안내", defaultValue: "실제 값은 주문할 때 가게에서 한 번 더 확인해 주세요.", displayTextArea: true },
    emptyText: { type: ControlType.String, title: "값이 없을 때 글", defaultValue: "오른쪽 칸에 상품 값을 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "단추 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#C9CDBE" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
