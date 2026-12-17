// 공유하기 (LAYOUT BENCH 무료 플러그인) v1.0
// 폰에서는 기기의 공유 창을 열고, 공유 창이 없는 PC에서는 주소 복사 단추를 보여 준다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// http(s) 주소만 받는다. 비었거나 잘못 적었으면 지금 페이지 주소를 쓴다.
function pageUrl(custom) {
    const v = String(custom || "").trim()
    if (/^https?:\/\//i.test(v)) return v
    try {
        return window.location.href
    } catch (e) {
        return ""
    }
}
async function copyText(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text)
            return true
        }
    } catch (e) {}
    const back = document.activeElement as HTMLElement | null
    try {
        const area = document.createElement("textarea")
        area.value = text
        area.setAttribute("readonly", "")
        area.style.cssText = "position:fixed;top:0;left:0;opacity:0"
        document.body.appendChild(area)
        area.select()
        const ok = document.execCommand("copy")
        area.remove()
        if (back && back.focus) back.focus()
        return ok
    } catch (e) {
        if (back && back.focus) back.focus()
        return false
    }
}
function ShareIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}
function LinkIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ShareLinks(props) {
    const { showShare, showCopy, shareText, copyText: copyLabel, doneText, selectText, url, shareTitle, shareMessage, font, color, textColor, buttonColor, buttonTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [canShare, setCanShare] = useState(false)
    const [msg, setMsg] = useState("")
    const [link, setLink] = useState("")
    const urlRef = useRef(null)
    const timer = useRef(null)

    // 공유 창이 있는지는 손님 기기에서만 알 수 있다.
    useEffect(() => {
        try {
            setCanShare(typeof navigator.share === "function")
        } catch (e) {}
        return () => clearTimeout(timer.current)
    }, [])
    // 복사가 막히면 주소 글자를 골라 둔다.
    useEffect(() => {
        if (msg !== "select" || !urlRef.current) return
        const r = document.createRange()
        r.selectNodeContents(urlRef.current)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(r)
    }, [msg])

    const say = (m, ms) => {
        setMsg(m)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setMsg(""), ms)
    }
    const copy = async () => {
        if (onCanvas) return
        const u = pageUrl(url)
        setLink(u)
        const ok = u ? await copyText(u) : false
        say(ok ? "copied" : "select", ok ? 3000 : 15000)
    }
    const share = async () => {
        if (onCanvas) return
        const u = pageUrl(url)
        let title = String(shareTitle || "").trim()
        if (!title) {
            try {
                title = document.title
            } catch (e) {}
        }
        const data: any = { url: u }
        if (title) data.title = title
        if (String(shareMessage || "").trim()) data.text = String(shareMessage).trim()
        try {
            await navigator.share(data)
        } catch (e) {
            if (e && e.name === "AbortError") return // 손님이 공유 창을 닫음
            await copy() // 공유가 안 되면 주소 복사로 넘어간다
        }
    }

    // 공유 단추는 공유 창이 있을 때만. 주소 복사는 켜 두었거나, 공유 창이 없으면 늘 보인다.
    const shareOn = showShare && (onCanvas || canShare)
    const copyOn = showCopy || !shareOn
    const btn = {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        flex: "1 1 140px",
        minWidth: 44,
        minHeight: 44,
        maxWidth: "100%",
        boxSizing: "border-box" as const,
        padding: "8px 16px",
        border: 0,
        borderRadius: Math.max(0, radius - 4),
        background: buttonColor,
        color: buttonTextColor,
        font: "inherit",
        fontWeight: 700,
        cursor: "pointer",
        overflowWrap: "anywhere" as const,
    }

    return (
        <div className="lbf-share" style={{ ...style, fontSize: 15, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", minWidth: 0, padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-share button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minWidth: 0 }}>
                {shareOn && (
                    <button type="button" onClick={share} style={btn}>
                        <ShareIcon />
                        <span style={{ minWidth: 0 }}>{shareText || "공유하기"}</span>
                    </button>
                )}
                {copyOn && (
                    <button type="button" onClick={copy} style={btn}>
                        <LinkIcon />
                        <span style={{ minWidth: 0 }}>{msg === "copied" ? doneText || "주소를 복사했어요" : copyLabel || "주소 복사"}</span>
                    </button>
                )}
            </div>
            <p role="status" aria-live="polite" style={{ margin: msg ? "8px 0 0" : 0, fontSize: "0.88em", overflowWrap: "anywhere" }}>
                {msg === "copied" ? doneText || "주소를 복사했어요" : msg === "select" ? selectText || "복사가 막혀 주소를 골라 두었어요. 직접 복사해 주세요." : ""}
            </p>
            {msg === "select" && link && (
                <p ref={urlRef} style={{ margin: "6px 0 0", fontSize: "0.88em", overflowWrap: "anywhere", userSelect: "text" }}>
                    {link}
                </p>
            )}
            {onCanvas && (
                <div style={{ marginTop: 6, fontSize: 12, overflowWrap: "anywhere" }}>
                    {showShare ? "공유 단추는 공유 창이 있는 기기(주로 폰)에서만 보이고, 없는 PC에서는 주소 복사가 대신 나와요." : "주소 복사 단추만 보여요."}
                    {url && !/^https?:\/\//i.test(String(url).trim()) ? " 주소는 https:// 로 시작해야 해요. 지금은 이 페이지 주소를 써요." : ""}
                </div>
            )}
        </div>
    )
}

ShareLinks.defaultProps = {
    showShare: true,
    showCopy: true,
    shareText: "공유하기",
    copyText: "주소 복사",
    doneText: "주소를 복사했어요",
    selectText: "복사가 막혀 주소를 골라 두었어요. 직접 복사해 주세요.",
    url: "",
    shareTitle: "",
    shareMessage: "",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    radius: 14,
    padding: 12,
}

addPropertyControls(ShareLinks, {
    showShare: { type: ControlType.Boolean, title: "공유 창 단추", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김", description: "공유 창이 없는 기기에서는 저절로 숨고 주소 복사가 나와요." },
    showCopy: { type: ControlType.Boolean, title: "주소 복사 단추", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    shareText: { type: ControlType.String, title: "공유 단추 글", defaultValue: "공유하기" },
    copyText: { type: ControlType.String, title: "복사 단추 글", defaultValue: "주소 복사" },
    doneText: { type: ControlType.String, title: "복사한 뒤 글", defaultValue: "주소를 복사했어요" },
    selectText: { type: ControlType.String, title: "복사가 막혔을 때 글", defaultValue: "복사가 막혀 주소를 골라 두었어요. 직접 복사해 주세요." },
    url: { type: ControlType.String, title: "공유할 주소", placeholder: "비우면 지금 페이지 주소", description: "https:// 로 시작하는 주소만 받아요." },
    shareTitle: { type: ControlType.String, title: "공유 제목", placeholder: "비우면 페이지 제목" },
    shareMessage: { type: ControlType.String, title: "공유 글", placeholder: "비우면 주소만", displayTextArea: true },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "단추 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 12, min: 0, max: 40 },
})
