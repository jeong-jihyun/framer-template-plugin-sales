// 펼쳐 보기 (LAYOUT BENCH 무료 플러그인) v1.0
// 긴 글을 정한 줄 수만큼만 보이고 "더 보기"로 펼친다. 글이 짧아 다 보이면 단추를 내지 않는다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

function Chevron({ up }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", transform: up ? "rotate(180deg)" : "none" }}>
            <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ReadMore(props) {
    const { text, lines, moreText, lessText, font, color, textColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const body = String(text || "").trim()
    const n = Math.max(1, Math.min(30, Math.round(Number(lines) || 3)))
    const [open, setOpen] = useState(false)
    const [long, setLong] = useState(false)
    const ref = useRef(null)
    const id = "lbf-more-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")

    // 줄인 상태에서 글이 넘치는지 재어 본다. 폭이 바뀌면 다시 잰다.
    useEffect(() => {
        const el = ref.current
        if (!el) return
        const measure = () => {
            if (open) return
            setLong(el.scrollHeight - el.clientHeight > 1)
        }
        measure()
        let ro = null
        if (typeof ResizeObserver !== "undefined") {
            ro = new ResizeObserver(measure)
            ro.observe(el)
        } else window.addEventListener("resize", measure)
        return () => {
            if (ro) ro.disconnect()
            else window.removeEventListener("resize", measure)
        }
    }, [body, n, open, JSON.stringify(font || {})])

    if (!body)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 긴 글을 넣어 주세요.
            </div>
        ) : null

    const clamp = !open
        ? { display: "-webkit-box", WebkitBoxOrient: "vertical" as const, WebkitLineClamp: n, lineClamp: n, overflow: "hidden" }
        : {}
    return (
        <div className="lbf-more" style={{ ...style, fontSize: 16, lineHeight: 1.6, ...font, width: "100%", minWidth: 0, boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-more button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <p ref={ref} id={id} style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere", minWidth: 0, ...clamp }}>
                {body}
            </p>
            {(long || open) && (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={id}
                    onClick={() => setOpen(!open)}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: 44, minWidth: 44, marginTop: 4, padding: "8px 4px", border: 0, background: "transparent", color: buttonTextColor, font: "inherit", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer", maxWidth: "100%", overflowWrap: "anywhere" }}
                >
                    {open ? lessText || "접기" : moreText || "더 보기"}
                    <Chevron up={open} />
                </button>
            )}
        </div>
    )
}

ReadMore.defaultProps = {
    text: "여기에 긴 소개 글을 적어 주세요. 처음에는 정한 줄 수만큼만 보이고, 손님이 '더 보기'를 누르면 나머지가 펼쳐져요. 글이 짧아서 다 보이면 단추는 나오지 않아요. 가게 이야기, 메뉴 설명, 이용 안내처럼 긴 글에 쓰기 좋아요.",
    lines: 3,
    moreText: "더 보기",
    lessText: "접기",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonTextColor: "#24281C",
    radius: 0,
    padding: 0,
}

addPropertyControls(ReadMore, {
    text: { type: ControlType.String, title: "글", defaultValue: ReadMore.defaultProps.text, displayTextArea: true },
    lines: { type: ControlType.Number, title: "보일 줄 수", defaultValue: 3, min: 1, max: 30, step: 1, displayStepper: true },
    moreText: { type: ControlType.String, title: "펴기 단추 글", defaultValue: "더 보기" },
    lessText: { type: ControlType.String, title: "접기 단추 글", defaultValue: "접기" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 0, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 0, min: 0, max: 40 },
})
