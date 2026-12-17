// 눈·꽃잎 내리기 (LAYOUT BENCH 무료 플러그인) v1.0
// 정한 기간 동안 화면에 눈이나 꽃잎이 천천히 내린다. 손님이 단추로 끌 수 있고, 움직임 줄이기를 켠 손님에게는 나오지 않는다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").trim())
const STORE = "lb-seasonal-off"
// 양마다 넓은 화면의 조각 수. 폰·느린 기기에서는 절반, 어떤 경우에도 40개를 넘지 않는다.
const COUNTS = { few: 12, normal: 24, many: 40 }
const MAX = 40

// 늘 같은 모양이 나오도록 정해진 순서의 수를 만든다.
function seq(i, k) {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return x - Math.floor(x)
}
function particles(count) {
    const list = []
    for (let i = 0; i < count; i++) {
        list.push({
            left: Math.round(seq(i, 1) * 1000) / 10, // 0~100%
            size: 6 + Math.round(seq(i, 2) * 8), // 6~14px
            duration: 9 + Math.round(seq(i, 3) * 90) / 10, // 9~18초
            delay: -Math.round(seq(i, 4) * 180) / 10, // 이미 내리고 있는 것처럼
            drift: Math.round((seq(i, 5) - 0.5) * 160), // 옆으로 흔들림 px
            spin: Math.round((seq(i, 6) - 0.5) * 720),
            opacity: 0.55 + Math.round(seq(i, 7) * 40) / 100,
        })
    }
    return list
}
function Flake() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 140
 */
