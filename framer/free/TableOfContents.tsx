// 차례 (LAYOUT BENCH 무료 플러그인) v1.0
// 페이지 글의 제목(h2 등)을 모아 차례를 만든다. 누르면 그 제목으로 가고, 지금 읽는 곳이 표시된다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const SELECTORS = { h2: "h2", h2h3: "h2, h3", h1h3: "h1, h2, h3" }
const SAMPLE = [
    { id: "", text: "첫째 제목", level: 2 },
    { id: "", text: "둘째 제목", level: 2 },
    { id: "", text: "작은 제목", level: 3 },
]

// Framer는 화면 폭마다 다른 모양을 함께 만들어 두고 맞지 않는 것은 숨긴다. 숨겨진 제목은 빼야 두 번 나오지 않는다.
function isShown(el) {
    if (typeof el.checkVisibility === "function") return el.checkVisibility()
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        if (n.getAttribute("aria-hidden") === "true" || n.hidden) return false
        const cs = window.getComputedStyle(n)
        if (cs.display === "none" || cs.visibility === "hidden") return false
    }
    return true
}
function makeId(text, used) {
    const base =
        "toc-" +
        String(text)
            .trim()
            .toLowerCase()
            .replace(/[^0-9a-z가-힣]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 40)
    let id = base === "toc-" ? "toc-heading" : base
    let n = 2
    while (used.has(id) || document.getElementById(id)) id = `${base}-${n++}`
    return id
}
// 제목을 모은다. 아이디가 없는 제목에는 차례가 가리킬 아이디를 붙인다(이미 있는 아이디는 그대로 둔다).
function collect(selector, mine) {
    const used = new Set()
    const list = []
    for (const el of Array.from(document.querySelectorAll(selector)) as HTMLElement[]) {
        if (mine && mine.contains(el)) continue
        const text = (el.textContent || "").replace(/\s+/g, " ").trim()
        if (!text || !isShown(el)) continue
        if (!el.id) el.id = makeId(text, used)
        used.add(el.id)
        list.push({ id: el.id, text, level: Number(el.tagName.slice(1)) || 2 })
    }
    return list
}
const reducedMotion = () => {
    try {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    } catch (e) {
        return false
    }
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 280
 */
export default function TableOfContents(props) {
    const { title, levels, emptyText, offset, font, color, textColor, activeColor, activeTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const selector = SELECTORS[levels] || "h2"
    const gap = Math.max(0, Number(offset) || 0)
    const box = useRef(null)
    const [items, setItems] = useState(null) // null = 아직 찾는 중
    const [active, setActive] = useState("")

    // 제목 모으기. Framer가 화면을 늦게 채우거나 페이지를 옮겨도 다시 모은다.
    useEffect(() => {
        if (onCanvas) return
        let sig = ""
        let first = true
        const scan = () => {
            const list = collect(selector, box.current)
            const next = list.map((h) => h.level + h.id + h.text).join("|")
            if (first || next !== sig) {
                first = false
                sig = next
                setItems(list)
            }
        }
        scan()
        window.addEventListener("resize", scan)
        window.addEventListener("load", scan)
        let obs = null
        if (typeof MutationObserver !== "undefined") {
            obs = new MutationObserver((records) => {
                if (records.every((r) => box.current && box.current.contains(r.target))) return // 차례 자신이 바뀐 것은 무시
                scan()
            })
            obs.observe(document.body, { childList: true, subtree: true })
        }
        return () => {
            window.removeEventListener("resize", scan)
            window.removeEventListener("load", scan)
            if (obs) obs.disconnect()
        }
    }, [onCanvas, selector])

    // 지금 읽는 곳: 화면 위(가림 여백 아래)를 지난 마지막 제목. 끝까지 내리면 마지막 제목.
    useEffect(() => {
        if (onCanvas || !items || items.length === 0) return
        const pick = () => {
            const doc = document.documentElement
            const atEnd = (window.innerHeight || 0) + (window.scrollY || 0) >= (doc.scrollHeight || 0) - 2 && (doc.scrollHeight || 0) > (window.innerHeight || 0)
            let cur = ""
            for (const h of items) {
                const el = document.getElementById(h.id)
                if (el && el.getBoundingClientRect().top <= gap + 1) cur = h.id
            }
            if (atEnd) cur = items[items.length - 1].id
            setActive(cur)
        }
        pick()
        window.addEventListener("scroll", pick, { passive: true })
        window.addEventListener("resize", pick)
        return () => {
            window.removeEventListener("scroll", pick)
            window.removeEventListener("resize", pick)
        }
    }, [onCanvas, items, gap])

    const go = (e, id) => {
        e.preventDefault()
        if (onCanvas || !id) return
        const el = document.getElementById(id)
        if (!el) return
        const y = el.getBoundingClientRect().top + (window.scrollY || 0) - gap
        try {
            window.scrollTo({ top: Math.max(0, y), behavior: reducedMotion() ? "auto" : "smooth" })
        } catch (err) {
            window.scrollTo(0, Math.max(0, y))
        }
        // 키보드 선택도 그 제목으로 옮긴다.
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1")
        try {
            el.focus({ preventScroll: true })
        } catch (err) {
            el.focus()
        }
        try {
            window.history.replaceState(window.history.state, "", "#" + id)
        } catch (err) {}
        setActive(id)
    }

    const list = onCanvas ? SAMPLE : items || []
    const minLevel = list.reduce((m, h) => Math.min(m, h.level), 6)

    return (
        <nav
            ref={box}
            className="lbf-toc"
            aria-label={title || "차례"}
            style={{ ...style, fontSize: 15, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, padding, background: color, color: textColor, borderRadius: radius, border: `1px solid ${lineColor}` }}
        >
            <style>{`.lbf-toc a:focus-visible{outline:3px solid ${textColor};outline-offset:-3px}.lbf-toc a:hover{text-decoration:underline}`}</style>
            {title ? <p style={{ margin: "0 0 6px", fontWeight: 700, overflowWrap: "anywhere" }}>{title}</p> : null}
            {list.length > 0 ? (
                <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                    {list.map((h, i) => {
                        const on = !onCanvas && h.id === active
                        return (
                            <li key={h.id || i} style={{ margin: 0 }}>
                                <a
                                    href={h.id ? "#" + h.id : "#"}
                                    onClick={(e) => go(e, h.id)}
                                    aria-current={on ? "location" : undefined}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        minHeight: 44,
                                        boxSizing: "border-box",
                                        padding: `6px 10px 6px ${10 + (h.level - minLevel) * 16}px`,
                                        borderRadius: Math.max(0, radius - 6),
                                        borderLeft: `4px solid ${on ? activeTextColor : "transparent"}`,
                                        background: on ? activeColor : "transparent",
                                        color: on ? activeTextColor : "inherit",
                                        fontWeight: on ? 700 : h.level > minLevel ? 400 : 500,
                                        textDecoration: "none",
                                        overflowWrap: "anywhere",
                                        minWidth: 0,
                                    }}
                                >
                                    {h.text}
                                </a>
                            </li>
                        )
                    })}
                </ol>
            ) : items ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{emptyText || "이 페이지에서 제목을 찾지 못했어요."}</p>
            ) : null}
            {onCanvas && (
                <div style={{ marginTop: 6, fontSize: 12, overflowWrap: "anywhere" }}>
                    예시 차례예요. 게시한 화면에서는 이 페이지의 {selector.toUpperCase().replace(/, /g, "·")} 제목을 모아 보여 줘요. 글 상자의 태그를 제목(H2 등)으로 정해 주세요.
                </div>
            )}
        </nav>
    )
}

