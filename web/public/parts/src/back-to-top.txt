// 맨 위로 (LAYOUT BENCH 무료 플러그인) v1.0
// 아래로 내려가면 화면 구석에 나타나는 단추. 누르면 화면과 키보드 선택이 함께 맨 위로 옮겨진다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

function Arrow() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}
// 키보드 선택을 맨 위로 옮긴다. 다음 Tab은 그곳 바로 다음 것으로 간다.
function moveFocusToTop(targetId) {
    const id = String(targetId || "").trim().replace(/^#/, "")
    const el = (id && document.getElementById(id)) || document.body
    if (!el) return
    const added = !el.hasAttribute("tabindex")
    if (added) {
        el.setAttribute("tabindex", "-1")
        // 손님이 다른 곳을 누르면 붙였던 표시를 뗀다.
        el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true })
    }
    try {
        el.focus({ preventScroll: true })
    } catch (e) {
        el.focus()
    }
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 120
 */
export default function BackToTop(props) {
    const { label, showLabel, showAfter, position, targetId, font, color, textColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [shown, setShown] = useState(false)
    const limit = Math.max(0, Number(showAfter) || 0)
    const name = String(label || "").trim() || "맨 위로"

    useEffect(() => {
        if (onCanvas) return
        const check = () => setShown((window.scrollY || document.documentElement.scrollTop || 0) > limit)
        check()
        window.addEventListener("scroll", check, { passive: true })
        return () => window.removeEventListener("scroll", check)
    }, [onCanvas, limit])

    if (!onCanvas && !shown) return null

    const goTop = () => {
        if (onCanvas) return
        let reduce = false
        try {
            reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        } catch (e) {}
        try {
            window.scrollTo({ top: 0, left: 0, behavior: reduce ? "auto" : "smooth" })
        } catch (e) {
            window.scrollTo(0, 0)
        }
        moveFocusToTop(targetId)
    }
    const side = position === "right" ? "right" : "left"

    return (
        <div className="lbf-top" style={{ ...style, display: "inline-block" }}>
            <style>{`.lbf-top button:focus-visible{outline:3px solid ${color};outline-offset:3px}`}</style>
            <button
                type="button"
                onClick={goTop}
                aria-label={showLabel ? undefined : name}
                style={{
                    ...(onCanvas ? {} : { position: "fixed", zIndex: 9990, bottom: "calc(16px + env(safe-area-inset-bottom))", [side]: 16 }),
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    minWidth: 48,
                    minHeight: 48,
                    maxWidth: "calc(100vw - 32px)",
                    boxSizing: "border-box",
                    padding: showLabel ? "8px 16px" : 0,
                    border: 0,
                    borderRadius: radius,
                    background: color,
                    color: textColor,
                    fontSize: 15,
                    lineHeight: 1.3,
                    ...font,
                    fontWeight: 700,
                    cursor: "pointer",
                    overflowWrap: "anywhere",
                    boxShadow: "0 2px 10px rgba(0,0,0,0.18)",
                }}
            >
                <Arrow />
                {showLabel && <span style={{ minWidth: 0 }}>{name}</span>}
            </button>
            {onCanvas && <div style={{ marginTop: 6, fontSize: 12, color: "#24281C" }}>게시한 화면에서는 {limit}px 넘게 내려가면 {side === "left" ? "왼쪽" : "오른쪽"} 아래에 나타나요.</div>}
        </div>
    )
}

BackToTop.defaultProps = {
    label: "맨 위로",
    showLabel: false,
    showAfter: 400,
    position: "left",
    targetId: "",
    color: "#24281C",
    textColor: "#FFFFFF",
    radius: 999,
}

addPropertyControls(BackToTop, {
    label: { type: ControlType.String, title: "단추 이름", defaultValue: "맨 위로", description: "글을 숨겨도 화면 읽기 프로그램이 이 이름을 읽어 줘요." },
    showLabel: { type: ControlType.Boolean, title: "글 보이기", defaultValue: false, enabledTitle: "보임", disabledTitle: "화살표만" },
    showAfter: { type: ControlType.Number, title: "나타날 위치", defaultValue: 400, min: 0, max: 5000, step: 50, unit: "px", description: "이만큼 내려가면 나타나요." },
    position: { type: ControlType.Enum, title: "자리", options: ["left", "right"], optionTitles: ["왼쪽 아래", "오른쪽 아래"], defaultValue: "left", displaySegmentedControl: true, description: "30번 떠 있는 문의 단추는 오른쪽 아래에 붙어요. 함께 쓰면 왼쪽에 두세요." },
    targetId: { type: ControlType.String, title: "선택이 갈 곳", placeholder: "비우면 페이지 맨 처음", description: "맨 위 메뉴 등에 붙인 아이디(id)를 적으면 그곳으로 키보드 선택이 가요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "단추 색", defaultValue: "#24281C" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 999, min: 0, max: 999 },
})
