// 전후 비교 (LAYOUT BENCH 무료 플러그인) v1.0
// 사진 두 장을 겹쳐 두고, 가운데 선을 손가락·마우스로 끌거나 화살표 키로 옮겨 전과 후를 견줘 본다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clamp = (n) => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 50))
const RATIOS = { "4/3": "4 / 3", "1/1": "1 / 1", "3/4": "3 / 4", "16/9": "16 / 9" }
function Arrows() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6 3 12l6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function BeforeAfter(props) {
    const { before, after, beforeLabel, afterLabel, caption, start, ratio, sliderLabel, emptyText, font, color, textColor, lineColor, handleColor, handleIconColor, labelColor, labelTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [pos, setPos] = useState(() => clamp(Number(start)))
    const box = useRef(null)
    const dragging = useRef(false)
    useEffect(() => setPos(clamp(Number(start))), [start]) // 시작 위치를 바꾸면 바로 반영

    const bLabel = String(beforeLabel || "").trim()
    const aLabel = String(afterLabel || "").trim()
    const note = String(caption || "").trim()
    const empty = String(emptyText || "").trim()
    const fromPointer = (x) => {
        const r = box.current && box.current.getBoundingClientRect()
        if (!r || !r.width) return
        setPos(clamp(((x - r.left) / r.width) * 100))
    }
    const down = (e) => {
        if (onCanvas) return
        dragging.current = true
        try {
            e.currentTarget.setPointerCapture(e.pointerId)
        } catch (err) {}
        fromPointer(e.clientX)
    }
    const move = (e) => {
        if (dragging.current) fromPointer(e.clientX)
    }
    const up = () => {
        dragging.current = false
    }
    const key = (e) => {
        const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -10, PageUp: 10 }[e.key]
        if (step !== undefined) setPos((p) => clamp(p + step))
        else if (e.key === "Home") setPos(0)
        else if (e.key === "End") setPos(100)
        else return
        e.preventDefault()
    }
    const shown = Math.round(pos)
    const layer = { position: "absolute" as const, inset: 0 }
    const img = (src, label) =>
        src ? (
            <img src={src} alt={[note, label, "사진"].filter(Boolean).join(" ")} draggable={false} style={{ ...layer, width: "100%", height: "100%", objectFit: "cover", display: "block", userSelect: "none" }} />
        ) : null
    const blank = (side, label, bg) => (
        <div style={{ ...layer, display: "flex", alignItems: "center", justifyContent: side === "left" ? "flex-start" : "flex-end", padding: "0 16px", background: bg, color: "#24281C", fontSize: 14 }}>
            <span style={{ maxWidth: "45%", overflowWrap: "anywhere", textAlign: side === "left" ? "left" : "right" }}>{[label, empty].filter(Boolean).join(" ")}</span>
        </div>
    )
    const tag = (text, side) =>
        text ? (
            <span aria-hidden="true" style={{ position: "absolute", top: 10, [side]: 10, maxWidth: "40%", padding: "4px 10px", borderRadius: 999, background: labelColor, color: labelTextColor, fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" }}>
                {text}
            </span>
        ) : null

    return (
        <div className="lbf-ba" style={{ ...style, fontSize: 15, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-ba [role=slider]:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            <div
                ref={box}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                style={{ position: "relative", width: "100%", aspectRatio: RATIOS[ratio] || "4 / 3", overflow: "hidden", borderRadius: radius, touchAction: "pan-y", cursor: onCanvas ? "default" : "ew-resize", userSelect: "none" }}
            >
                {img(after, aLabel) || blank("right", aLabel, "#F1F2EC")}
                {tag(aLabel, "right")}
                <div data-part="before" style={{ ...layer, clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
                    {img(before, bLabel) || blank("left", bLabel, "#E3E6DA")}
                    {tag(bLabel, "left")}
                </div>
                <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: `${pos}%`, width: 2, marginLeft: -1, background: lineColor, boxShadow: "0 0 3px rgba(0,0,0,0.45)" }} />
                <div
                    role="slider"
                    tabIndex={0}
                    aria-label={String(sliderLabel || "").trim() || "전후 비교"}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={shown}
                    aria-valuetext={`${bLabel || "전"} ${shown}% · ${aLabel || "후"} ${100 - shown}%`}
                    aria-orientation="horizontal"
                    onKeyDown={key}
                    style={{ position: "absolute", top: "50%", left: `${pos}%`, width: 44, height: 44, transform: "translate(-50%, -50%)", display: "grid", placeItems: "center", borderRadius: "50%", background: handleColor, color: handleIconColor, boxShadow: "0 1px 6px rgba(0,0,0,0.35)", cursor: "ew-resize" }}
                >
                    <Arrows />
                </div>
            </div>
            {note && <p style={{ margin: "10px 2px 0", overflowWrap: "anywhere" }}>{note}</p>}
        </div>
    )
}

BeforeAfter.defaultProps = {
    before: "",
    after: "",
    beforeLabel: "전",
    afterLabel: "후",
    caption: "",
    start: 50,
    ratio: "4/3",
    sliderLabel: "전후 비교 선 옮기기",
    emptyText: "사진을 넣어 주세요",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#FFFFFF",
    handleColor: "#FFFFFF",
    handleIconColor: "#24281C",
    labelColor: "#24281C",
    labelTextColor: "#FFFFFF",
    radius: 14,
}

addPropertyControls(BeforeAfter, {
    before: { type: ControlType.Image, title: "전 사진" },
    after: { type: ControlType.Image, title: "후 사진" },
    beforeLabel: { type: ControlType.String, title: "전 이름", defaultValue: "전", placeholder: "비우면 안 보임" },
    afterLabel: { type: ControlType.String, title: "후 이름", defaultValue: "후", placeholder: "비우면 안 보임" },
    caption: { type: ControlType.String, title: "설명", placeholder: "예: 거실 벽지 바꾸기", displayTextArea: true, description: "사진 아래에 보이고, 사진 설명으로도 읽혀요." },
    start: { type: ControlType.Number, title: "시작 위치", defaultValue: 50, min: 0, max: 100, step: 5, unit: "%", displayStepper: true },
    ratio: { type: ControlType.Enum, title: "사진 비율", options: ["4/3", "1/1", "3/4", "16/9"], optionTitles: ["4:3", "1:1", "3:4", "16:9"], defaultValue: "4/3" },
    sliderLabel: { type: ControlType.String, title: "선 이름", defaultValue: "전후 비교 선 옮기기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    emptyText: { type: ControlType.String, title: "사진 없을 때 글", defaultValue: "사진을 넣어 주세요" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "선 색", defaultValue: "#FFFFFF" },
    handleColor: { type: ControlType.Color, title: "손잡이 색", defaultValue: "#FFFFFF" },
    handleIconColor: { type: ControlType.Color, title: "손잡이 화살표 색", defaultValue: "#24281C" },
    labelColor: { type: ControlType.Color, title: "이름표 색", defaultValue: "#24281C" },
    labelTextColor: { type: ControlType.Color, title: "이름표 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
