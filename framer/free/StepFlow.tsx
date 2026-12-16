// 만드는 과정 (LAYOUT BENCH 무료 플러그인) v1.0
// 일하는 순서를 1, 2, 3 단계 카드로 보여 준다. 단계가 3개든 8개든 화면 폭에 맞춰 줄을 바꿔 놓인다.
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()
const imgSrc = (v) => (v && typeof v === "object" ? clean(v.src) : clean(v))
const imgAlt = (v) => (v && typeof v === "object" ? clean(v.alt) : "")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 720
 */
export default function StepFlow(props) {
    const { steps, label, daysText, cardWidth, emptyText, font, color, textColor, cardColor, badgeColor, badgeTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (steps || [])
        .map((st) => ({ title: clean(st && st.title), text: clean(st && st.text), days: clean(st && st.days), src: imgSrc(st && st.image), alt: imgAlt(st && st.image) }))
        .filter((st) => st.title || st.text)

    if (!list.length) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                {clean(emptyText) || "오른쪽 칸에 단계 제목과 글을 넣어 주세요."}
            </div>
        )
    }

    // 카드 최소 폭만 정하고 몇 칸으로 놓을지는 화면 폭이 정한다. 폰에서는 한 칸, 넓으면 여러 칸.
    const w = Number(cardWidth) >= 120 ? Number(cardWidth) : 200
    const tpl = clean(daysText) || "걸리는 날: {날}"
    return (
        <div style={{ ...style, fontSize: 16, lineHeight: 1.55, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <ol aria-label={clean(label) || "일하는 순서"} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${w}px), 1fr))`, gap: 12 }}>
                {list.map((st, i) => (
                    <li key={i} style={{ position: "relative", display: "flex", flexDirection: "column", gap: 6, minWidth: 0, padding: 16, boxSizing: "border-box", background: cardColor, borderRadius: Math.min(radius, 16), overflowWrap: "anywhere" }}>
                        <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: "50%", background: badgeColor, color: badgeTextColor, fontWeight: 800, flex: "none" }}>
                            {i + 1}
                        </span>
                        {st.src && <img src={st.src} alt={st.alt || st.title} loading="lazy" style={{ display: "block", width: "100%", height: "auto", borderRadius: Math.min(radius, 10) }} />}
                        <h3 style={{ margin: 0, fontSize: "1.05em", lineHeight: 1.4, fontWeight: 700 }}>
                            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{`${i + 1}단계 `}</span>
                            {st.title}
                        </h3>
                        {st.text && <p style={{ margin: 0, whiteSpace: "pre-line" }}>{st.text}</p>}
                        {st.days && <p style={{ margin: "auto 0 0", paddingTop: 4, fontSize: "0.88em", fontWeight: 600 }}>{tpl.split("{날}").join(st.days)}</p>}
                    </li>
                ))}
            </ol>
        </div>
    )
}

StepFlow.defaultProps = {
    steps: [
        { title: "상담", text: "원하는 것을 듣고 함께 정해요.", days: "1일" },
        { title: "만들기", text: "정한 대로 만들고 중간에 보여 드려요.", days: "3~5일" },
        { title: "전달", text: "확인을 받고 마무리해 드려요.", days: "1일" },
    ],
    label: "일하는 순서",
    daysText: "걸리는 날: {날}",
    cardWidth: 200,
    emptyText: "오른쪽 칸에 단계 제목과 글을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFF4B8",
    badgeColor: "#24281C",
    badgeTextColor: "#FFFFFF",
    radius: 14,
    padding: 14,
}

addPropertyControls(StepFlow, {
    steps: {
        type: ControlType.Array,
        title: "단계",
        description: "적은 차례대로 1, 2, 3… 번호가 붙어요.",
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "단계 제목", defaultValue: "" },
                text: { type: ControlType.String, title: "글", defaultValue: "", displayTextArea: true },
                image: { type: ControlType.ResponsiveImage, title: "그림" },
                days: { type: ControlType.String, title: "걸리는 날", defaultValue: "", placeholder: "예: 2~3일 (없으면 비움)" },
            },
        },
    },
    label: { type: ControlType.String, title: "읽어 주는 이름", defaultValue: "일하는 순서" },
    daysText: { type: ControlType.String, title: "걸리는 날 글", defaultValue: "걸리는 날: {날}", description: "{날} 자리에 각 단계의 걸리는 날이 들어가요." },
    cardWidth: { type: ControlType.Number, title: "카드 최소 폭", defaultValue: 200, min: 120, max: 400, step: 10, description: "화면이 이 폭보다 좁으면 한 줄에 하나씩 놓여요." },
    emptyText: { type: ControlType.String, title: "비었을 때 안내", defaultValue: "오른쪽 칸에 단계 제목과 글을 넣어 주세요.", description: "편집 화면에서만 보여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFF4B8" },
    badgeColor: { type: ControlType.Color, title: "번호 바탕색", defaultValue: "#24281C" },
    badgeTextColor: { type: ControlType.Color, title: "번호 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
