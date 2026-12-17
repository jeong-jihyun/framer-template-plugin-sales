// 자격·인증 보기 (LAYOUT BENCH 무료 플러그인) v1.0
// 자격 이름, 번호, 발급 기관을 목록으로 보여 준다. 그림을 넣은 자격은 누르면 크게 볼 수 있고, 그림이 없으면 글만으로 보인다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const imageSrc = (v) => String((v && typeof v === "object" ? v.src : v) || "").trim()
const clean = (s) => String(s || "").trim()
function Badge() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 2 }}>
            <circle cx="12" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M8.5 14 7 22l5-2.5 5 2.5-1.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
    )
}
function Close() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 560
 */
export default function CertList(props) {
    const { items, numberLabel, orgLabel, zoomText, closeText, font, color, textColor, subColor, lineColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (items || []).filter((c) => c && (clean(c.name) || clean(c.number) || clean(c.org) || imageSrc(c.image)))
    const [open, setOpen] = useState(-1)
    const opener = useRef(null)
    const closeRef = useRef(null)
    const shown = open >= 0 && open < list.length && !onCanvas ? list[open] : null
    const openIdx = shown ? open : -1
    const titleId = useId()

    // 창이 열리면 닫기 단추로 선택을 옮기고, Esc로 닫고, 닫으면 누른 단추로 선택을 되돌린다.
    useEffect(() => {
        if (openIdx < 0) return
        if (closeRef.current) closeRef.current.focus()
        const key = (e) => {
            if (e.key === "Escape") {
                e.preventDefault()
                setOpen(-1)
            } else if (e.key === "Tab" && closeRef.current) {
                e.preventDefault() // 창 안에서 누를 것은 닫기 단추 하나뿐이라 선택을 그 자리에 둔다
                closeRef.current.focus()
            }
        }
        document.addEventListener("keydown", key)
        return () => {
            document.removeEventListener("keydown", key)
            if (opener.current && opener.current.focus) opener.current.focus()
        }
    }, [openIdx])

    if (list.length === 0)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 자격이나 인증을 넣어 주세요.
            </div>
        ) : null

    const zoom = zoomText || "크게 보기"
    return (
        <div className="lbf-cert" style={{ ...style, fontSize: 16, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", color: textColor }}>
            <style>{`.lbf-cert button:focus-visible{outline:3px solid ${textColor || "#24281C"};outline-offset:3px}`}</style>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
                {list.map((c, i) => {
                    const src = imageSrc(c.image)
                    return (
                        <li key={i} style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 14, minWidth: 0, boxSizing: "border-box", padding: 16, background: color, border: `1px solid ${lineColor}`, borderRadius: radius }}>
                            {src ? (
                                <button
                                    type="button"
                                    aria-label={`${clean(c.name) || "자격"} ${zoom}`}
                                    onClick={(e) => {
                                        if (onCanvas) return
                                        opener.current = e.currentTarget
                                        setOpen(i)
                                    }}
                                    style={{ flex: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 88, minHeight: 44, padding: 4, border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), background: "transparent", color: "inherit", font: "inherit", fontSize: 13, cursor: "zoom-in" }}
                                >
                                    <img src={src} alt="" style={{ display: "block", width: 80, height: 80, objectFit: "contain" }} />
                                    <span>{zoom}</span>
                                </button>
                            ) : (
                                <Badge />
                            )}
                            <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                                {clean(c.name) && <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>{clean(c.name)}</p>}
                                {clean(c.number) && (
                                    <p style={{ margin: "4px 0 0", color: subColor, overflowWrap: "anywhere" }}>
                                        {numberLabel ? numberLabel + " " : ""}
                                        {clean(c.number)}
                                    </p>
                                )}
                                {clean(c.org) && (
                                    <p style={{ margin: "2px 0 0", color: subColor, overflowWrap: "anywhere" }}>
                                        {orgLabel ? orgLabel + " " : ""}
                                        {clean(c.org)}
                                    </p>
                                )}
                            </div>
                        </li>
                    )
                })}
            </ul>
            {shown && (
                <div
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setOpen(-1)
                    }}
                    style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", padding: 16, boxSizing: "border-box", background: "rgba(20,22,16,0.72)" }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        style={{ position: "relative", width: "min(100%, 760px)", maxHeight: "calc(100vh - 32px)", overflow: "auto", boxSizing: "border-box", padding: 16, background: color || "#FFFFFF", color: textColor || "#24281C", borderRadius: radius }}
                    >
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <p id={titleId} style={{ flex: 1, minWidth: 0, margin: "10px 0", fontWeight: 700, overflowWrap: "anywhere" }}>
                                {clean(shown.name) || zoom}
                            </p>
                            <button
                                ref={closeRef}
                                type="button"
                                onClick={() => setOpen(-1)}
                                aria-label={closeText || "닫기"}
                                style={{ flex: "none", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: 22, background: "transparent", color: "inherit", cursor: "pointer" }}
                            >
                                <Close />
                            </button>
                        </div>
                        <img src={imageSrc(shown.image)} alt={[clean(shown.name), clean(shown.number)].filter(Boolean).join(" ")} style={{ display: "block", width: "100%", maxHeight: "70vh", objectFit: "contain" }} />
                    </div>
                </div>
            )}
        </div>
    )
}

CertList.defaultProps = {
    items: [
        { name: "예시 자격 이름", number: "0000-0000", org: "예시 기관" },
        { name: "예시 인증 이름", number: "0000-0001", org: "예시 기관" },
    ],
    numberLabel: "번호",
    orgLabel: "발급 기관",
    zoomText: "크게 보기",
    closeText: "닫기",
    color: "#FFFFFF",
    textColor: "#24281C",
    subColor: "#4A5040",
    lineColor: "#E3E6DA",
    radius: 14,
}

addPropertyControls(CertList, {
    items: {
        type: ControlType.Array,
        title: "자격·인증",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", placeholder: "예시 자격 이름" },
                number: { type: ControlType.String, title: "번호", placeholder: "0000-0000" },
                org: { type: ControlType.String, title: "기관", placeholder: "예시 기관" },
                image: { type: ControlType.ResponsiveImage, title: "그림", description: "자격증 사진이나 스캔. 개인 주민번호 같은 정보는 가리고 넣어 주세요. 없으면 글만 보여요." },
            },
        },
        defaultValue: [
            { name: "예시 자격 이름", number: "0000-0000", org: "예시 기관" },
            { name: "예시 인증 이름", number: "0000-0001", org: "예시 기관" },
        ],
    },
    numberLabel: { type: ControlType.String, title: "번호 앞 글", defaultValue: "번호" },
    orgLabel: { type: ControlType.String, title: "기관 앞 글", defaultValue: "발급 기관" },
    zoomText: { type: ControlType.String, title: "크게 보기 글", defaultValue: "크게 보기" },
    closeText: { type: ControlType.String, title: "닫기 단추 이름", defaultValue: "닫기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    subColor: { type: ControlType.Color, title: "번호·기관 글자색", defaultValue: "#4A5040" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
