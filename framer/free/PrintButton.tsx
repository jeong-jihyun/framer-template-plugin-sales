// 인쇄하기 (LAYOUT BENCH 무료 플러그인) v1.0
// 누르면 지금 페이지(메뉴판·안내)를 종이로 뽑는다. 인쇄 화면에서는 이 단추와 메뉴, 가게가 고른 부분이 빠진다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// 레이어 이름을 CSS 안에 넣어도 안전하게 다듬는다.
const cleanName = (s) =>
    String(s || "")
        .replace(/[<>{}\\"\n\r]/g, "")
        .trim()
function Printer() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M7 8V3.5h10V8M7 16.5H4.5v-7A1.5 1.5 0 0 1 6 8h12a1.5 1.5 0 0 1 1.5 1.5v7H17M7 13.5h10v7H7z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 */
export default function PrintButton(props) {
    const { text, hideMenu, hideFooter, hideNames, noPrintText, font, color, textColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [msg, setMsg] = useState("")

    const hide = [".lbf-print"]
    if (hideMenu) hide.push("nav", "header", "[role=navigation]", "[role=banner]", "[data-framer-name=Nav]", "[data-framer-name=Navigation]", "[data-framer-name=Menu]", "[data-framer-name=Header]")
    if (hideFooter) hide.push("footer", "[role=contentinfo]", "[data-framer-name=Footer]")
    for (const raw of hideNames || []) {
        const n = cleanName(raw)
        if (n) hide.push(`[data-framer-name="${n}"]`)
    }
    // Ctrl+P 로 인쇄해도 같은 부분이 빠지도록 늘 넣어 둔다.
    const css = `@media print{${hide.join(",")}{display:none!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}.lbf-print button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`

    const print = () => {
        if (onCanvas) return
        try {
            if (typeof window.print !== "function") throw new Error("no print")
            window.print()
            setMsg("")
        } catch (e) {
            setMsg(noPrintText)
        }
    }

    return (
        <span className="lbf-print" style={{ ...style, fontSize: 16, lineHeight: 1.4, ...font, display: "inline-flex", flexDirection: "column", alignItems: "flex-start", gap: 6, maxWidth: "100%", minWidth: 0 }}>
            <style>{css}</style>
            <button
                type="button"
                onClick={print}
                style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 44, minWidth: 44, maxWidth: "100%", padding: "8px 18px", border: 0, borderRadius: radius, background: color, color: textColor, font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" }}
            >
                <Printer />
                {text || "인쇄하기"}
            </button>
            <span role="status" aria-live="polite" style={{ fontSize: "0.85em", overflowWrap: "anywhere" }}>
                {msg}
            </span>
            {onCanvas && (hideNames || []).length > 0 ? <span style={{ fontSize: 12 }}>인쇄할 때 빠지는 레이어: {(hideNames || []).map(cleanName).filter(Boolean).join(", ")}</span> : null}
        </span>
    )
}

PrintButton.defaultProps = {
    text: "인쇄하기",
    hideMenu: true,
    hideFooter: false,
    hideNames: [],
    noPrintText: "이 브라우저에서는 인쇄 단추가 안 돼요. 브라우저 메뉴에서 인쇄를 골라 주세요.",
    color: "#FFE45C",
    textColor: "#24281C",
    radius: 999,
}

addPropertyControls(PrintButton, {
    text: { type: ControlType.String, title: "단추 글", defaultValue: "인쇄하기" },
    hideMenu: { type: ControlType.Boolean, title: "메뉴 빼고 인쇄", defaultValue: true, enabledTitle: "뺌", disabledTitle: "넣음", description: "nav·header 태그나 이름이 Nav·Menu·Header인 레이어를 빼요." },
    hideFooter: { type: ControlType.Boolean, title: "맨 아래 빼고 인쇄", defaultValue: false, enabledTitle: "뺌", disabledTitle: "넣음", description: "footer 태그나 이름이 Footer인 레이어를 빼요." },
    hideNames: { type: ControlType.Array, title: "숨길 부분", control: { type: ControlType.String, placeholder: "레이어 이름" }, description: "인쇄에서 뺄 레이어의 이름을 왼쪽 레이어 목록에 보이는 그대로 적어 주세요." },
    noPrintText: { type: ControlType.String, title: "인쇄가 안 될 때 글", defaultValue: "이 브라우저에서는 인쇄 단추가 안 돼요. 브라우저 메뉴에서 인쇄를 골라 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "단추 색", defaultValue: "#FFE45C" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 999, min: 0, max: 999 },
})
