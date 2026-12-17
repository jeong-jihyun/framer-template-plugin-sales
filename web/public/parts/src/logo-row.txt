// 거래처 로고 띠 (LAYOUT BENCH 무료 플러그인) v1.0
// 함께 일한 회사의 로고가 옆으로 천천히 흐른다. 멈춤 버튼이 있고, 움직임 줄이기를 켠 손님에게는 멈춘 채 줄지어 보인다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s == null ? "" : s).trim()
const imgSrc = (v) => (v && typeof v === "object" ? clean(v.src) : clean(v))

function PauseIcon({ paused }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            {paused ? <path d="M8 5v14l11-7z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 600
 */
export default function LogoRow(props) {
    const { logos, label, speed, logoHeight, gap, pauseText, playText, emptyText, font, color, textColor, nameBoxColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (logos || []).map((l) => ({ src: imgSrc(l && l.image), name: clean(l && l.name) })).filter((l) => l.src || l.name)
    // 처음(미리 그린 화면·편집 화면)에는 멈춘 줄로 두고, 움직여도 되는 손님 기기에서만 흐르게 한다.
    const [motion, setMotion] = useState(false)
    const [paused, setPaused] = useState(false)
    // 로고가 적어 띠 폭보다 짧으면 빈 곳이 생기지 않게 몇 벌 더 이어 붙인다.
    const [reps, setReps] = useState(1)
    const viewRef = useRef(null)
    const firstRef = useRef(null)
    useEffect(() => {
        if (onCanvas) return setMotion(false)
        let reduce = false
        try {
            reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        } catch (e) {}
        setMotion(!reduce)
    }, [onCanvas])

    const moving = motion && list.length > 1
    const listKey = list.map((l) => l.src + l.name).join("|")
    useEffect(() => {
        if (!moving) return
        const measure = () => {
            const one = firstRef.current ? firstRef.current.scrollWidth : 0
            const view = viewRef.current ? viewRef.current.clientWidth : 0
            setReps(one > 0 && view > 0 ? Math.min(20, Math.max(1, Math.ceil(view / one))) : 1)
        }
        measure()
        window.addEventListener("resize", measure)
        return () => window.removeEventListener("resize", measure)
    }, [moving, listKey, logoHeight, gap])

    if (!list.length) {
        if (!onCanvas) return null
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15, overflowWrap: "anywhere" }}>
                {clean(emptyText) || "허락받은 거래처 로고와 회사 이름을 넣어 주세요."}
            </div>
        )
    }

    const h = Number(logoHeight) > 0 ? Number(logoHeight) : 40
    const g = gap != null && gap !== "" && isFinite(Number(gap)) ? Math.max(0, Number(gap)) : 40
    const sec = Number(speed) > 0 ? Number(speed) : 30
    const copies = (from, count) => Array.from({ length: count }, (_, k) => (
        <ul key={"c" + (from + k)} aria-hidden="true" style={{ ...row, paddingRight: g }}>
            {list.map((l, i) => item(l, i, true))}
        </ul>
    ))
    const item = (l, i, copy) => (
        <li key={(copy ? "b" : "a") + i} style={{ flex: "none", display: "flex", alignItems: "center", justifyContent: "center", minHeight: h, maxWidth: "100%" }}>
            {l.src ? (
                <img src={l.src} alt={copy ? "" : l.name} style={{ display: "block", height: h, width: "auto", maxWidth: Math.max(h * 4, 120), objectFit: "contain" }} />
            ) : (
                <span style={{ display: "inline-flex", alignItems: "center", minHeight: h, padding: "0 14px", boxSizing: "border-box", borderRadius: Math.min(radius, 12), background: nameBoxColor, fontWeight: 700, overflowWrap: "anywhere", maxWidth: "100%" }}>
                    {l.name}
                </span>
            )}
        </li>
    )
    const row = { listStyle: "none", margin: 0, padding: 0, display: "flex", alignItems: "center", gap: g } as const

    return (
        <section className="lbf-logos" aria-label={clean(label) || "함께한 곳"} style={{ ...style, fontSize: 15, lineHeight: 1.4, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-logos button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}
@keyframes lbf-logos-move{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.lbf-logos-track{animation:none!important}}`}</style>
            {moving ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <div ref={viewRef} style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden" }}>
                        <div className="lbf-logos-track" style={{ display: "flex", width: "max-content", animation: `lbf-logos-move ${sec * reps}s linear infinite`, animationPlayState: paused ? "paused" : "running" }}>
                            <ul ref={firstRef} style={{ ...row, paddingRight: g }}>
                                {list.map((l, i) => item(l, i, false))}
                            </ul>
                            {copies(1, reps * 2 - 1)}
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label={paused ? clean(playText) || "다시 흐르기" : clean(pauseText) || "멈추기"}
                        onClick={() => setPaused((p) => !p)}
                        style={{ flex: "none", width: 44, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, border: 0, borderRadius: Math.min(radius, 22), background: buttonColor, color: buttonTextColor, cursor: "pointer" }}
                    >
                        <PauseIcon paused={paused} />
                    </button>
                </div>
            ) : (
                <ul style={{ ...row, flexWrap: "wrap", justifyContent: "center", rowGap: 16 }}>{list.map((l, i) => item(l, i, false))}</ul>
            )}
        </section>
    )
}

LogoRow.defaultProps = {
    logos: [],
    label: "함께한 곳",
    speed: 30,
    logoHeight: 40,
    gap: 40,
    pauseText: "로고 흐름 멈추기",
    playText: "로고 다시 흐르기",
    emptyText: "허락받은 거래처 로고와 회사 이름을 넣어 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    nameBoxColor: "#FFF4B8",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    radius: 14,
    padding: 14,
}

addPropertyControls(LogoRow, {
    logos: {
        type: ControlType.Array,
        title: "로고",
        description: "허락받은 로고만 넣어 주세요. 다른 회사의 로고는 그 회사가 쓰도록 허락한 경우에만 올릴 수 있어요.",
        control: {
            type: ControlType.Object,
            controls: {
                image: { type: ControlType.ResponsiveImage, title: "로고 그림" },
                name: { type: ControlType.String, title: "회사 이름", defaultValue: "", description: "그림을 못 읽는 손님에게 읽어 주고, 그림이 없으면 글자로 보여요." },
            },
        },
    },
    label: { type: ControlType.String, title: "읽어 주는 이름", defaultValue: "함께한 곳" },
    speed: { type: ControlType.Number, title: "한 바퀴 시간(초)", defaultValue: 30, min: 5, max: 120, step: 1, description: "클수록 천천히 흘러요." },
    logoHeight: { type: ControlType.Number, title: "로고 높이", defaultValue: 40, min: 16, max: 120 },
    gap: { type: ControlType.Number, title: "로고 사이", defaultValue: 40, min: 0, max: 120 },
    pauseText: { type: ControlType.String, title: "멈춤 버튼 이름", defaultValue: "로고 흐름 멈추기" },
    playText: { type: ControlType.String, title: "다시 흐르기 버튼 이름", defaultValue: "로고 다시 흐르기" },
    emptyText: { type: ControlType.String, title: "로고가 없을 때 안내", defaultValue: "허락받은 거래처 로고와 회사 이름을 넣어 주세요.", description: "편집 화면에서만 보여요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    nameBoxColor: { type: ControlType.Color, title: "이름 칸 색", defaultValue: "#FFF4B8" },
    buttonColor: { type: ControlType.Color, title: "멈춤 버튼 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "멈춤 버튼 그림 색", defaultValue: "#FFFFFF" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
