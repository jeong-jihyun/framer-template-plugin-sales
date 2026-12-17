// 색·종류 고르기 (LAYOUT BENCH 무료 플러그인) v1.0
// 색이나 종류를 고르면 사진과 값이 바뀐다. 고른 색 이름이 글자로도 보여 색을 구분하기 어려운 손님도 알 수 있다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const RATIOS = { "1/1": "1 / 1", "4/5": "4 / 5", "4/3": "4 / 3" }
const won = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function VariantPick(props) {
    const { title, basePrice, unit, variants, pickLabel, groupLabel, noImageText, emptyText, ratio, font, color, textColor, priceColor, lineColor, pickedColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (variants || []).filter((v) => v && String(v.name || "").trim())
    const [pick, setPick] = useState(0)
    const sel = Math.min(pick, Math.max(0, list.length - 1))
    const cur = list[sel]
    const name = String(title || "").trim()
    const word = String(pickLabel || "").trim()

    if (!cur)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                {String(emptyText || "").trim() || "오른쪽 칸에 색이나 종류를 넣어 주세요."}
            </div>
        )
    const price = Number(cur.price) > 0 ? Number(cur.price) : Number(basePrice) > 0 ? Number(basePrice) : 0
    const curName = String(cur.name).trim()

    return (
        <div className="lbf-vp" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-vp button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <div style={{ width: "100%", aspectRatio: RATIOS[ratio] || "1 / 1", overflow: "hidden", borderRadius: radius, background: "#E3E6DA" }}>
                {cur.image ? (
                    <img src={cur.image} alt={[name, curName].filter(Boolean).join(" ")} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                ) : (
                    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, boxSizing: "border-box", color: "#24281C", fontSize: 14, textAlign: "center" }}>
                        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: "50%", background: cur.swatch || "transparent", border: "1px solid #8A8F80" }} />
                        <span style={{ overflowWrap: "anywhere" }}>{[curName, noImageText].filter(Boolean).join(" · ")}</span>
                    </div>
                )}
            </div>
            {name && <p style={{ margin: "12px 0 0", fontWeight: 700, overflowWrap: "anywhere" }}>{name}</p>}
            {price > 0 && (
                <p data-part="price" style={{ margin: "4px 0 0", fontSize: "1.2em", fontWeight: 800, color: priceColor, overflowWrap: "anywhere" }}>
                    {won(price)}
                    {unit}
                </p>
            )}
            <p role="status" aria-live="polite" style={{ margin: "10px 0 8px", overflowWrap: "anywhere" }}>
                {word ? `${word}: ` : ""}
                <strong>{curName}</strong>
            </p>
            <div role="group" aria-label={String(groupLabel || "").trim() || word || "종류 고르기"} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {list.map((v, i) => (
                    <button
                        key={i}
                        type="button"
                        aria-pressed={i === sel}
                        onClick={() => setPick(i)}
                        style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 44, minHeight: 44, maxWidth: "100%", padding: "6px 14px 6px 8px", border: `2px solid ${i === sel ? pickedColor : lineColor}`, borderRadius: 999, background: "transparent", color: "inherit", font: "inherit", fontSize: 15, fontWeight: i === sel ? 700 : 500, cursor: "pointer" }}
                    >
                        <span aria-hidden="true" style={{ flex: "none", width: 26, height: 26, borderRadius: "50%", background: v.swatch || "transparent", border: "1px solid #8A8F80" }} />
                        <span style={{ minWidth: 0, overflowWrap: "anywhere", textAlign: "left" }}>{String(v.name).trim()}</span>
                    </button>
                ))}
            </div>
            {onCanvas && list.some((v) => !v.image) && <div style={{ marginTop: 8, fontSize: 13 }}>사진이 없는 종류는 회색 판으로 보여요.</div>}
        </div>
    )
}

VariantPick.defaultProps = {
    title: "상품 이름",
    basePrice: 25000,
    unit: "원",
    variants: [
        { name: "올리브", swatch: "#6B7A3A", image: "", price: 0 },
        { name: "크림", swatch: "#F3EBD3", image: "", price: 0 },
        { name: "먹색", swatch: "#2B2B2B", image: "", price: 27000 },
    ],
    pickLabel: "색상",
    groupLabel: "색상 고르기",
    noImageText: "사진을 넣어 주세요",
    emptyText: "오른쪽 칸에 색이나 종류를 넣어 주세요.",
    ratio: "1/1",
    color: "#FFFFFF",
    textColor: "#24281C",
    priceColor: "#24281C",
    lineColor: "#C9CDBE",
    pickedColor: "#24281C",
    radius: 14,
}

addPropertyControls(VariantPick, {
    title: { type: ControlType.String, title: "상품 이름", defaultValue: "상품 이름", placeholder: "비우면 안 보임" },
    basePrice: { type: ControlType.Number, title: "기본 값", defaultValue: 25000, min: 0, step: 100, displayStepper: false, description: "종류마다 값을 비우면(0) 이 값이 보여요. 0이면 값을 안 보여요." },
    unit: { type: ControlType.String, title: "값 단위", defaultValue: "원" },
    variants: {
        type: ControlType.Array,
        title: "색·종류",
        maxCount: 20,
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", placeholder: "예: 올리브" },
                swatch: { type: ControlType.Color, title: "색 견본" },
                image: { type: ControlType.Image, title: "사진" },
                price: { type: ControlType.Number, title: "값", defaultValue: 0, min: 0, step: 100, description: "0이면 기본 값" },
            },
        },
        defaultValue: [
            { name: "올리브", swatch: "#6B7A3A", image: "", price: 0 },
            { name: "크림", swatch: "#F3EBD3", image: "", price: 0 },
            { name: "먹색", swatch: "#2B2B2B", image: "", price: 27000 },
        ],
    },
    pickLabel: { type: ControlType.String, title: "고른 것 앞 글", defaultValue: "색상", description: "\"색상: 올리브\"처럼 보여요." },
    groupLabel: { type: ControlType.String, title: "단추 묶음 이름", defaultValue: "색상 고르기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    noImageText: { type: ControlType.String, title: "사진 없을 때 글", defaultValue: "사진을 넣어 주세요" },
    emptyText: { type: ControlType.String, title: "종류가 없을 때 글", defaultValue: "오른쪽 칸에 색이나 종류를 넣어 주세요." },
    ratio: { type: ControlType.Enum, title: "사진 비율", options: ["1/1", "4/5", "4/3"], optionTitles: ["1:1", "4:5", "4:3"], defaultValue: "1/1", displaySegmentedControl: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    priceColor: { type: ControlType.Color, title: "값 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "단추 테두리", defaultValue: "#C9CDBE" },
    pickedColor: { type: ControlType.Color, title: "고른 단추 테두리", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
