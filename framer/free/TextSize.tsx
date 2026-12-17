// 글자 크게 (LAYOUT BENCH 무료 플러그인) v1.0
// 보통·크게·아주 크게 단추로 사이트 전체의 글자 크기를 바꾼다. 고른 크기는 그 손님의 브라우저에 기억된다.
/*
 * 사이트 전체 적용 방법 (등록 자료의 '알아 둘 점'을 줄이며 옮긴 자세한 설명)
 * - 이 부품을 사이트 한 곳(머리 메뉴나 바닥글 같은 공통 부품 안)에 놓으면 모든 페이지에 적용됩니다.
 * - 누르면 페이지 맨 바깥(html)에 표시를 붙이고, Framer 글 상자(.framer-text)의 글자 크기를 '원래 크기 × 배율'로 바꾸는 스타일을 넣습니다.
 * - 그래서 Framer에서 글 상자(Text)로 만든 글만 커지고, 그림 안의 글자·코드 부품 안의 글자(이 부품 자신은 함께 커짐)·버튼 부품의 고정 글자는 그대로일 수 있습니다.
 * - 글 상자의 높이가 고정(Fixed)이면 커진 글이 잘리므로 높이를 '맞춤(Fit)'으로 두세요.
 * - 줄 수가 늘면 페이지가 길어집니다.
 * - 이 방식은 Framer 글 상자가 글자 크기를 --framer-font-size 값으로 정하는 것에 기대므로, Framer가 이 구조를 바꾸면 고쳐야 할 수 있습니다.
 * - 편집 화면에서는 페이지를 건드리지 않고 단추 모양만 바뀝니다.
 * - 저장이 막힌 브라우저에서는 이번 방문 동안만 적용됩니다.
 */
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const STORE = "lb-text-size"
const EVENT = "lb-text-size" // 한 페이지에 단추가 여러 개여도 같은 상태를 보이게 한다
const STYLE_ID = "lb-text-size-style"
const LEVELS = ["normal", "large", "xlarge"]
const MAX_SCALE = 1.6
const clampScale = (v, fallback) => {
    const n = Number(v)
    return n >= 1 ? Math.min(MAX_SCALE, n) : fallback
}
// Framer 글 상자(.framer-text)는 글자 크기를 --framer-font-size 값으로 정한다. 그 값에 배율을 곱하고,
// 커진 글이 옆으로 넘치지 않게 긴 낱말도 줄을 바꾸게 한다. 겹친 글 상자도 배율이 두 번 곱해지지 않는다.
const GLOBAL_CSS = `html[data-lb-text-size] .framer-text{font-size:calc(var(--framer-font-size, 16px) * var(--lb-text-scale, 1))!important;overflow-wrap:anywhere}
html[data-lb-text-size] img,html[data-lb-text-size] video{max-width:100%}`

