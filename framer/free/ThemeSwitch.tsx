// 밝게·어둡게 (LAYOUT BENCH 무료 플러그인) v1.0
// 사이트를 밝게나 어둡게 바꾸는 단추. 처음에는 손님 기기 설정을 따르고, 손님이 고르면 그 브라우저에 기억된다.
/*
 * 사이트 전체 적용 방법 (등록 자료의 '알아 둘 점'을 줄이며 옮긴 자세한 설명)
 * - 사이트 전체가 바뀌려면 Framer 색 스타일에 어두운 색이 들어 있어야 합니다.
 * - Framer는 그 어두운 색을 '기기가 어두운 모드일 때'라는 조건으로 사이트에 넣는데, 이 단추는 그 조건을 손님이 고른 쪽으로 늘 맞거나 늘 틀리게 바꾸고, body에 data-framer-theme 표시와 color-scheme도 함께 붙입니다.
 * - 그래서 색 스타일을 쓰지 않고 색을 직접 적은 곳과 사진은 바뀌지 않습니다.
 * - 설정 칸의 두 벌 색은 페이지 맨 바깥 바탕(body)만 칠하므로, Framer에서 바탕을 칠한 칸 위에는 보이지 않습니다.
 * - 페이지가 처음 뜰 때는 기기 설정 색으로 그려지고, 저장된 선택이 다르면 곧바로 바뀌어 잠깐 깜빡일 수 있습니다.
 * - Framer가 페이지를 옮기며 스타일을 새 방식으로 넣으면 그 페이지의 일부 색이 안 바뀔 수 있어 게시한 사이트에서 꼭 확인해야 합니다.
 * - 편집 화면에서는 페이지를 건드리지 않고 단추 모양만 바뀝니다.
 */
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const STORE = "lb-theme"
const EVENT = "lb-theme" // 한 페이지에 단추가 여러 개여도 같은 상태를 보이게 한다
const STYLE_ID = "lb-theme-style"
const DARK_QUERY = "(prefers-color-scheme: dark)"
const SCHEME = /\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)/gi
const ALWAYS = "(min-width: 0px)"
const NEVER = "(max-width: 0px)"

// Framer 색 스타일에 넣은 '어두운 색'은 @media (prefers-color-scheme: dark) 안에 들어간다.
// 그 조건을 고른 쪽에 맞게 늘 맞음/늘 틀림으로 바꿔 기기 설정과 상관없이 한쪽 색이 쓰이게 한다.
function flipRules(rules, theme) {
    if (!rules) return
    for (const rule of Array.from(rules) as any[]) {
        if (rule && rule.media && typeof rule.media.mediaText === "string") {
            if (rule.__lbScheme === undefined) rule.__lbScheme = /prefers-color-scheme/i.test(rule.media.mediaText) ? rule.media.mediaText : null
            if (rule.__lbScheme) rule.media.mediaText = rule.__lbScheme.replace(SCHEME, (_m, s) => (s.toLowerCase() === theme ? ALWAYS : NEVER))
        }
        if (rule && rule.cssRules) flipRules(rule.cssRules, theme)
    }
}
function applyToPage(theme, paint, colors) {
    const root = document.documentElement
    root.setAttribute("data-lb-theme", theme)
    if (document.body) document.body.setAttribute("data-framer-theme", theme)
    root.style.colorScheme = theme // 스크롤 막대와 입력 칸도 따라 바뀐다
    for (const sheet of Array.from(document.styleSheets || []) as any[]) {
        try {
            flipRules(sheet.cssRules, theme)
        } catch (e) {} // 다른 주소에서 온 스타일은 읽을 수 없어 건너뛴다
    }
    let tag = document.getElementById(STYLE_ID)
    if (!tag) {
        tag = document.createElement("style")
        tag.id = STYLE_ID
        document.head.appendChild(tag)
    }
    tag.textContent = paint
        ? `html[data-lb-theme="light"] body{background:${colors.lightBg};color:${colors.lightText}}html[data-lb-theme="dark"] body{background:${colors.darkBg};color:${colors.darkText}}`
        : ""
}
function Sun() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <circle cx="12" cy="12" r="4.2" fill="currentColor" />
            <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    )
}
function Moon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 150
 */
