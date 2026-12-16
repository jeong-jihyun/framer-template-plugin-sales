// 공지 띠 (LAYOUT BENCH 무료 플러그인) v1.0
// 화면 맨 위의 한 줄 공지. 손님이 닫으면 그 브라우저에서는 다시 나오지 않고, 보일 기간이 끝나면 저절로 사라진다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const KST = 9 * 60 * 60 * 1000 // 한국은 서머타임이 없어 늘 UTC+9
const seoulDate = (d) => new Date(d.getTime() + KST).toISOString().slice(0, 10)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "").trim())
// 글이나 기간을 바꾸면 새 공지로 보고 닫은 손님에게도 다시 보인다.
function noticeKey(parts) {
    let h = 5381
    for (const c of parts.join("|")) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
    return "lb-notice-" + h.toString(36)
}
// 자바스크립트 주소처럼 위험한 링크는 받지 않는다.
const safeLink = (s) => {
    const v = String(s || "").trim()
    return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(v) ? v : ""
}
function Close() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 */
export default function NoticeBar(props) {
    const { text, link, linkText, startDate, endDate, closable, closeLabel, align, font, color, textColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const start = String(startDate || "").trim()
    const end = String(endDate || "").trim()
    const key = noticeKey([String(text || ""), String(link || ""), start, end])
    // 기간과 닫은 기록은 손님 기기에서만 알 수 있어, 그린 뒤에 보일지 정한다.
    const [show, setShow] = useState(false)
    const [today, setToday] = useState("")
    useEffect(() => {
        setToday(seoulDate(new Date()))
        if (onCanvas) return
        const timer = setInterval(() => setToday(seoulDate(new Date())), 60000) // 밤 12시가 지나면 기간을 다시 본다
        return () => clearInterval(timer)
    }, [onCanvas])
    useEffect(() => {
        let closed = false
        try {
            closed = window.localStorage.getItem(key) === "1"
        } catch (e) {} // 저장이 막혀도 공지는 보인다
        setShow(!closed)
    }, [key])

    const inPeriod = (d) => (!isDate(start) || d >= start) && (!isDate(end) || d <= end)
    const url = safeLink(link)
    const message = String(text || "").trim()
    const visible = onCanvas || (show && today && inPeriod(today) && message)
    if (!visible) return null

    const hide = () => {
        if (onCanvas) return
        try {
            window.localStorage.setItem(key, "1")
        } catch (e) {}
        setShow(false)
    }
    const notes = []
    if (onCanvas) {
        if (!message) notes.push("오른쪽 칸에 공지 글을 넣어 주세요.")
        if ((start && !isDate(start)) || (end && !isDate(end))) notes.push("날짜는 2026-12-25처럼 적어 주세요.")
        if (link && !url) notes.push("링크는 https:// 로 시작하는 주소만 받아요.")
        if (today && !inPeriod(today)) notes.push("오늘은 보일 기간이 아니라서 게시한 화면에서는 안 보여요.")
    }

    return (
        <div className="lbf-notice" role="region" aria-label="공지" style={{ ...style, fontSize: 15, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-notice a:focus-visible,.lbf-notice button:focus-visible{outline:3px solid ${textColor};outline-offset:-3px}`}</style>
            <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, padding: closable ? "4px 4px 4px 16px" : "4px 16px" }}>
                <p style={{ flex: 1, minWidth: 0, margin: "6px 0", textAlign: align, overflowWrap: "anywhere" }}>
                    {message || (onCanvas ? "공지 글" : "")}
                    {url && linkText ? (
                        <>
                            {" "}
                            <a href={url} style={{ color: "inherit", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, display: "inline-block", padding: "2px 0" }}>
                                {linkText}
                            </a>
                        </>
                    ) : null}
                </p>
                {closable && (
                    <button
                        type="button"
                        onClick={hide}
                        aria-label={closeLabel}
                        style={{ flex: "none", width: 44, height: 44, display: "grid", placeItems: "center", padding: 0, border: 0, borderRadius: Math.min(radius, 22), background: "transparent", color: "inherit", cursor: "pointer" }}
                    >
                        <Close />
                    </button>
                )}
            </div>
            {notes.length > 0 && <div style={{ padding: "0 16px 8px", fontSize: 13 }}>{notes.join(" ")}</div>}
        </div>
    )
}

NoticeBar.defaultProps = {
    text: "공지 글을 여기에 적어 주세요.",
    link: "",
    linkText: "자세히 보기",
    startDate: "",
    endDate: "",
    closable: true,
    closeLabel: "공지 닫기",
    align: "center",
    color: "#FFE45C",
    textColor: "#24281C",
    radius: 0,
}

addPropertyControls(NoticeBar, {
    text: { type: ControlType.String, title: "공지 글", defaultValue: "공지 글을 여기에 적어 주세요.", displayTextArea: true },
    link: { type: ControlType.Link, title: "링크" },
    linkText: { type: ControlType.String, title: "링크 글", defaultValue: "자세히 보기", description: "링크를 넣었을 때만 보여요." },
    startDate: { type: ControlType.String, title: "보이기 시작", placeholder: "2026-12-20 (비우면 바로)" },
    endDate: { type: ControlType.String, title: "보이기 끝", placeholder: "2026-12-31 (비우면 계속)", description: "한국 날짜로 이날 밤 12시까지 보여요." },
    closable: { type: ControlType.Boolean, title: "닫기 단추", defaultValue: true, enabledTitle: "있음", disabledTitle: "없음" },
    closeLabel: { type: ControlType.String, title: "닫기 단추 이름", defaultValue: "공지 닫기", description: "화면 읽기 프로그램이 읽어 주는 이름이에요.", hidden: (p) => !p.closable },
    align: { type: ControlType.Enum, title: "글 맞춤", options: ["left", "center"], optionTitles: ["왼쪽", "가운데"], defaultValue: "center", displaySegmentedControl: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFE45C" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 0, min: 0, max: 40 },
})