function applyToPage(level, scale) {
    const root = document.documentElement
    let tag = document.getElementById(STYLE_ID)
    if (!tag) {
        tag = document.createElement("style")
        tag.id = STYLE_ID
        tag.textContent = GLOBAL_CSS
        document.head.appendChild(tag)
    }
    if (level === "normal") {
        root.removeAttribute("data-lb-text-size")
        root.style.removeProperty("--lb-text-scale")
        root.style.removeProperty("--framer-font-size-scale")
        root.style.removeProperty("font-size")
    } else {
        root.setAttribute("data-lb-text-size", level)
        root.style.setProperty("--lb-text-scale", String(scale))
        root.style.setProperty("--framer-font-size-scale", String(scale))
        root.style.fontSize = Math.round(scale * 1000) / 10 + "%" // rem으로 적은 글도 함께 커진다
    }
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 320
 */
export default function TextSize(props) {
    const { title, normalText, largeText, xlargeText, largeScale, xlargeScale, font, color, textColor, activeColor, activeTextColor, lineColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [level, setLevel] = useState("normal")
    const scales = { normal: 1, large: clampScale(largeScale, 1.15), xlarge: clampScale(xlargeScale, 1.3) }
    const names = { normal: normalText || "보통", large: largeText || "크게", xlarge: xlargeText || "아주 크게" }

    // 기억해 둔 크기를 읽어 페이지에 다시 적용한다. 편집 화면에서는 페이지를 건드리지 않는다.
    useEffect(() => {
        if (onCanvas) return
        let saved = "normal"
        try {
            const v = window.localStorage.getItem(STORE)
            if (LEVELS.includes(v)) saved = v
        } catch (e) {} // 저장이 막혀도 이번 방문 동안은 바꿀 수 있다
        setLevel(saved)
        applyToPage(saved, scales[saved])
        const sync = (e) => {
            const v = e && e.detail
            if (LEVELS.includes(v)) setLevel(v)
        }
        window.addEventListener(EVENT, sync)
        return () => window.removeEventListener(EVENT, sync)
    }, [onCanvas, scales.large, scales.xlarge])

    const choose = (v) => {
        setLevel(v)
        if (onCanvas) return
        applyToPage(v, scales[v])
        try {
            window.localStorage.setItem(STORE, v)
        } catch (e) {}
        try {
            window.dispatchEvent(new CustomEvent(EVENT, { detail: v }))
        } catch (e) {}
    }
    const own = scales[level] // 이 부품 글자도 함께 커진다
    const base = parseFloat(font && font.fontSize) || 15

    return (
        <div
            className="lbf-tsize"
            role="group"
            aria-label={title || "글자 크기"}
            style={{ ...style, lineHeight: 1.4, ...font, fontSize: Math.round(base * own * 10) / 10, width: "100%", boxSizing: "border-box", minWidth: 0, background: color, color: textColor, borderRadius: radius, padding: 8 }}
        >
            <style>{`.lbf-tsize button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {title ? <div style={{ fontWeight: 700, padding: "2px 4px 6px", overflowWrap: "anywhere" }}>{title}</div> : null}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, minWidth: 0 }}>
                {LEVELS.map((v) => {
                    const on = level === v
                    return (
                        <button
                            key={v}
                            type="button"
                            aria-pressed={on}
                            onClick={() => choose(v)}
                            style={{
                                flex: "1 1 auto",
                                minWidth: 44,
                                minHeight: 44,
                                maxWidth: "100%",
                                boxSizing: "border-box",
                                padding: "6px 12px",
                                border: `2px solid ${on ? textColor : lineColor}`,
                                borderRadius: Math.max(0, radius - 4),
                                background: on ? activeColor : "transparent",
                                color: on ? activeTextColor : textColor,
                                font: "inherit",
                                fontWeight: on ? 700 : 500,
                                cursor: "pointer",
                                overflowWrap: "anywhere",
                            }}
                        >
                            <span aria-hidden="true" style={{ fontSize: v === "normal" ? "0.9em" : v === "large" ? "1em" : "1.12em", marginRight: 4 }}>
                                가
                            </span>
                            {names[v]}
                        </button>
                    )
                })}
            </div>
            {onCanvas && <div style={{ marginTop: 6, fontSize: 12, fontWeight: 400 }}>게시한 화면에서 누르면 사이트 전체 글자가 바뀌어요.</div>}
        </div>
    )
}

TextSize.defaultProps = {
    title: "글자 크기",
    normalText: "보통",
    largeText: "크게",
    xlargeText: "아주 크게",
    largeScale: 1.15,
    xlargeScale: 1.3,
    color: "#FFFFFF",
    textColor: "#24281C",
    activeColor: "#FFE45C",
    activeTextColor: "#24281C",
    lineColor: "#8A8F80",
    radius: 14,
}

addPropertyControls(TextSize, {
    title: { type: ControlType.String, title: "제목", defaultValue: "글자 크기", placeholder: "비우면 제목 없음" },
    normalText: { type: ControlType.String, title: "보통 글", defaultValue: "보통" },
    largeText: { type: ControlType.String, title: "크게 글", defaultValue: "크게" },
    xlargeText: { type: ControlType.String, title: "아주 크게 글", defaultValue: "아주 크게" },
    largeScale: { type: ControlType.Number, title: "크게 배율", defaultValue: 1.15, min: 1, max: 1.6, step: 0.05, description: "1.15는 보통보다 15% 크게예요." },
    xlargeScale: { type: ControlType.Number, title: "아주 크게 배율", defaultValue: 1.3, min: 1, max: 1.6, step: 0.05, description: "1.6배까지만 돼요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    activeColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#FFE45C" },
    activeTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#8A8F80" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
