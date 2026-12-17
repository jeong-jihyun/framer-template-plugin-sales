// 읽은 만큼 막대 (LAYOUT BENCH 무료 플러그인) v1.0
// 페이지를 얼마나 읽었는지 화면 맨 위(또는 맨 아래)에 가는 막대로 보여 준다. 끝까지 내리면 가득 찬다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// 0~1. 내릴 곳이 없는 짧은 글과, 끝에서 2px 안쪽은 다 읽은 것으로 본다(브라우저마다 생기는 소수점 차이).
function readRatio() {
    const doc = document.documentElement
    const body = document.body
    const height = Math.max(doc.scrollHeight || 0, body ? body.scrollHeight || 0 : 0)
    const view = window.innerHeight || doc.clientHeight || 0
    const top = window.scrollY || doc.scrollTop || 0
    const room = height - view
    if (room <= 2 || room - top <= 2) return 1
    return Math.min(1, Math.max(0, top / room))
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function ReadProgress(props) {
    const { color, trackColor, thickness, position, label, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [ratio, setRatio] = useState(0)
    const size = Math.max(2, Math.min(16, Number(thickness) || 4))

    useEffect(() => {
        if (onCanvas) return
        const update = () => setRatio(readRatio())
        update()
        window.addEventListener("scroll", update, { passive: true })
        window.addEventListener("resize", update)
        window.addEventListener("load", update)
        // 그림이 늦게 들어와 글 길이가 바뀌어도 다시 잰다.
        let ro = null
        if (typeof ResizeObserver !== "undefined" && document.body) {
            ro = new ResizeObserver(update)
            ro.observe(document.body)
        }
        return () => {
            window.removeEventListener("scroll", update)
            window.removeEventListener("resize", update)
            window.removeEventListener("load", update)
            if (ro) ro.disconnect()
        }
    }, [onCanvas])

    const shown = onCanvas ? 0.4 : ratio
    const percent = Math.round(shown * 100)
    const place = onCanvas
        ? { position: "relative" as const }
        : position === "bottom"
          ? { position: "fixed" as const, left: 0, right: 0, bottom: "calc(0px + env(safe-area-inset-bottom))" }
          : { position: "fixed" as const, left: 0, right: 0, top: 0 }

    return (
        <div
            role="progressbar"
            aria-label={label || "읽은 만큼"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={percent + "%"}
            style={{ ...style, ...place, zIndex: onCanvas ? undefined : 9995, width: "100%", boxSizing: "border-box", height: size, background: trackColor || "transparent", pointerEvents: "none", overflow: "hidden" }}
        >
            {/* 너비 대신 transform으로 늘여 스크롤할 때 화면을 다시 배치하지 않는다. 움직임 효과는 없다. */}
            <div style={{ width: "100%", height: "100%", background: color, transform: `scaleX(${shown})`, transformOrigin: "left center" }} />
        </div>
    )
}

ReadProgress.defaultProps = {
    color: "#2E8B3A",
    trackColor: "#E3E6DA",
    thickness: 4,
    position: "top",
    label: "읽은 만큼",
}

addPropertyControls(ReadProgress, {
    color: { type: ControlType.Color, title: "막대 색", defaultValue: "#2E8B3A" },
    trackColor: { type: ControlType.Color, title: "빈 곳 색", defaultValue: "#E3E6DA", optional: true },
    thickness: { type: ControlType.Number, title: "두께", defaultValue: 4, min: 2, max: 16, unit: "px" },
    position: { type: ControlType.Enum, title: "자리", options: ["top", "bottom"], optionTitles: ["맨 위", "맨 아래"], defaultValue: "top", displaySegmentedControl: true },
    label: { type: ControlType.String, title: "막대 이름", defaultValue: "읽은 만큼", description: "화면 읽기 프로그램이 읽어 줘요." },
})