TableOfContents.defaultProps = {
    title: "차례",
    levels: "h2",
    emptyText: "이 페이지에서 제목을 찾지 못했어요.",
    offset: 80,
    color: "#FFFFFF",
    textColor: "#24281C",
    activeColor: "#FFF4B8",
    activeTextColor: "#24281C",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 14,
}

addPropertyControls(TableOfContents, {
    title: { type: ControlType.String, title: "제목", defaultValue: "차례", placeholder: "비우면 제목 없음" },
    levels: { type: ControlType.Enum, title: "모을 제목 크기", options: ["h2", "h2h3", "h1h3"], optionTitles: ["H2만", "H2와 H3", "H1부터 H3"], defaultValue: "h2", description: "Framer 글 상자의 태그(Tag)를 H2 등으로 정한 글만 모여요." },
    emptyText: { type: ControlType.String, title: "제목이 없을 때 글", defaultValue: "이 페이지에서 제목을 찾지 못했어요." },
    offset: { type: ControlType.Number, title: "위쪽 가림 여백", defaultValue: 80, min: 0, max: 300, unit: "px", description: "맨 위에 붙은 메뉴 높이만큼 적으면 제목이 메뉴에 가리지 않아요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    activeColor: { type: ControlType.Color, title: "지금 읽는 곳 색", defaultValue: "#FFF4B8" },
    activeTextColor: { type: ControlType.Color, title: "지금 읽는 곳 글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 14, min: 0, max: 40 },
})
