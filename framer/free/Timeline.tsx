// 연혁 (LAYOUT BENCH 무료 플러그인) v1.0
// 해마다 있었던 일을 위에서 아래로 한 줄로 보여 준다. 폰에서도 PC에서도 같은 순서로 읽힌다.
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()
const imgSrc = (v) => (v && typeof v === "object" ? clean(v.src) : clean(v))
const imgAlt = (v) => (v && typeof v === "object" ? clean(v.alt) : "")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 480
 */
export default function Timeline(props) {
    const { items, label, emptyText, font, color, textColor, yearColor, lineColor, dotColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (items || [])
        .map((it) => ({ year: clean(it && it.year), title: clean(it && it.title), text: clean(it && it.text), src: imgSrc(it && it.image), alt: imgAlt(it && it.image) }))
        .filter((it) => it.year || it.title || it.text)

    if (!list.length) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                {clean(emptyText) || "오른쪽 칸에 연도와 있었던 일을 넣어 주세요."}
            </div>
        )
    }

    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.6, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            {/* 왼쪽 세로줄 하나에 모든 일을 차례로 단다. 좌우로 엇갈리게 두지 않아 좁은 화면에서도 위에서 아래로 한 줄로 읽힌다. */}
            <ol aria-label={clean(label) || "연혁"} style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {list.map((it, i) => (
                    <li key={i} style={{ position: "relative", display: "block", minWidth: 0, paddingLeft: 28, paddingBottom: i === list.length - 1 ? 0 : 24, boxSizing: "border-box" }}>
                        {i < list.length - 1 && <span aria-hidden="true" style={{ position: "absolute", left: 5, top: 12, bottom: -6, width: 2, background: lineColor }} />}
                        <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 6, width: 12, height: 12, borderRadius: "50%", background: dotColor, boxSizing: "border-box" }} />
                        {it.year && <div style={{ fontWeight: 800, color: yearColor, overflowWrap: "anywhere" }}>{it.year}</div>}
                        {it.title && <h3 style={{ margin: "2px 0 0", fontSize: "1.08em", lineHeight: 1.4, fontWeight: 700, overflowWrap: "anywhere" }}>{it.title}</h3>}
                        {it.text && <p style={{ margin: "4px 0 0", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{it.text}</p>}
                        {it.src && <img src={it.src} alt={it.alt || it.title} loading="lazy" style={{ display: "block", marginTop: 10, width: "100%", maxWidth: 420, height: "auto", borderRadius: Math.min(radius, 12) }} />}
                    </li>
                ))}
            </ol>
        </div>
    )
}

Timeline.defaultProps = {
    items: [
        { year: "2020", title: "가게 문을 열었어요", text: "예시 글이에요. 실제 연혁으로 바꿔 주세요." },
        { year: "2023", title: "두 번째 일을 적어요", text: "예시 글이에요. 실제 연혁으로 바꿔 주세요." },
        { year: "2026", title: "세 번째 일을 적어요", text: "예시 글이에요. 실제 연혁으로 바꿔 주세요." },
    ],
    label: "연혁",
    emptyText: "오른쪽 칸에 연도와 있었던 일을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    yearColor: "#2E6B1F",
    lineColor: "#E3E6DA",
    dotColor: "#2E8B3A",
    radius: 14,
    padding: 14,
}

addPropertyControls(Timeline, {
    items: {
        type: ControlType.Array,
        title: "연혁",
        description: "위에서부터 적은 차례대로 보여요.",
        control: {
            type: ControlType.Object,
            controls: {
                year: { type: ControlType.String, title: "연도", defaultValue: "", placeholder: "2026 또는 2026.03" },
                title: { type: ControlType.String, title: "제목", defaultValue: "" },
                text: { type: ControlType.String, title: "글", defaultValue: "", displayTextArea: true },
                image: { type: ControlType.ResponsiveImage, title: "그림" },
            },
        },
    },
    label: { type: ControlType.String, title: "읽어 주는 이름", defaultValue: "연혁" },
    emptyText: { type: ControlType.String, title: "비었을 때 안내", defaultValue: "오른쪽 칸에 연도와 있었던 일을 넣어 주세요.", description: "편집 화면에서만 보여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    yearColor: { type: ControlType.Color, title: "연도 색", defaultValue: "#2E6B1F" },
    lineColor: { type: ControlType.Color, title: "세로줄 색", defaultValue: "#E3E6DA" },
    dotColor: { type: ControlType.Color, title: "점 색", defaultValue: "#2E8B3A" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
