// 별점 요약 (LAYOUT BENCH 무료 플러그인) v1.0
// 다른 곳(지도·예약 사이트 등)에서 받은 평균 별점과 후기 개수를 출처 링크와 함께 보여 준다. 출처 주소가 없으면 보이지 않는다.
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()
// http(s) 주소만 출처로 받는다.
const safeUrl = (s) => {
    const v = clean(s)
    return /^https?:\/\/[^\s]+\.[^\s]+/i.test(v) ? v : ""
}
const fill = (tpl, map) => Object.keys(map).reduce((t, k) => t.split(`{${k}}`).join(map[k]), String(tpl || ""))

// 별 다섯 개. 점수만큼 앞에서부터 채운다(그림일 뿐이고 글로도 점수를 적는다).
function Stars({ score, on, off, size }) {
    const v = Math.max(0, Math.min(5, Number(score) || 0)), whole = Math.floor(v)
    const id = "lbf-star-" + Math.round(v * 100)
    const width = whole * 26 + (v > whole ? 2.5 + (v - whole) * 19 : 0) // 다 찬 별 + 마지막 별의 일부
    const star = "M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"
    return (
        <svg width={size * 5 + 8} height={size} viewBox="0 0 128 24" aria-hidden="true" style={{ flex: "none", display: "block" }}>
            <defs>
                <clipPath id={id}>
                    <rect x="0" y="0" width={width} height="24" />
                </clipPath>
            </defs>
            {[off, on].map((c, n) => (
                <g key={n} fill={c} clipPath={n ? `url(#${id})` : undefined}>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <path key={i} d={star} transform={`translate(${i * 26} 0)`} />
                    ))}
                </g>
            ))}
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function RatingSummary(props) {
    const { score, count, sourceName, sourceUrl, checkedDate, scoreText, countText, linkText, checkedText, font, color, textColor, starColor, starEmptyColor, linkColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const s = Number(score)
    const n = Math.floor(Number(count))
    const url = safeUrl(sourceUrl)
    const goodScore = isFinite(s) && s > 0 && s <= 5
    const goodCount = isFinite(n) && n > 0
    const ready = url && goodScore && goodCount

    if (!ready) {
        if (!onCanvas) return null // 출처나 점수가 없으면 손님에게는 아무것도 보이지 않는다
        const need = []
        if (!url) need.push(clean(sourceUrl) ? "출처 주소는 https:// 로 시작해야 해요" : "출처 주소")
        if (!goodScore) need.push("점수(0보다 크고 5 이하)")
        if (!goodCount) need.push("후기 개수")
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                실제 별점을 옮겨 적어 주세요. 채울 칸: {need.join(", ")}. 다 채워야 게시한 화면에 보여요.
            </div>
        )
    }

    const shownScore = (Math.round(s * 10) / 10).toFixed(1)
    const name = clean(sourceName) || "출처"
    const date = clean(checkedDate)
    return (
        <div className="lbf-rating" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-rating a:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px" }}>
                <span style={{ fontSize: "2em", fontWeight: 800, lineHeight: 1.1 }} aria-hidden="true">
                    {shownScore}
                </span>
                <Stars score={s} on={starColor} off={starEmptyColor} size={22} />
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{fill(scoreText, { 점수: shownScore })} </span>
                    {fill(countText, { 개수: n.toLocaleString("ko-KR") })}
                </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0 12px", marginTop: 4, fontSize: "0.92em" }}>
                <a href={url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: linkColor, fontWeight: 600, textDecoration: "underline", overflowWrap: "anywhere" }}>
                    {fill(linkText, { 출처: name })}
                </a>
                {date && <span style={{ overflowWrap: "anywhere" }}>{fill(checkedText, { 날짜: date })}</span>}
            </div>
        </div>
    )
}

RatingSummary.defaultProps = {
    score: 0,
    count: 0,
    sourceName: "",
    sourceUrl: "",
    checkedDate: "",
    scoreText: "5점 만점에 {점수}점",
    countText: "후기 {개수}개",
    linkText: "{출처}에서 보기",
    checkedText: "{날짜} 확인",
    color: "#FFFFFF",
    textColor: "#24281C",
    starColor: "#9A6700",
    starEmptyColor: "#E3E6DA",
    linkColor: "#24281C",
    radius: 14,
    padding: 14,
}

addPropertyControls(RatingSummary, {
    score: { type: ControlType.Number, title: "평균 점수", defaultValue: 0, min: 0, max: 5, step: 0.1, displayStepper: true, description: "다른 사이트에 실제로 나온 점수를 옮겨 적어요." },
    count: { type: ControlType.Number, title: "후기 개수", defaultValue: 0, min: 0, step: 1 },
    sourceName: { type: ControlType.String, title: "출처 이름", defaultValue: "", placeholder: "예: 네이버 지도" },
    sourceUrl: { type: ControlType.String, title: "출처 주소", defaultValue: "", placeholder: "https://", description: "점수를 본 페이지 주소. 비우면 이 부품은 보이지 않아요." },
    checkedDate: { type: ControlType.String, title: "확인한 날짜", defaultValue: "", placeholder: "2026-12-01" },
    scoreText: { type: ControlType.String, title: "점수 읽어 주는 글", defaultValue: "5점 만점에 {점수}점", description: "화면 낭독기가 읽어요." },
    countText: { type: ControlType.String, title: "개수 글", defaultValue: "후기 {개수}개" },
    linkText: { type: ControlType.String, title: "링크 글", defaultValue: "{출처}에서 보기" },
    checkedText: { type: ControlType.String, title: "확인 날짜 글", defaultValue: "{날짜} 확인" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    starColor: { type: ControlType.Color, title: "별 색", defaultValue: "#9A6700" },
    starEmptyColor: { type: ControlType.Color, title: "빈 별 색", defaultValue: "#E3E6DA" },
    linkColor: { type: ControlType.Color, title: "링크 색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
