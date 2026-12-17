// 탭 (LAYOUT BENCH 무료 플러그인) v1.0
// 내용을 탭으로 나눠 보여 준다. 탭마다 캔버스의 다른 화면(프레임)을 연결한다. 폰에서 탭이 많으면 옆으로 밀어 본다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function SimpleTabs(props) {
    const { titles, screens, emptyText, font, color, textColor, tabColor, activeTabColor, activeTextColor, lineColor, radius, gap, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const names = (titles || []).map((t, i) => String(t || "").trim() || `탭 ${i + 1}`)
    const list = screens || []
    const count = names.length
    const [active, setActive] = useState(0)
    const cur = count ? Math.min(active, count - 1) : 0
    const tabRefs = useRef([])
    const moved = useRef(false)
    const base = "lbf-tabs-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")

    // 화살표로 옮긴 탭이 가려져 있으면 보이게 밀어 준다.
    useEffect(() => {
        if (!moved.current) return
        moved.current = false
        const el = tabRefs.current[cur]
        if (!el) return
        el.focus()
        try {
            if (el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" })
        } catch (e) {}
    }, [cur])

    const go = (i) => {
        moved.current = true
        setActive(((i % count) + count) % count)
    }
    const onKey = (e) => {
        if (e.key === "ArrowRight") go(cur + 1)
        else if (e.key === "ArrowLeft") go(cur - 1)
        else if (e.key === "Home") go(0)
        else if (e.key === "End") go(count - 1)
        else return
        e.preventDefault()
    }

    if (!count)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 탭 이름을 넣어 주세요.
            </div>
        ) : null

    return (
        <div className={base} style={{ ...style, fontSize: 16, lineHeight: 1.45, ...font, width: "100%", minWidth: 0, boxSizing: "border-box", background: color, color: textColor, borderRadius: radius }}>
            <style>{`.${base} [role=tab]:focus-visible{outline:3px solid ${textColor};outline-offset:-3px}.${base} [role=tablist]{scrollbar-width:thin}@media (prefers-reduced-motion: reduce){.${base} *{scroll-behavior:auto!important;transition:none!important}}`}</style>
            <div
                role="tablist"
                aria-orientation="horizontal"
                onKeyDown={onKey}
                style={{ display: "flex", flexWrap: "nowrap", overflowX: "auto", overflowY: "hidden", WebkitOverflowScrolling: "touch", gap: 4, borderBottom: `2px solid ${lineColor}`, width: "100%", boxSizing: "border-box", minWidth: 0 }}
            >
                {names.map((name, i) => {
                    const on = i === cur
                    return (
                        <button
                            key={i}
                            ref={(el) => {
                                tabRefs.current[i] = el
                            }}
                            type="button"
                            role="tab"
                            id={`${base}-tab-${i}`}
                            aria-selected={on}
                            aria-controls={`${base}-panel-${i}`}
                            tabIndex={on ? 0 : -1}
                            onClick={() => setActive(i)}
                            style={{ flex: "0 0 auto", flexShrink: 0, minHeight: 44, minWidth: 44, maxWidth: 260, padding: "8px 16px", border: 0, borderBottom: `3px solid ${on ? textColor : "transparent"}`, marginBottom: -2, borderRadius: `${Math.min(radius, 12)}px ${Math.min(radius, 12)}px 0 0`, background: on ? activeTabColor : tabColor, color: on ? activeTextColor : textColor, font: "inherit", fontWeight: on ? 700 : 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", cursor: "pointer" }}
                        >
                            {name}
                        </button>
                    )
                })}
            </div>
            {names.map((name, i) => {
                const screen = list[i]
                return (
                    <div key={i} role="tabpanel" id={`${base}-panel-${i}`} aria-labelledby={`${base}-tab-${i}`} hidden={i !== cur} tabIndex={0} style={{ paddingTop: gap, minWidth: 0, overflowWrap: "anywhere" }}>
                        {screen ? (
                            screen
                        ) : (
                            <div style={{ padding: 16, borderRadius: Math.min(radius, 12), background: "#E3E6DA", color: "#24281C", fontSize: 14 }}>
                                {onCanvas ? `"${name}" 탭에 넣을 화면을 오른쪽 칸에서 연결해 주세요.` : emptyText}
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

SimpleTabs.defaultProps = {
    titles: ["첫째 탭", "둘째 탭", "셋째 탭"],
    screens: [],
    emptyText: "준비 중이에요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    tabColor: "#FFFFFF",
    activeTabColor: "#FFF4B8",
    activeTextColor: "#24281C",
    lineColor: "#E3E6DA",
    radius: 0,
    gap: 16,
}

addPropertyControls(SimpleTabs, {
    titles: { type: ControlType.Array, title: "탭 이름", control: { type: ControlType.String }, defaultValue: ["첫째 탭", "둘째 탭", "셋째 탭"], description: "탭 이름 순서대로 아래 '넣을 화면'이 붙어요." },
    screens: { type: ControlType.Array, title: "넣을 화면", control: { type: ControlType.ComponentInstance }, description: "캔버스에 만든 프레임을 탭 순서대로 연결해 주세요." },
    emptyText: { type: ControlType.String, title: "화면이 없을 때 글", defaultValue: "준비 중이에요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    tabColor: { type: ControlType.Color, title: "탭 색", defaultValue: "#FFFFFF" },
    activeTabColor: { type: ControlType.Color, title: "고른 탭 색", defaultValue: "#FFF4B8" },
    activeTextColor: { type: ControlType.Color, title: "고른 탭 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "밑줄 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 0, min: 0, max: 40 },
    gap: { type: ControlType.Number, title: "탭과 내용 사이", defaultValue: 16, min: 0, max: 64 },
})
