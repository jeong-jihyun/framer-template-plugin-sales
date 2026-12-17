// 최근에 본 것 (LAYOUT BENCH 무료 플러그인) v1.0
// 상품 페이지에 놓으면 그 상품을 이 손님의 브라우저에만 기록하고, 최근에 본 상품을 정한 개수만큼 보여 준다. 지우기를 누르면 기록이 사라진다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KEY = "lb-recent-views"
const EVENT = "lb-recent-views-change"
const KEEP = 20 // 기기에 남겨 둘 최대 개수

// 저장된 기록을 읽는다. 다른 곳에서 고친 값이라도 이 사이트 안 주소만 받는다.
function readList() {
    try {
        const v = JSON.parse(window.localStorage.getItem(KEY) || "[]")
        if (!Array.isArray(v)) return []
        return v
            .filter((it) => it && typeof it.link === "string" && /^\/(?!\/)/.test(it.link) && typeof it.name === "string")
            .map((it) => ({ link: it.link, name: it.name.slice(0, 120), image: typeof it.image === "string" && /^(https:\/\/|\/(?!\/))/.test(it.image) ? it.image : "" }))
            .slice(0, KEEP)
    } catch (e) {
        return []
    }
}
function writeList(list) {
    try {
        if (list.length) window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, KEEP)))
        else window.localStorage.removeItem(KEY)
    } catch (e) {}
    try {
        window.dispatchEvent(new Event(EVENT)) // 같은 페이지의 다른 '최근에 본 것'도 바로 바뀌게
    } catch (e) {}
}
const here = () => window.location.pathname + window.location.search

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function RecentViews(props) {
    const { record, itemName, itemImage, show, title, count, clearText, emptyText, noteText, font, color, textColor, cardColor, buttonColor, buttonTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const max = Math.max(1, Math.min(12, Math.round(Number(count) || 4)))
    const [list, setList] = useState([])
    const [current, setCurrent] = useState("")
    const image = itemImage && typeof itemImage === "object" ? itemImage.src : typeof itemImage === "string" ? itemImage : ""

    useEffect(() => {
        if (onCanvas) return
        const link = here()
        setCurrent(link)
        const refresh = () => setList(readList())
        if (record) {
            const name = String(itemName || "").trim() || String(document.title || "").trim() || link
            const img = /^(https:\/\/|\/(?!\/))/.test(image || "") ? image : ""
            writeList([{ link, name, image: img }, ...readList().filter((it) => it.link !== link)])
        }
        refresh()
        const onStorage = (e) => {
            if (!e || !e.key || e.key === KEY) refresh()
        }
        window.addEventListener(EVENT, refresh)
        window.addEventListener("storage", onStorage)
        return () => {
            window.removeEventListener(EVENT, refresh)
            window.removeEventListener("storage", onStorage)
        }
    }, [onCanvas, record, itemName, image])

    if (!show) return onCanvas ? <div style={{ ...style, padding: 8, fontSize: 12, color: "#24281C", background: "#FFFFFF" }}>이 페이지를 기록만 해요. 게시한 화면에서는 보이지 않아요.</div> : null

    // 편집 화면에서는 기록을 읽지 않고 모양만 보여 준다.
    const items = onCanvas ? Array.from({ length: max }, (_, i) => ({ link: "#", name: `상품 이름 ${i + 1}`, image: "" })) : list.filter((it) => it.link !== current).slice(0, max)
    const clear = () => {
        if (onCanvas) return
        writeList([])
        setList([])
    }

    return (
        <section className="lbf-recent" aria-label={title || "최근에 본 상품"} style={{ ...style, fontSize: 15, lineHeight: 1.45, ...font, width: "100%", minWidth: 0, boxSizing: "border-box", padding: 16, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-recent a:focus-visible,.lbf-recent button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                {title ? <h2 style={{ margin: 0, fontSize: "1.1em", minWidth: 0, overflowWrap: "anywhere" }}>{title}</h2> : <span />}
                {items.length > 0 && clearText ? (
                    <button
                        type="button"
                        onClick={clear}
                        style={{ minHeight: 44, minWidth: 44, padding: "8px 14px", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", maxWidth: "100%", overflowWrap: "anywhere" }}
                    >
                        {clearText}
                    </button>
                ) : null}
            </div>
            {items.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{emptyText || "아직 본 상품이 없어요."}</p>
            ) : (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(140px, 100%), 1fr))", gap: 10 }}>
                    {items.map((it, i) => (
                        <li key={it.link + i} style={{ minWidth: 0 }}>
                            <a
                                href={it.link}
                                onClick={onCanvas ? (e) => e.preventDefault() : undefined}
                                style={{ display: "flex", flexDirection: "column", gap: 6, minHeight: 44, height: "100%", boxSizing: "border-box", padding: 8, borderRadius: Math.min(radius, 16), background: cardColor, color: "inherit", textDecoration: "none" }}
                            >
                                {it.image ? (
                                    <img src={it.image} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", borderRadius: Math.min(radius, 10), display: "block" }} />
                                ) : (
                                    <span aria-hidden="true" style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: Math.min(radius, 10), background: "#E3E6DA", display: "block" }} />
                                )}
                                <span style={{ minWidth: 0, overflowWrap: "anywhere", fontWeight: 600 }}>{it.name}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            )}
            {noteText ? <p style={{ margin: "10px 0 0", fontSize: "0.85em", overflowWrap: "anywhere" }}>{noteText}</p> : null}
        </section>
    )
}

RecentViews.defaultProps = {
    record: true,
    itemName: "",
    show: true,
    title: "최근에 본 상품",
    count: 4,
    clearText: "기록 지우기",
    emptyText: "아직 본 상품이 없어요.",
    noteText: "이 기기에만 저장돼요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    cardColor: "#FFFFFF",
    buttonColor: "#FFF4B8",
    buttonTextColor: "#24281C",
    radius: 14,
}

addPropertyControls(RecentViews, {
    record: { type: ControlType.Boolean, title: "이 페이지 기록", defaultValue: true, enabledTitle: "기록", disabledTitle: "안 함", description: "상품 페이지에서는 '기록'으로 두세요." },
    itemName: { type: ControlType.String, title: "이 페이지 상품 이름", placeholder: "비우면 페이지 제목", hidden: (p) => !p.record, description: "CMS 페이지라면 상품 이름 칸을 연결해 주세요." },
    itemImage: { type: ControlType.ResponsiveImage, title: "이 페이지 상품 그림", hidden: (p) => !p.record },
    show: { type: ControlType.Boolean, title: "목록 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    title: { type: ControlType.String, title: "제목", defaultValue: "최근에 본 상품" },
    count: { type: ControlType.Number, title: "보일 개수", defaultValue: 4, min: 1, max: 12, step: 1, displayStepper: true },
    clearText: { type: ControlType.String, title: "지우기 글자", defaultValue: "기록 지우기" },
    emptyText: { type: ControlType.String, title: "비었을 때 글", defaultValue: "아직 본 상품이 없어요." },
    noteText: { type: ControlType.String, title: "안내 글", defaultValue: "이 기기에만 저장돼요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    cardColor: { type: ControlType.Color, title: "카드 색", defaultValue: "#FFFFFF" },
    buttonColor: { type: ControlType.Color, title: "지우기 단추 색", defaultValue: "#FFF4B8" },
    buttonTextColor: { type: ControlType.Color, title: "지우기 단추 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
