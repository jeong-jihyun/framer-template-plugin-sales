// 크기표 (LAYOUT BENCH 무료 플러그인) v1.0
// 키·몸무게가 아니라 옷이나 물건을 실제로 잰 치수로 견주는 표. 모든 칸에 cm가 붙고, 폰에서는 크기마다 한 장씩 보인다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KEYS = [1, 2, 3, 4, 5]
// 숫자만 적은 칸에는 단위를 붙인다. "48~50", "48.5"도 숫자로 본다. 이미 단위를 적었으면 그대로 둔다.
function withUnit(raw, unit) {
    const s = String(raw || "").trim()
    if (!s) return ""
    if (/^[\d.,\s~-]+$/.test(s)) return s.replace(/\s+/g, "") + unit
    return s
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function SizeGuide(props) {
    const { title, unit, unitNote, sizes, sizeHeader, howTo, howImage, howAlt, note, emptyCell, emptyText, font, color, textColor, lineColor, headColor, headTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const box = useRef(null)
    const [width, setWidth] = useState(0) // 처음에는 폰 모양(카드)으로 그리고, 화면 폭을 잰 뒤 넓으면 표로 바꾼다
    useEffect(() => {
        const el = box.current
        if (!el) return
        const measure = () => setWidth(el.clientWidth || 0)
        measure()
        if (typeof ResizeObserver !== "undefined") {
            const ro = new ResizeObserver(measure)
            ro.observe(el)
            return () => ro.disconnect()
        }
        window.addEventListener("resize", measure)
        return () => window.removeEventListener("resize", measure)
    }, [])

    const u = String(unit || "").trim() || "cm"
    const cols = KEYS.map((k) => ({ k, label: String(props["m" + k] || "").trim() })).filter((c) => c.label)
    const real = (sizes || []).filter((r) => r && String(r.name || "").trim())
    // 처음 값은 비어 있다. 지어낸 치수가 손님에게 보이지 않게, 예시는 편집 화면에서만 보여 준다.
    const sample = onCanvas && !real.length && cols.length > 0
    const rows = sample ? EXAMPLE : real
    const wide = width >= 120 + cols.length * 96
    const cellText = (r, k) => withUnit(r["v" + k], u) || emptyCell || "—"
    const heading = String(title || "").trim()
    const unitLine = String(unitNote || "").replace("{단위}", u).trim()
    const cell = { padding: "10px 8px", borderBottom: `1px solid ${lineColor}`, textAlign: "center" as const, overflowWrap: "anywhere" as const, minWidth: 0 }
    const odd = cols.length && rows.some((r) => cols.some((c) => { const s = String(r["v" + c.k] || "").trim(); return s && !/^[\d.,\s~-]+$/.test(s) && !s.endsWith(u) }))

    let body
    if (!cols.length || !rows.length) {
        body = <p style={{ margin: 0, padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C" }}>{String(emptyText || "").trim() || "오른쪽 칸에 잴 곳과 크기별 치수를 넣어 주세요."}</p>
    } else if (wide) {
        body = (
            <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse" }}>
                {unitLine && <caption style={{ captionSide: "top", textAlign: "left", padding: "0 0 8px", fontSize: "0.9em" }}>{unitLine}</caption>}
                <thead>
                    <tr style={{ background: headColor, color: headTextColor }}>
                        <th scope="col" style={{ ...cell, fontWeight: 700 }}>{sizeHeader}</th>
                        {cols.map((c) => (
                            <th key={c.k} scope="col" style={{ ...cell, fontWeight: 700 }}>
                                {c.label} ({u})
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={i}>
                            <th scope="row" style={{ ...cell, fontWeight: 700 }}>{String(r.name).trim()}</th>
                            {cols.map((c) => (
                                <td key={c.k} data-part="value" style={cell}>
                                    {cellText(r, c.k)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        )
    } else {
        body = (
            <>
                {unitLine && <p style={{ margin: "0 0 8px", fontSize: "0.9em" }}>{unitLine}</p>}
                <div style={{ display: "grid", gap: 10 }}>
                    {rows.map((r, i) => (
                        <section key={i} aria-label={`${sizeHeader ? sizeHeader + " " : ""}${String(r.name).trim()}`} style={{ border: `1px solid ${lineColor}`, borderRadius: radius, overflow: "hidden" }}>
                            <div style={{ padding: "8px 12px", background: headColor, color: headTextColor, fontWeight: 700, overflowWrap: "anywhere" }}>{String(r.name).trim()}</div>
                            <dl style={{ margin: 0, padding: "0 12px" }}>
                                {cols.map((c, j) => (
                                    <div key={c.k} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "4px 12px", padding: "8px 0", borderTop: j ? `1px solid ${lineColor}` : 0 }}>
                                        <dt style={{ minWidth: 0, overflowWrap: "anywhere" }}>{c.label}</dt>
                                        <dd data-part="value" style={{ margin: 0, minWidth: 0, fontWeight: 700, overflowWrap: "anywhere" }}>
                                            {cellText(r, c.k)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </>
        )
    }

    if (!onCanvas && (!cols.length || !rows.length)) return null // 치수가 없으면 손님 화면에는 그리지 않는다
    return (
        <div ref={box} className="lbf-size" data-mode={wide ? "table" : "cards"} style={{ ...style, fontSize: 15, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, maxWidth: "100%", overflow: "hidden", background: color, color: textColor, borderRadius: radius }}>
            {heading && <h3 style={{ margin: "0 0 10px", fontSize: "1.1em", overflowWrap: "anywhere" }}>{heading}</h3>}
            {body}
            {(String(howTo || "").trim() || howImage) && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start", marginTop: 14 }}>
                    {howImage && <img src={howImage} alt={String(howAlt || "").trim() || "재는 법 그림"} style={{ flex: "0 1 200px", maxWidth: "100%", minWidth: 0, height: "auto", borderRadius: Math.min(radius, 12), display: "block" }} />}
                    {String(howTo || "").trim() && <p style={{ flex: "1 1 200px", minWidth: 0, margin: 0, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{String(howTo).trim()}</p>}
                </div>
            )}
            {String(note || "").trim() && <p style={{ margin: "10px 0 0", fontSize: "0.9em", overflowWrap: "anywhere" }}>{String(note).trim()}</p>}
            {sample ? <div style={{ marginTop: 8, fontSize: 13 }}>예시 치수예요. 편집 화면에서만 보이고, 손님 화면에는 '크기별 치수'를 넣어야 보여요.</div> : null}
            {onCanvas && odd ? <div style={{ marginTop: 8, fontSize: 13 }}>치수 칸에는 48처럼 숫자만 적어 주세요. 단위({u})는 저절로 붙어요.</div> : null}
        </div>
    )
}

// 편집 화면에서만 보이는 모양 예시(실제 치수가 아님)
const EXAMPLE = [
    { name: "S", v1: "48", v2: "42", v3: "66", v4: "60", v5: "" },
    { name: "M", v1: "51", v2: "44", v3: "69", v4: "61", v5: "" },
    { name: "L", v1: "54", v2: "46", v3: "72", v4: "62", v5: "" },
]
SizeGuide.defaultProps = {
    title: "크기표",
    unit: "cm",
    unitNote: "모든 치수의 단위는 {단위}예요.",
    m1: "가슴 단면",
    m2: "어깨 너비",
    m3: "총 길이",
    m4: "소매 길이",
    m5: "",
    sizes: [],
    sizeHeader: "크기",
    howTo: "옷을 평평하게 펼쳐 놓고 잰 길이예요. 단면은 겨드랑이 아래 한쪽 끝에서 다른 쪽 끝까지예요.",
    howImage: "",
    howAlt: "재는 법 그림",
    note: "재는 방법에 따라 조금 다를 수 있어요.",
    emptyCell: "—",
    emptyText: "오른쪽 칸에 잴 곳과 크기별 치수를 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    headColor: "#FFF4B8",
    headTextColor: "#24281C",
    radius: 12,
}

const measure = (n, v) => ({ type: ControlType.String as const, title: `잴 곳 ${n}`, defaultValue: v, placeholder: "예: 가슴 단면 (비우면 안 보임)" })
const num = (n) => ({ type: ControlType.String as const, title: `잴 곳 ${n} 치수`, placeholder: "숫자만, 예: 48" })
addPropertyControls(SizeGuide, {
    title: { type: ControlType.String, title: "제목", defaultValue: "크기표", placeholder: "비우면 안 보임" },
    unit: { type: ControlType.String, title: "단위", defaultValue: "cm", description: "숫자 칸마다 저절로 붙어요. 비우면 cm." },
    unitNote: { type: ControlType.String, title: "단위 안내 글", defaultValue: "모든 치수의 단위는 {단위}예요.", description: "{단위} 자리에 단위가 들어가요." },
    m1: measure(1, "가슴 단면"),
    m2: measure(2, "어깨 너비"),
    m3: measure(3, "총 길이"),
    m4: measure(4, "소매 길이"),
    m5: measure(5, ""),
    sizes: {
        type: ControlType.Array,
        title: "크기별 치수",
        maxCount: 20,
        control: {
            type: ControlType.Object,
            controls: { name: { type: ControlType.String, title: "크기 이름", placeholder: "예: M, 95, 260" }, v1: num(1), v2: num(2), v3: num(3), v4: num(4), v5: num(5) },
        },
        defaultValue: [],
    },
    sizeHeader: { type: ControlType.String, title: "첫 칸 제목", defaultValue: "크기" },
    howTo: { type: ControlType.String, title: "재는 법", defaultValue: "옷을 평평하게 펼쳐 놓고 잰 길이예요. 단면은 겨드랑이 아래 한쪽 끝에서 다른 쪽 끝까지예요.", displayTextArea: true },
    howImage: { type: ControlType.Image, title: "재는 법 그림" },
    howAlt: { type: ControlType.String, title: "그림 설명", defaultValue: "재는 법 그림", description: "그림을 못 보는 손님에게 읽어 주는 글이에요." },
    note: { type: ControlType.String, title: "아래 안내", defaultValue: "재는 방법에 따라 조금 다를 수 있어요.", displayTextArea: true },
    emptyCell: { type: ControlType.String, title: "빈 칸 표시", defaultValue: "—" },
    emptyText: { type: ControlType.String, title: "내용이 없을 때 글", defaultValue: "오른쪽 칸에 잴 곳과 크기별 치수를 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    headColor: { type: ControlType.Color, title: "제목 줄 색", defaultValue: "#FFF4B8" },
    headTextColor: { type: ControlType.Color, title: "제목 줄 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 12, min: 0, max: 40 },
})
