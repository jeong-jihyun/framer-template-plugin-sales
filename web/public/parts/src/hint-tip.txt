// 떠오르는 설명 (LAYOUT BENCH 무료 플러그인) v1.0
// 낱말 옆 물음표를 누르면 짧은 설명이 떠오른다. 폰에서도 눌러서 열리고, 설명 칸은 화면 밖으로 나가지 않는다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const EDGE = 8 // 화면 가장자리와 떨어질 거리
function Question() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M9.4 9.3a2.7 2.7 0 1 1 3.7 2.5c-.7.3-1.1.9-1.1 1.6v.6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="12" cy="17.2" r="1.25" fill="currentColor" />
        </svg>
    )
}
function Close() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 */
export default function HintTip(props) {
    const { word, hint, placement, maxWidth, buttonLabel, closeLabel, font, color, textColor, iconColor, tipColor, tipTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [open, setOpen] = useState(false)
    const [pos, setPos] = useState(null)
    const btn = useRef(null)
    const tip = useRef(null)
    const wrap = useRef(null)
    const id = "lbf-hint-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
    const body = String(hint || "").trim()
    const limit = Math.max(160, Number(maxWidth) || 280)

    // 단추 자리를 보고 설명 칸을 화면 안쪽에 놓는다.
    useEffect(() => {
        if (!open) return
        const place = () => {
            const b = btn.current
            if (!b) return
            const r = b.getBoundingClientRect()
            const vw = window.innerWidth || document.documentElement.clientWidth || 320
            const vh = window.innerHeight || document.documentElement.clientHeight || 640
            const width = Math.max(0, Math.min(limit, vw - EDGE * 2))
            const left = Math.max(EDGE, Math.min(r.left + r.width / 2 - width / 2, vw - width - EDGE))
            const h = tip.current ? tip.current.getBoundingClientRect().height : 0
            const above = r.top - EDGE
            const below = vh - r.bottom - EDGE
            let side = placement === "top" ? "top" : placement === "bottom" ? "bottom" : below >= h + 8 || below >= above ? "bottom" : "top"
            if (side === "top" && above < h + 8 && below > above) side = "bottom"
            if (side === "bottom" && below < h + 8 && above > below) side = "top"
            let top = side === "bottom" ? r.bottom + 8 : r.top - 8 - h
            top = Math.max(EDGE, Math.min(top, vh - h - EDGE))
            setPos({ left, top, width, side })
        }
        place()
        // 실제 폭이 정해진 뒤 높이를 한 번 더 재어 자리를 고친다.
        const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame(place) : 0
        const outside = (e) => {
            if (wrap.current && !wrap.current.contains(e.target)) setOpen(false)
        }
        const key = (e) => {
            if (e.key === "Escape") {
                setOpen(false)
                if (btn.current) btn.current.focus()
            }
        }
        window.addEventListener("resize", place)
        window.addEventListener("scroll", place, true)
        document.addEventListener("pointerdown", outside)
        document.addEventListener("keydown", key)
        return () => {
            if (raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf)
            window.removeEventListener("resize", place)
            window.removeEventListener("scroll", place, true)
            document.removeEventListener("pointerdown", outside)
            document.removeEventListener("keydown", key)
        }
    }, [open, placement, limit, body])

    const toggle = () => {
        if (onCanvas) return
        setPos(null)
        setOpen(!open)
    }
    const close = () => {
        setOpen(false)
        if (btn.current) btn.current.focus()
    }

    return (
        <span ref={wrap} className="lbf-hint" style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 2, maxWidth: "100%", minWidth: 0, boxSizing: "border-box", background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-hint button:focus-visible{outline:3px solid ${textColor};outline-offset:-3px}`}</style>
            {word ? <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{word}</span> : null}
            <button
                ref={btn}
                type="button"
                aria-label={buttonLabel || "설명 보기"}
                aria-expanded={open}
                aria-controls={id}
                onClick={toggle}
                style={{ flex: "none", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: 22, background: "transparent", color: iconColor, cursor: "pointer" }}
            >
                <Question />
            </button>
            {onCanvas && !body ? <span style={{ fontSize: 12 }}>오른쪽 칸에 설명 글을 넣어 주세요.</span> : null}
            {open && !onCanvas ? (
                <span
                    ref={tip}
                    id={id}
                    data-side={pos ? pos.side : ""}
                    style={{ position: "fixed", zIndex: 1000, left: pos ? pos.left : EDGE, top: pos ? pos.top : EDGE, width: pos ? pos.width : `calc(100vw - ${EDGE * 2}px)`, maxWidth: `calc(100vw - ${EDGE * 2}px)`, visibility: pos ? "visible" : "hidden", boxSizing: "border-box", display: "flex", alignItems: "flex-start", gap: 4, padding: "10px 4px 10px 14px", background: tipColor, color: tipTextColor, borderRadius: Math.min(radius || 12, 20), boxShadow: "0 6px 24px rgba(36,40,28,0.18)", fontSize: "0.94em", textAlign: "left" }}
                >
                    <span style={{ flex: 1, minWidth: 0, paddingTop: 2, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{body || "설명 글이 아직 없어요."}</span>
                    <button
                        type="button"
                        aria-label={closeLabel || "설명 닫기"}
                        onClick={close}
                        style={{ flex: "none", width: 44, height: 44, margin: "-10px 0 -10px 0", display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: 22, background: "transparent", color: "inherit", cursor: "pointer" }}
                    >
                        <Close />
                    </button>
                </span>
            ) : null}
        </span>
    )
}

HintTip.defaultProps = {
    word: "핸드드립",
    hint: "뜨거운 물을 손으로 천천히 부어 한 잔씩 내리는 커피예요.",
    placement: "auto",
    maxWidth: 280,
    buttonLabel: "설명 보기",
    closeLabel: "설명 닫기",
    color: "rgba(0,0,0,0)",
    textColor: "#24281C",
    iconColor: "#24281C",
    tipColor: "#24281C",
    tipTextColor: "#FFFFFF",
    radius: 12,
}

addPropertyControls(HintTip, {
    word: { type: ControlType.String, title: "낱말", defaultValue: "핸드드립", description: "비우면 물음표만 보여요." },
    hint: { type: ControlType.String, title: "설명 글", defaultValue: "뜨거운 물을 손으로 천천히 부어 한 잔씩 내리는 커피예요.", displayTextArea: true },
    placement: { type: ControlType.Enum, title: "위치", options: ["auto", "top", "bottom"], optionTitles: ["알아서", "위", "아래"], defaultValue: "auto", displaySegmentedControl: true, description: "자리가 모자라면 반대쪽에 떠요." },
    maxWidth: { type: ControlType.Number, title: "설명 칸 최대 폭", defaultValue: 280, min: 160, max: 480, unit: "px" },
    buttonLabel: { type: ControlType.String, title: "물음표 단추 이름", defaultValue: "설명 보기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    closeLabel: { type: ControlType.String, title: "닫기 단추 이름", defaultValue: "설명 닫기" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "rgba(0,0,0,0)" },
    textColor: { type: ControlType.Color, title: "낱말 글자색", defaultValue: "#24281C" },
    iconColor: { type: ControlType.Color, title: "물음표 색", defaultValue: "#24281C" },
    tipColor: { type: ControlType.Color, title: "설명 칸 색", defaultValue: "#24281C" },
    tipTextColor: { type: ControlType.Color, title: "설명 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 12, min: 0, max: 24 },
})