export default function Seasonal(props) {
    const { kind, amount, startDate, endDate, showToggle, offText, onText, position, snowColor, petalColor, buttonColor, buttonTextColor, radius, font, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const start = String(startDate || "").trim()
    const end = String(endDate || "").trim()
    const type = kind === "petal" ? "petal" : "snow"
    // 기기 상태(움직임 줄이기, 화면 폭, 끈 기록, 오늘 날짜)는 그린 뒤에야 알 수 있다.
    const [env, setEnv] = useState(null)
    const [off, setOff] = useState(false)

    useEffect(() => {
        let reduce = false
        let small = false
        try {
            reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            small = (window.innerWidth || 1024) < 600 || (navigator.hardwareConcurrency || 8) <= 4
        } catch (e) {}
        let saved = false
        try {
            saved = window.localStorage.getItem(STORE) === "1"
        } catch (e) {} // 저장이 막혀도 꾸밈은 움직인다
        setOff(saved)
        setEnv({ reduce, small, today: seoulDate(new Date()) })
    }, [])

    const inPeriod = (d) => (!isDate(start) || d >= start) && (!isDate(end) || d <= end)
    const level = COUNTS[amount] ? amount : "normal"
    const color = type === "petal" ? petalColor || "#F4A6BC" : snowColor || "#B9D4EA"
    const shape = (p, still) => ({
        position: "absolute" as const,
        top: still ? `${Math.round(p.left * 0.8) % 90}%` : -20,
        left: p.left + "%",
        width: p.size,
        height: type === "petal" ? Math.round(p.size * 0.7) : p.size,
        borderRadius: type === "petal" ? "100% 0 100% 0" : "50%",
        background: color,
        opacity: p.opacity,
        animation: still ? "none" : `lbf-fall ${p.duration}s linear ${p.delay}s infinite`,
        ["--lbf-dx" as any]: p.drift + "px",
        ["--lbf-spin" as any]: p.spin + "deg",
        willChange: still ? "auto" : "transform",
    })
    const button = (fixed) => (
        <button
            type="button"
            aria-pressed={!off}
            onClick={() => {
                if (onCanvas) return
                const next = !off
                setOff(next)
                try {
                    if (next) window.localStorage.setItem(STORE, "1")
                    else window.localStorage.removeItem(STORE)
                } catch (e) {}
            }}
            style={{
                ...(fixed ? { position: "fixed", zIndex: 9999, bottom: "calc(16px + env(safe-area-inset-bottom))", [position === "left" ? "left" : "right"]: 16 } : {}),
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minHeight: 44,
                minWidth: 44,
                maxWidth: "calc(100vw - 32px)",
                boxSizing: "border-box",
                padding: "8px 14px",
                border: 0,
                borderRadius: radius,
                background: buttonColor,
                color: buttonTextColor,
                fontSize: 14,
                lineHeight: 1.3,
                ...font,
                fontWeight: 700,
                cursor: "pointer",
                overflowWrap: "anywhere",
                textAlign: "left",
            }}
        >
            <Flake />
            <span style={{ minWidth: 0 }}>{off ? onText || "꾸밈 켜기" : offText || "꾸밈 끄기"}</span>
        </button>
    )
    const css = `@keyframes lbf-fall{from{transform:translate3d(0,0,0) rotate(0deg)}to{transform:translate3d(var(--lbf-dx),110vh,0) rotate(var(--lbf-spin))}}
@media (prefers-reduced-motion: reduce){.lbf-season-fx{display:none!important}}
.lbf-season button:focus-visible{outline:3px solid ${buttonTextColor};outline-offset:3px}`

    if (onCanvas) {
        const notes = []
        if ((start && !isDate(start)) || (end && !isDate(end))) notes.push("날짜는 2026-12-25처럼 적어 주세요.")
        notes.push("게시한 화면에서는 화면 전체에 내리고, 단추는 화면 구석에 붙어요.")
        return (
            <div className="lbf-season" style={{ ...style, width: "100%", boxSizing: "border-box", fontSize: 13, color: "#24281C" }}>
                <style>{css}</style>
                <div aria-hidden="true" style={{ position: "relative", height: 90, overflow: "hidden", borderRadius: radius, background: "#F4F6EE" }}>
                    {particles(10).map((p, i) => (
                        <span key={i} style={shape(p, true)} />
                    ))}
                </div>
                {showToggle && <div style={{ marginTop: 8 }}>{button(false)}</div>}
                <div style={{ marginTop: 6, overflowWrap: "anywhere" }}>{notes.join(" ")}</div>
            </div>
        )
    }
    if (!env || env.reduce || !inPeriod(env.today)) return null
    const count = Math.min(MAX, env.small ? Math.ceil(COUNTS[level] / 2) : COUNTS[level])

    return (
        <div className="lbf-season" style={style}>
            <style>{css}</style>
            {!off && (
                <div
                    className="lbf-season-fx"
                    aria-hidden="true"
                    style={{ position: "fixed", inset: 0, zIndex: 9998, pointerEvents: "none", overflow: "hidden", contain: "strict" }}
                >
                    {particles(count).map((p, i) => (
                        <span key={i} style={shape(p, false)} />
                    ))}
                </div>
            )}
            {showToggle && button(true)}
        </div>
    )
}

Seasonal.defaultProps = {
    kind: "snow",
    amount: "normal",
    startDate: "",
    endDate: "",
    showToggle: true,
    offText: "꾸밈 끄기",
    onText: "꾸밈 켜기",
    position: "left",
    snowColor: "#B9D4EA",
    petalColor: "#F4A6BC",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    radius: 999,
}

addPropertyControls(Seasonal, {
    kind: { type: ControlType.Enum, title: "종류", options: ["snow", "petal"], optionTitles: ["눈", "꽃잎"], defaultValue: "snow", displaySegmentedControl: true },
    amount: { type: ControlType.Enum, title: "양", options: ["few", "normal", "many"], optionTitles: ["적게", "보통", "많이"], defaultValue: "normal", displaySegmentedControl: true, description: "폰과 느린 기기에서는 저절로 절반만 내려요." },
    startDate: { type: ControlType.String, title: "시작 날짜", placeholder: "2026-12-20 (비우면 바로)" },
    endDate: { type: ControlType.String, title: "끝 날짜", placeholder: "2026-12-31 (비우면 계속)", description: "한국 날짜로 이날 밤 12시까지 내려요." },
    showToggle: { type: ControlType.Boolean, title: "끄기 단추", defaultValue: true, enabledTitle: "있음", disabledTitle: "없음", description: "손님이 끌 수 있게 두는 것을 권해요." },
    offText: { type: ControlType.String, title: "끄기 글", defaultValue: "꾸밈 끄기", hidden: (p) => !p.showToggle },
    onText: { type: ControlType.String, title: "켜기 글", defaultValue: "꾸밈 켜기", hidden: (p) => !p.showToggle },
    position: { type: ControlType.Enum, title: "단추 자리", options: ["left", "right"], optionTitles: ["왼쪽 아래", "오른쪽 아래"], defaultValue: "left", displaySegmentedControl: true, hidden: (p) => !p.showToggle },
    snowColor: { type: ControlType.Color, title: "눈 색", defaultValue: "#B9D4EA", hidden: (p) => p.kind === "petal" },
    petalColor: { type: ControlType.Color, title: "꽃잎 색", defaultValue: "#F4A6BC", hidden: (p) => p.kind !== "petal" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    buttonColor: { type: ControlType.Color, title: "단추 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 999, min: 0, max: 999 },
})
