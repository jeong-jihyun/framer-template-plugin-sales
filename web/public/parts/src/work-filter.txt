// 작업 고르기 (LAYOUT BENCH 무료 플러그인) v1.0
// 분야 단추를 누르면 작업이 걸러진다. 고른 분야는 주소(?field=분야)에 남아, 그 주소를 보내면 같은 화면이 열린다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const txt = (s) => String(s ?? "").trim()
const imgSrc = (img) => (typeof img === "string" ? img : img && typeof img.src === "string" ? img.src : "")
// 주소 칸 이름은 영문·숫자·-·_ 만 받는다.
const safeParam = (s) => (/^[A-Za-z0-9_-]{1,30}$/.test(txt(s)) ? txt(s) : "field")

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 720
 */
export default function WorkFilter(props) {
    const { works, allText, groupLabel, countText, emptyText, paramName, cardWidth, font, color, textColor, lineColor, pickColor, pickTextColor, cardColor, photoColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const param = safeParam(paramName)
    const list = (Array.isArray(works) ? works : []).filter((w) => w && (txt(w.title) || imgSrc(w.image)))
    const fields = []
    for (const w of list) {
        const f = txt(w.field)
        if (f && !fields.includes(f)) fields.push(f)
    }
    const [sel, setSel] = useState("")
    const cls = "lbf-works"

    // 주소의 분야를 읽는다(게시한 화면은 미리 그려 두므로 손님 기기에서 그린 뒤에). 뒤로 가기에도 맞춘다.
    useEffect(() => {
        if (onCanvas) return
        const read = () => {
            try {
                setSel(new URLSearchParams(window.location.search).get(param) || "")
            } catch (e) {}
        }
        read()
        window.addEventListener("popstate", read)
        return () => window.removeEventListener("popstate", read)
    }, [onCanvas, param])

    const choose = (f) => {
        setSel(f)
        if (onCanvas) return
        try {
            const url = new URL(window.location.href)
            if (f) url.searchParams.set(param, f)
            else url.searchParams.delete(param)
            window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
        } catch (e) {} // 주소를 못 바꿔도 거르기는 된다
    }
    const active = fields.includes(sel) ? sel : "" // 없는 분야가 주소에 있으면 전체를 보여 준다
    const shown = active ? list.filter((w) => txt(w.field) === active) : list
    const all = txt(allText) || "전체"
    const btn = (on) => ({
        minHeight: 44,
        minWidth: 44,
        padding: "8px 16px",
        border: `1px solid ${on ? pickColor : lineColor}`,
        borderRadius: 999,
        background: on ? pickColor : "transparent",
        color: on ? pickTextColor : textColor,
        font: "inherit",
        fontWeight: on ? 700 : 500,
        cursor: "pointer",
        maxWidth: "100%",
        overflowWrap: "anywhere" as const,
        boxSizing: "border-box" as const,
    })
    const minCard = Math.max(140, Math.min(480, Number(cardWidth) || 240))

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {fields.length > 0 && (
                <div role="group" aria-label={txt(groupLabel) || "분야 고르기"} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                    <button type="button" aria-pressed={!active} onClick={() => choose("")} style={btn(!active)}>
                        {all}
                    </button>
                    {fields.map((f) => (
                        <button key={f} type="button" aria-pressed={active === f} onClick={() => choose(f)} style={btn(active === f)}>
                            {f}
                        </button>
                    ))}
                </div>
            )}
            <p role="status" aria-live="polite" style={{ margin: "0 0 12px", fontSize: "0.9em" }}>
                {list.length > 0 ? String(countText || "").replace("{개수}", String(shown.length)) : ""}
            </p>
            {shown.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas && list.length === 0 ? "오른쪽 칸에 작업을 넣어 주세요." : emptyText}</p>
            ) : (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minCard}px), 1fr))`, gap: 16 }}>
                    {shown.map((w, i) => {
                        const src = imgSrc(w.image)
                        const meta = [txt(w.field), txt(w.year)].filter(Boolean).join(" · ")
                        return (
                            <li key={i + txt(w.title)} style={{ minWidth: 0, background: cardColor, borderRadius: radius, overflow: "hidden", border: `1px solid ${lineColor}` }}>
                                {src ? (
                                    <img src={src} alt={txt(w.title)} loading="lazy" style={{ display: "block", width: "100%", aspectRatio: "4 / 3", objectFit: "cover", background: photoColor }} />
                                ) : (
                                    <div aria-hidden="true" style={{ width: "100%", aspectRatio: "4 / 3", background: photoColor, display: "grid", placeItems: "center", fontSize: 13, color: textColor }}>
                                        {onCanvas ? "사진을 넣어 주세요" : ""}
                                    </div>
                                )}
                                <div style={{ padding: "10px 12px 12px" }}>
                                    {txt(w.title) && <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>{txt(w.title)}</p>}
                                    {meta && <p style={{ margin: "2px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{meta}</p>}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}

WorkFilter.defaultProps = {
    works: [
        { image: "", title: "예시 작업 1", field: "브랜딩", year: "2026" },
        { image: "", title: "예시 작업 2", field: "웹", year: "2026" },
        { image: "", title: "예시 작업 3", field: "브랜딩", year: "2025" },
        { image: "", title: "예시 작업 4", field: "사진", year: "2025" },
    ],
    allText: "전체",
    groupLabel: "분야 고르기",
    countText: "작업 {개수}개",
    emptyText: "이 분야의 작업은 아직 없어요.",
    paramName: "field",
    cardWidth: 240,
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    pickColor: "#24281C",
    pickTextColor: "#FFFFFF",
    cardColor: "#FFFFFF",
    photoColor: "#E3E6DA",
    radius: 14,
    padding: 0,
}

addPropertyControls(WorkFilter, {
    works: {
        type: ControlType.Array,
        title: "작업",
        defaultValue: WorkFilter.defaultProps.works,
        control: {
            type: ControlType.Object,
            controls: {
                image: { type: ControlType.Image, title: "사진" },
                title: { type: ControlType.String, title: "작업 이름", defaultValue: "" },
                field: { type: ControlType.String, title: "분야", defaultValue: "", placeholder: "예: 브랜딩", description: "같은 글자로 적은 작업끼리 묶여요." },
                year: { type: ControlType.String, title: "연도", defaultValue: "", placeholder: "2026" },
            },
        },
    },
    allText: { type: ControlType.String, title: "전체 단추 글", defaultValue: "전체" },
    groupLabel: { type: ControlType.String, title: "분야 단추 묶음 이름", defaultValue: "분야 고르기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    countText: { type: ControlType.String, title: "개수 글", defaultValue: "작업 {개수}개", description: "{개수} 자리에 보이는 작업 수가 들어가요." },
    emptyText: { type: ControlType.String, title: "작업이 없을 때 글", defaultValue: "이 분야의 작업은 아직 없어요." },
    paramName: { type: ControlType.String, title: "주소 칸 이름", defaultValue: "field", description: "주소 끝에 ?field=브랜딩처럼 붙어요. 영문·숫자만 적어요." },
    cardWidth: { type: ControlType.Number, title: "카드 최소 폭", defaultValue: 240, min: 140, max: 480, step: 10 },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    pickColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#24281C" },
    pickTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#FFFFFF" },
    cardColor: { type: ControlType.Color, title: "카드 바탕색", defaultValue: "#FFFFFF" },
    photoColor: { type: ControlType.Color, title: "사진 없을 때 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 0, min: 0, max: 40 },
})