export default function ThemeSwitch(props) {
    const { label, toDarkText, toLightText, showText, paintPage, lightBg, lightText, darkBg, darkText, font, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [theme, setTheme] = useState("light")
    const colors = { lightBg, lightText, darkBg, darkText }

    useEffect(() => {
        if (onCanvas) return
        let saved = ""
        try {
            const v = window.localStorage.getItem(STORE)
            if (v === "light" || v === "dark") saved = v
        } catch (e) {} // 저장이 막혀도 이번 방문 동안은 바꿀 수 있다
        let mq = null
        try {
            mq = window.matchMedia ? window.matchMedia(DARK_QUERY) : null
        } catch (e) {}
        const first = saved || (mq && mq.matches ? "dark" : "light")
        setTheme(first)
        applyToPage(first, paintPage, colors)
        // 손님이 아직 고르지 않았으면 기기 설정이 바뀔 때 따라간다.
        const onSystem = (e) => {
            let chosen = ""
            try {
                chosen = window.localStorage.getItem(STORE) || ""
            } catch (err) {}
            if (chosen) return
            const t = e.matches ? "dark" : "light"
            setTheme(t)
            applyToPage(t, paintPage, colors)
        }
        const sync = (e) => {
            const t = e && e.detail
            if (t === "light" || t === "dark") setTheme(t)
        }
        if (mq && mq.addEventListener) mq.addEventListener("change", onSystem)
        window.addEventListener(EVENT, sync)
        // Framer가 페이지를 옮기며 새 스타일을 붙이면 다시 맞춘다.
        let obs = null
        if (typeof MutationObserver !== "undefined") {
            obs = new MutationObserver(() => {
                const cur = document.documentElement.getAttribute("data-lb-theme")
                if (cur === "light" || cur === "dark") {
                    for (const sheet of Array.from(document.styleSheets || []) as any[]) {
                        try {
                            flipRules(sheet.cssRules, cur)
                        } catch (err) {}
                    }
                }
            })
            obs.observe(document.head, { childList: true })
        }
        return () => {
            if (mq && mq.removeEventListener) mq.removeEventListener("change", onSystem)
            window.removeEventListener(EVENT, sync)
            if (obs) obs.disconnect()
        }
    }, [onCanvas, paintPage, lightBg, lightText, darkBg, darkText])

    const toggle = () => {
        const next = theme === "dark" ? "light" : "dark"
        setTheme(next)
        if (onCanvas) return
        applyToPage(next, paintPage, colors)
        try {
            window.localStorage.setItem(STORE, next)
        } catch (e) {}
        try {
            window.dispatchEvent(new CustomEvent(EVENT, { detail: next }))
        } catch (e) {}
    }
    const dark = theme === "dark"
    const bg = dark ? darkBg : lightBg
    const fg = dark ? darkText : lightText
    const word = dark ? toLightText || "밝게 보기" : toDarkText || "어둡게 보기"

    return (
        <div className="lbf-theme" style={{ ...style, display: "inline-block", maxWidth: "100%" }}>
            <style>{`.lbf-theme button:focus-visible{outline:3px solid ${fg};outline-offset:3px}@media (prefers-reduced-motion: no-preference){.lbf-theme button{transition:background .2s,color .2s}}`}</style>
            <button
                type="button"
                aria-pressed={showText ? undefined : dark}
                aria-label={showText ? undefined : label || "어둡게 보기"}
                title={showText ? undefined : word}
                onClick={toggle}
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    minWidth: 44,
                    minHeight: 44,
                    maxWidth: "100%",
                    boxSizing: "border-box",
                    padding: showText ? "8px 14px" : 0,
                    border: `2px solid ${fg}`,
                    borderRadius: radius,
                    background: bg,
                    color: fg,
                    fontSize: 15,
                    lineHeight: 1.3,
                    ...font,
                    fontWeight: 700,
                    cursor: "pointer",
                    overflowWrap: "anywhere",
                }}
            >
                {dark ? <Sun /> : <Moon />}
                {showText && <span style={{ minWidth: 0 }}>{word}</span>}
            </button>
            {onCanvas && <div style={{ marginTop: 6, fontSize: 12, color: "#24281C" }}>게시한 화면에서 누르면 사이트 색이 바뀌어요.</div>}
        </div>
    )
}

ThemeSwitch.defaultProps = {
    label: "어둡게 보기",
    toDarkText: "어둡게 보기",
    toLightText: "밝게 보기",
    showText: true,
    paintPage: true,
    lightBg: "#FFFFFF",
    lightText: "#24281C",
    darkBg: "#1C1F17",
    darkText: "#F4F6EE",
    radius: 999,
}

addPropertyControls(ThemeSwitch, {
    showText: { type: ControlType.Boolean, title: "글 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "그림만" },
    toDarkText: { type: ControlType.String, title: "어둡게 바꾸는 글", defaultValue: "어둡게 보기", hidden: (p) => !p.showText },
    toLightText: { type: ControlType.String, title: "밝게 바꾸는 글", defaultValue: "밝게 보기", hidden: (p) => !p.showText },
    label: { type: ControlType.String, title: "단추 이름", defaultValue: "어둡게 보기", description: "그림만 보일 때 화면 읽기 프로그램이 읽어 줘요. 눌린 상태는 따로 알려 줘요.", hidden: (p) => p.showText },
    paintPage: { type: ControlType.Boolean, title: "페이지 바탕 칠하기", defaultValue: true, enabledTitle: "칠함", disabledTitle: "안 함", description: "색을 따로 정하지 않은 곳의 바탕과 글자를 아래 두 벌 색으로 칠해요." },
    lightBg: { type: ControlType.Color, title: "밝게: 바탕색", defaultValue: "#FFFFFF" },
    lightText: { type: ControlType.Color, title: "밝게: 글자색", defaultValue: "#24281C" },
    darkBg: { type: ControlType.Color, title: "어둡게: 바탕색", defaultValue: "#1C1F17" },
    darkText: { type: ControlType.Color, title: "어둡게: 글자색", defaultValue: "#F4F6EE" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 999, min: 0, max: 999 },
})
