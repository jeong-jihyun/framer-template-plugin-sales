// 사진 크게 보기 (LAYOUT BENCH 무료 플러그인) v1.0
// 작은 사진을 누르면 화면 가득 크게 보이고, 옆으로 밀거나 화살표로 넘겨 본다. Esc나 닫기 단추로 닫힌다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const RATIOS = { "1/1": "1 / 1", "4/3": "4 / 3", "3/4": "3 / 4" }
function Icon({ d }) {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}
const CLOSE = "M6 6l12 12M18 6 6 18"
const PREV = "M15 5l-7 7 7 7"
const NEXT = "M9 5l7 7-7 7"

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function PhotoZoom(props) {
    const { photos, columns, gap, ratio, openLabel, dialogLabel, closeLabel, prevLabel, nextLabel, emptyText, noImageText, font, color, textColor, overlayColor, overlayTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (photos || []).filter((p) => p && typeof p === "object")
    const n = list.length
    const [open, setOpen] = useState(-1) // 크게 보는 사진 번호, -1이면 닫힘
    const openers = useRef([])
    const closeBtn = useRef(null)
    const dialog = useRef(null)
    const last = useRef(-1) // 닫을 때 선택을 돌려줄 단추
    const swipe = useRef(null)
    const showing = open >= 0 && open < n && !onCanvas

    const go = (d) => setOpen((i) => (i < 0 ? i : (i + d + n) % n))
    const close = () => setOpen(-1)
    // 열리면 닫기 단추로 선택을 옮기고, 닫히면 열었던 사진 단추로 돌려준다. 뒤쪽 화면은 굴러가지 않게 한다.
    const wasOpen = useRef(false)
    useEffect(() => {
        if (showing && !wasOpen.current) {
            wasOpen.current = true
            if (closeBtn.current) closeBtn.current.focus()
            const prev = document.body.style.overflow
            document.body.style.overflow = "hidden"
            return () => {
                document.body.style.overflow = prev
            }
        }
        if (!showing && wasOpen.current) {
            wasOpen.current = false
            const b = openers.current[last.current]
            if (b && b.focus) b.focus()
        }
    }, [showing])
    useEffect(() => {
        if (!showing) return
        const onKey = (e) => {
            if (e.key === "Escape") {
                e.preventDefault()
                close()
            } else if (e.key === "ArrowLeft") go(-1)
            else if (e.key === "ArrowRight") go(1)
            else if (e.key === "Tab" && dialog.current) {
                // 창 안에서만 선택이 돈다
                const items = Array.from(dialog.current.querySelectorAll("button")) as HTMLElement[]
                if (!items.length) return
                const i = items.indexOf(document.activeElement as HTMLElement)
                const j = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 || i < 0 ? 0 : i + 1
                e.preventDefault()
                items[j].focus()
            }
        }
        document.addEventListener("keydown", onKey)
        return () => document.removeEventListener("keydown", onKey)
    }, [showing, n])

    const cols = Math.min(6, Math.max(1, Math.round(Number(columns) || 3)))
    const space = Math.max(0, Number(gap) || 0)
    const label = (p, i) => String(p.caption || "").trim() || `${i + 1} / ${n}`
    const blank = (big) => (
        <span style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", minHeight: big ? 200 : 44, padding: 8, boxSizing: "border-box", background: "#E3E6DA", color: "#24281C", fontSize: big ? 16 : 13, textAlign: "center", overflowWrap: "anywhere" }}>
            {String(noImageText || "").trim() || " "}
        </span>
    )

    if (!n)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                {String(emptyText || "").trim() || "오른쪽 칸에 사진을 넣어 주세요."}
            </div>
        )
    const cur = showing ? list[open] : null
    const ctrl = { flex: "none", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: 22, background: "rgba(255,255,255,0.14)", color: "inherit", cursor: "pointer" } as const

    return (
        <div className="lbf-pz" style={{ ...style, fontSize: 15, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-pz button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}.lbf-pz [role=dialog] button:focus-visible{outline-color:${overlayTextColor}}`}</style>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: space }}>
                {list.map((p, i) => (
                    <button
                        key={i}
                        type="button"
                        ref={(el) => {
                            openers.current[i] = el
                        }}
                        aria-label={`${label(p, i)} ${String(openLabel || "").trim()}`.trim()}
                        aria-haspopup="dialog"
                        aria-expanded={showing && open === i}
                        onClick={() => {
                            if (onCanvas) return
                            last.current = i
                            setOpen(i)
                        }}
                        style={{ display: "block", width: "100%", minWidth: 44, minHeight: 44, aspectRatio: RATIOS[ratio] || "1 / 1", padding: 0, border: 0, borderRadius: radius, overflow: "hidden", background: "#E3E6DA", cursor: "zoom-in", font: "inherit" }}
                    >
                        {p.image ? <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : blank(false)}
                    </button>
                ))}
            </div>
            {cur && (
                <div
                    ref={dialog}
                    role="dialog"
                    aria-modal="true"
                    aria-label={String(dialogLabel || "").trim() || "사진 크게 보기"}
                    style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", flexDirection: "column", gap: 8, boxSizing: "border-box", padding: "calc(12px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom))", background: overlayColor, color: overlayTextColor }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span aria-live="polite" style={{ flex: 1, minWidth: 0, paddingLeft: 4 }}>
                            {open + 1} / {n}
                        </span>
                        <button ref={closeBtn} type="button" aria-label={String(closeLabel || "").trim() || "닫기"} onClick={close} style={ctrl}>
                            <Icon d={CLOSE} />
                        </button>
                    </div>
                    <div
                        data-part="stage"
                        onPointerDown={(e) => {
                            swipe.current = { x: e.clientX, y: e.clientY }
                        }}
                        onPointerUp={(e) => {
                            const s = swipe.current
                            swipe.current = null
                            if (!s || n < 2) return
                            const dx = e.clientX - s.x
                            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1)
                        }}
                        onPointerCancel={() => {
                            swipe.current = null
                        }}
                        style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", gap: 8, touchAction: "pan-y pinch-zoom" }}
                    >
                        {n > 1 && (
                            <button type="button" aria-label={String(prevLabel || "").trim() || "이전 사진"} onClick={() => go(-1)} style={ctrl}>
                                <Icon d={PREV} />
                            </button>
                        )}
                        <div style={{ flex: 1, minWidth: 0, height: "100%", display: "grid", placeItems: "center" }}>
                            {cur.image ? (
                                <img src={cur.image} alt={String(cur.caption || "").trim()} draggable={false} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block", userSelect: "none" }} />
                            ) : (
                                blank(true)
                            )}
                        </div>
                        {n > 1 && (
                            <button type="button" aria-label={String(nextLabel || "").trim() || "다음 사진"} onClick={() => go(1)} style={ctrl}>
                                <Icon d={NEXT} />
                            </button>
                        )}
                    </div>
                    {String(cur.caption || "").trim() && <p style={{ margin: 0, padding: "0 4px", textAlign: "center", overflowWrap: "anywhere" }}>{String(cur.caption).trim()}</p>}
                </div>
            )}
        </div>
    )
}

PhotoZoom.defaultProps = {
    photos: [
        { image: "", caption: "첫 번째 사진 설명" },
        { image: "", caption: "두 번째 사진 설명" },
        { image: "", caption: "세 번째 사진 설명" },
    ],
    columns: 3,
    gap: 8,
    ratio: "1/1",
    openLabel: "크게 보기",
    dialogLabel: "사진 크게 보기",
    closeLabel: "닫기",
    prevLabel: "이전 사진",
    nextLabel: "다음 사진",
    emptyText: "오른쪽 칸에 사진을 넣어 주세요.",
    noImageText: "사진을 넣어 주세요",
    color: "#FFFFFF",
    textColor: "#24281C",
    overlayColor: "#16180F",
    overlayTextColor: "#FFFFFF",
    radius: 10,
}

addPropertyControls(PhotoZoom, {
    photos: {
        type: ControlType.Array,
        title: "사진",
        maxCount: 40,
        control: {
            type: ControlType.Object,
            controls: {
                image: { type: ControlType.Image, title: "사진" },
                caption: { type: ControlType.String, title: "설명", placeholder: "크게 볼 때 아래에 보여요" },
            },
        },
        defaultValue: [{ image: "", caption: "첫 번째 사진 설명" }, { image: "", caption: "두 번째 사진 설명" }, { image: "", caption: "세 번째 사진 설명" }],
    },
    columns: { type: ControlType.Number, title: "한 줄에 몇 장", defaultValue: 3, min: 1, max: 6, step: 1, displayStepper: true },
    gap: { type: ControlType.Number, title: "사진 사이", defaultValue: 8, min: 0, max: 40 },
    ratio: { type: ControlType.Enum, title: "작은 사진 비율", options: ["1/1", "4/3", "3/4"], optionTitles: ["1:1", "4:3", "3:4"], defaultValue: "1/1", displaySegmentedControl: true },
    openLabel: { type: ControlType.String, title: "여는 단추 이름", defaultValue: "크게 보기", description: "화면 읽기 프로그램이 사진 설명 뒤에 읽어 줘요." },
    dialogLabel: { type: ControlType.String, title: "큰 화면 이름", defaultValue: "사진 크게 보기" },
    closeLabel: { type: ControlType.String, title: "닫기 단추 이름", defaultValue: "닫기" },
    prevLabel: { type: ControlType.String, title: "이전 단추 이름", defaultValue: "이전 사진" },
    nextLabel: { type: ControlType.String, title: "다음 단추 이름", defaultValue: "다음 사진" },
    emptyText: { type: ControlType.String, title: "사진이 없을 때 글", defaultValue: "오른쪽 칸에 사진을 넣어 주세요." },
    noImageText: { type: ControlType.String, title: "그림 빈 칸 글", defaultValue: "사진을 넣어 주세요" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    overlayColor: { type: ControlType.Color, title: "큰 화면 바탕색", defaultValue: "#16180F" },
    overlayTextColor: { type: ControlType.Color, title: "큰 화면 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 10, min: 0, max: 40 },
})
