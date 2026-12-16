// 후기 넘겨 보기 (LAYOUT BENCH 무료 플러그인) v1.0
// 가게가 직접 옮겨 적은 실제 후기를 카드로 한 장씩 넘겨 본다. 출처(어디서 받은 후기인지)를 적은 후기만 보인다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()

function Arrow({ left }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d={left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}
function Quote() {
    return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block", marginBottom: 6 }}>
            <path d="M10 6H6a2 2 0 0 0-2 2v4h4v1a3 3 0 0 1-3 3v2a5 5 0 0 0 5-5zm10 0h-4a2 2 0 0 0-2 2v4h4v1a3 3 0 0 1-3 3v2a5 5 0 0 0 5-5z" fill="currentColor" opacity="0.35" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ReviewSlide(props) {
    const { reviews, label, prevText, nextText, emptyText, font, color, textColor, cardColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const all = (reviews || []).map((r) => ({ text: clean(r && r.text), author: clean(r && r.author), source: clean(r && r.source), date: clean(r && r.date) }))
    // 지어낸 후기가 섞이지 않게, 글과 출처가 모두 있는 후기만 보여 준다.
    const shown = all.filter((r) => r.text && r.source)
    const hidden = all.filter((r) => r.text && !r.source).length
    const [index, setIndex] = useState(0)
    const touchX = useRef(null)
    const count = shown.length
    const at = count ? Math.min(index, count - 1) : 0
    useEffect(() => {
        if (index > 0 && index >= count) setIndex(Math.max(0, count - 1))
    }, [count, index])

    if (!count) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                {clean(emptyText) || "여기에 실제 후기를 넣어 주세요."}
                {hidden > 0 && <div style={{ marginTop: 6, fontSize: 13 }}>출처 칸이 빈 후기 {hidden}개는 보이지 않아요. 어디서 받은 후기인지 적어 주세요.</div>}
            </div>
        )
    }

    const go = (d) => setIndex((at + d + count) % count)
    const onKey = (e) => {
        if (count < 2) return
        if (e.key === "ArrowRight") {
            e.preventDefault()
            go(1)
        } else if (e.key === "ArrowLeft") {
            e.preventDefault()
            go(-1)
        }
    }
    const r = shown[at]
    const meta = [r.author, r.source, r.date].filter(Boolean)
    const nav = { flex: "none", width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, border: 0, borderRadius: Math.min(radius, 22), background: buttonColor, color: buttonTextColor, cursor: "pointer" } as const

    return (
        <section
            className="lbf-review"
            aria-roledescription="넘겨 보기"
            aria-label={clean(label) || "후기"}
            onKeyDown={onKey}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
                const from = touchX.current
                touchX.current = null
                if (from == null || count < 2) return
                const dx = e.changedTouches[0].clientX - from
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
            }}
            style={{ ...style, fontSize: 16, lineHeight: 1.6, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}
        >
            <style>{`.lbf-review button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <div aria-live="polite">
                <figure role="group" aria-roledescription="후기" aria-label={`${at + 1} / ${count}`} style={{ margin: 0, padding: 18, boxSizing: "border-box", minWidth: 0, background: cardColor, borderRadius: Math.min(radius, 20) }}>
                    <Quote />
                    <blockquote style={{ margin: 0, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{r.text}</blockquote>
                    <figcaption style={{ marginTop: 10, fontSize: "0.88em", overflowWrap: "anywhere" }}>{meta.join(" · ")}</figcaption>
                </figure>
            </div>
            {count > 1 && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 10 }}>
                    <button type="button" aria-label={clean(prevText) || "앞 후기"} onClick={() => go(-1)} style={nav}>
                        <Arrow left />
                    </button>
                    <span aria-hidden="true" style={{ fontSize: "0.9em", fontWeight: 600 }}>
                        {at + 1} / {count}
                    </span>
                    <button type="button" aria-label={clean(nextText) || "다음 후기"} onClick={() => go(1)} style={nav}>
                        <Arrow left={false} />
                    </button>
                </div>
            )}
            {onCanvas && hidden > 0 && <div style={{ marginTop: 8, fontSize: 13 }}>출처 칸이 빈 후기 {hidden}개는 게시한 화면에서 보이지 않아요.</div>}
        </section>
    )
}

ReviewSlide.defaultProps = {
    reviews: [],
    label: "손님 후기",
    prevText: "앞 후기",
    nextText: "다음 후기",
    emptyText: "여기에 실제 후기를 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFF4B8",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    radius: 14,
    padding: 14,
}

addPropertyControls(ReviewSlide, {
    reviews: {
        type: ControlType.Array,
        title: "후기",
        description: "손님이 실제로 남긴 후기만 옮겨 적어 주세요. '어디서' 칸을 비우면 보이지 않아요.",
        control: {
            type: ControlType.Object,
            controls: {
                text: { type: ControlType.String, title: "글", defaultValue: "", displayTextArea: true },
                author: { type: ControlType.String, title: "쓴 사람", defaultValue: "", placeholder: "예: 김*시 (가려 적기)" },
                source: { type: ControlType.String, title: "어디서", defaultValue: "", placeholder: "예: 네이버 지도 후기" },
                date: { type: ControlType.String, title: "날짜", defaultValue: "", placeholder: "2026-12-01" },
            },
        },
    },
    label: { type: ControlType.String, title: "읽어 주는 이름", defaultValue: "손님 후기", description: "화면 낭독기가 읽는 이 부품의 이름이에요." },
    prevText: { type: ControlType.String, title: "앞 버튼 이름", defaultValue: "앞 후기" },
    nextText: { type: ControlType.String, title: "다음 버튼 이름", defaultValue: "다음 후기" },
    emptyText: { type: ControlType.String, title: "후기가 없을 때 안내", defaultValue: "여기에 실제 후기를 넣어 주세요.", description: "편집 화면에서만 보여요. 게시한 화면에서는 후기가 없으면 아무것도 안 보여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFF4B8" },
    buttonColor: { type: ControlType.Color, title: "넘김 버튼 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "넘김 버튼 그림 색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
