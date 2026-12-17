// 상품 견주기 표 (LAYOUT BENCH 무료 플러그인) v1.0
// 두세 상품을 항목별로 나란히 견줘 본다. 폭이 좁은 폰에서는 상품을 하나씩 골라 보게 바뀌어 옆으로 넘치지 않는다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const WIDE = 560 // 이 폭부터 표로 나란히 보인다

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function CompareTable(props) {
    const { name1, name2, name3, rows, itemHeader, pickLabel, emptyCell, emptyText, font, color, textColor, lineColor, headColor, headTextColor, pickColor, pickTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const box = useRef(null)
    const tabs = useRef([])
    const [width, setWidth] = useState(0) // 처음에는 좁은 모양(폰)으로 그리고, 손님 화면 폭을 잰 뒤 넓으면 표로 바꾼다
    const [pick, setPick] = useState(0)
    const uid = useId().replace(/:/g, "")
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

    const products = [name1, name2, name3].map((s, i) => ({ i: i + 1, name: String(s || "").trim() })).filter((p) => p.name)
    const items = (rows || []).filter((r) => r && String(r.label || "").trim())
    const sel = Math.min(pick, Math.max(0, products.length - 1))
    const val = (r, i) => String(r["v" + i] || "").trim() || emptyCell || "—"
    const wide = width >= WIDE
    const cell = { padding: "10px 12px", borderBottom: `1px solid ${lineColor}`, textAlign: "left" as const, verticalAlign: "top" as const, overflowWrap: "anywhere" as const, minWidth: 0 }
    const choose = (k) => {
        setPick(k)
        const b = tabs.current[k]
        if (b && b.focus) b.focus()
    }
    const tabKey = (e) => {
        const n = products.length
        const k = { ArrowRight: (sel + 1) % n, ArrowDown: (sel + 1) % n, ArrowLeft: (sel - 1 + n) % n, ArrowUp: (sel - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
        if (k === undefined) return
        e.preventDefault()
        choose(k)
    }

    let body
    if (!products.length || !items.length) {
        body = <p style={{ margin: 0, padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, color: "#24281C", background: "#FFFFFF" }}>{String(emptyText || "").trim() || "오른쪽 칸에 상품 이름과 항목을 넣어 주세요."}</p>
    } else if (wide) {
        body = (
            <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse" }}>
                <thead>
                    <tr style={{ background: headColor, color: headTextColor }}>
                        <th scope="col" style={{ ...cell, fontWeight: 700 }}>
                            {itemHeader}
                        </th>
                        {products.map((p) => (
                            <th key={p.i} scope="col" style={{ ...cell, fontWeight: 700 }}>
                                {p.name}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {items.map((r, k) => (
                        <tr key={k}>
                            <th scope="row" style={{ ...cell, fontWeight: 600 }}>
                                {String(r.label).trim()}
                            </th>
                            {products.map((p) => (
                                <td key={p.i} style={cell}>
                                    {val(r, p.i)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        )
    } else {
        const p = products[sel]
        body = (
            <>
                <div role="tablist" aria-label={String(pickLabel || "").trim() || "상품 고르기"} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                    {products.map((q, k) => (
                        <button
                            key={q.i}
                            ref={(el) => {
                                tabs.current[k] = el
                            }}
                            type="button"
                            role="tab"
                            id={`${uid}-tab-${q.i}`}
                            aria-selected={k === sel}
                            aria-controls={`${uid}-panel`}
                            tabIndex={k === sel ? 0 : -1}
                            onClick={() => setPick(k)}
                            onKeyDown={tabKey}
                            style={{ flex: "1 1 auto", minWidth: 44, minHeight: 44, maxWidth: "100%", padding: "8px 14px", border: `2px solid ${k === sel ? pickColor : lineColor}`, borderRadius: Math.min(radius, 999), background: k === sel ? pickColor : "transparent", color: k === sel ? pickTextColor : "inherit", font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" }}
                        >
                            {q.name}
                        </button>
                    ))}
                </div>
                <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${p.i}`}>
                <dl style={{ margin: 0 }}>
                    {items.map((r, k) => (
                        <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)", gap: 12, padding: "10px 4px", borderBottom: `1px solid ${lineColor}` }}>
                            <dt style={{ fontWeight: 600, minWidth: 0, overflowWrap: "anywhere" }}>{String(r.label).trim()}</dt>
                            <dd style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>{val(r, p.i)}</dd>
                        </div>
                    ))}
                </dl>
                </div>
            </>
        )
    }

    return (
        <div ref={box} className="lbf-cmp" data-mode={wide ? "table" : "pick"} style={{ ...style, fontSize: 15, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, maxWidth: "100%", overflow: "hidden", background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-cmp button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {body}
            {onCanvas && products.length > 0 && items.some((r) => products.some((p) => !String(r["v" + p.i] || "").trim())) && (
                <div style={{ marginTop: 8, fontSize: 13 }}>빈 칸은 "{emptyCell || "—"}"로 보여요.</div>
            )}
        </div>
    )
}

CompareTable.defaultProps = {
    name1: "기본형",
    name2: "표준형",
    name3: "고급형",
    rows: [
        { label: "크기", v1: "작음", v2: "보통", v3: "큼" },
        { label: "무게", v1: "1kg", v2: "1.5kg", v3: "2kg" },
        { label: "색", v1: "1가지", v2: "3가지", v3: "5가지" },
    ],
    itemHeader: "항목",
    pickLabel: "볼 상품 고르기",
    emptyCell: "—",
    emptyText: "오른쪽 칸에 상품 이름과 항목을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    headColor: "#FFF4B8",
    headTextColor: "#24281C",
    pickColor: "#24281C",
    pickTextColor: "#FFFFFF",
    radius: 12,
}

const name = (title, v) => ({ type: ControlType.String as const, title, defaultValue: v, placeholder: "비우면 이 상품은 안 보임" })
const value = (title) => ({ type: ControlType.String as const, title })
addPropertyControls(CompareTable, {
    name1: name("상품 1 이름", "기본형"),
    name2: name("상품 2 이름", "표준형"),
    name3: name("상품 3 이름", "고급형"),
    rows: {
        type: ControlType.Array,
        title: "항목",
        maxCount: 30,
        control: {
            type: ControlType.Object,
            controls: { label: { type: ControlType.String, title: "항목 이름" }, v1: value("상품 1 값"), v2: value("상품 2 값"), v3: value("상품 3 값") },
        },
        defaultValue: [
            { label: "크기", v1: "작음", v2: "보통", v3: "큼" },
            { label: "무게", v1: "1kg", v2: "1.5kg", v3: "2kg" },
            { label: "색", v1: "1가지", v2: "3가지", v3: "5가지" },
        ],
    },
    itemHeader: { type: ControlType.String, title: "첫 칸 제목", defaultValue: "항목" },
    pickLabel: { type: ControlType.String, title: "고르기 단추 묶음 이름", defaultValue: "볼 상품 고르기", description: "폰에서 상품을 고르는 단추들을 화면 읽기 프로그램이 이렇게 읽어 줘요." },
    emptyCell: { type: ControlType.String, title: "빈 칸 표시", defaultValue: "—" },
    emptyText: { type: ControlType.String, title: "내용이 없을 때 글", defaultValue: "오른쪽 칸에 상품 이름과 항목을 넣어 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    headColor: { type: ControlType.Color, title: "제목 줄 색", defaultValue: "#FFF4B8" },
    headTextColor: { type: ControlType.Color, title: "제목 줄 글자색", defaultValue: "#24281C" },
    pickColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#24281C" },
    pickTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 12, min: 0, max: 40 },
})
