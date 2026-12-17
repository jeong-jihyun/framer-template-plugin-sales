// 떠 있는 문의 단추 (LAYOUT BENCH 무료 플러그인) v1.0
// 화면 오른쪽 아래의 단추를 누르면 전화, 카카오톡, 메일이 펼쳐진다. 페이지 끝에 여백을 더해 본문의 마지막 버튼을 가리지 않는다.
import { useEffect, useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const BUTTON = 56 // 떠 있는 단추 높이
const GAP = 16 // 화면 끝과 단추 사이
const SPACE = BUTTON + GAP + 16 // 페이지 끝에 더할 여백: 단추가 차지하는 높이보다 조금 더

const clean = (s) => String(s || "").trim()
// 카카오톡 채널처럼 바깥 주소는 https:// 만 받는다.
const webLink = (s) => (/^https:\/\//i.test(clean(s)) ? clean(s) : "")
const isMail = (s) => /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(clean(s))

function Chat() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M4 5.5h16v10H9l-4.5 4v-4H4Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
    )
}
function Close() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
    )
}
const ICONS = {
    phone: "M6.6 3.5 9 3l1.6 4.2-2 1.4a12 12 0 0 0 6.8 6.8l1.4-2L21 15l-.5 2.4a2.5 2.5 0 0 1-2.6 2C10.3 19 5 13.7 4.6 6.1a2.5 2.5 0 0 1 2-2.6Z",
    talk: "M12 4c-4.7 0-8.5 3-8.5 6.6 0 2.3 1.5 4.3 3.8 5.5L6.5 20l4.2-2.8c.4 0 .9.1 1.3.1 4.7 0 8.5-3 8.5-6.6S16.7 4 12 4Z",
    mail: "M3.5 6h17v12h-17Zm0 .5 8.5 6.5 8.5-6.5",
}
function Icon({ kind }) {
    const line = kind === "mail"
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d={ICONS[kind]} fill={line ? "none" : "currentColor"} stroke={line ? "currentColor" : "none"} strokeWidth="2" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 160
 */
export default function ContactDock(props) {
    const { showPhone, phone, phoneLabel, showKakao, kakao, kakaoLabel, showMail, mail, mailLabel, buttonText, closeText, keepSpace, font, color, textColor, panelColor, panelTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [open, setOpen] = useState(false)
    const rootRef = useRef(null)
    const mainRef = useRef(null)
    const uid = useId()

    const digits = String(phone || "").replace(/[^0-9+]/g, "")
    const links = []
    if (showPhone && digits.replace("+", "").length >= 3) links.push({ kind: "phone", href: `tel:${digits}`, label: phoneLabel || "전화", sub: clean(phone) })
    if (showKakao && webLink(kakao)) links.push({ kind: "talk", href: webLink(kakao), label: kakaoLabel || "카카오톡", sub: "", out: true })
    if (showMail && isMail(mail)) links.push({ kind: "mail", href: `mailto:${clean(mail)}`, label: mailLabel || "메일", sub: clean(mail) })
    const active = !onCanvas && links.length > 0

    // 페이지 맨 끝에 빈 자리를 더해, 끝까지 내리면 마지막 버튼이 떠 있는 단추보다 위에 오게 한다.
    useEffect(() => {
        if (!active || !keepSpace) return
        const space = document.createElement("div")
        space.setAttribute("aria-hidden", "true")
        space.setAttribute("data-lbf-dock-space", "")
        space.setAttribute("style", `height:calc(${SPACE}px + env(safe-area-inset-bottom));width:1px;pointer-events:none`)
        document.body.appendChild(space)
        return () => space.remove()
    }, [active, keepSpace])

    // 펼친 동안: Esc로 닫고 문의 단추로 선택을 돌려준다. 바깥을 누르면 닫는다.
    useEffect(() => {
        if (!open) return
        const key = (e) => {
            if (e.key !== "Escape") return
            setOpen(false)
            if (mainRef.current) mainRef.current.focus()
        }
        const outside = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
        }
        document.addEventListener("keydown", key)
        document.addEventListener("pointerdown", outside)
        return () => {
            document.removeEventListener("keydown", key)
            document.removeEventListener("pointerdown", outside)
        }
    }, [open])

    const notes = []
    if (onCanvas) {
        if (links.length === 0) notes.push("보일 것을 켜고 전화번호, 카카오톡 채널 주소, 메일 주소 중 하나 이상을 넣어 주세요.")
        if (showKakao && clean(kakao) && !webLink(kakao)) notes.push("카카오톡 주소는 https:// 로 시작하게 적어 주세요.")
        if (showKakao && !clean(kakao)) notes.push("카카오톡 채널 주소를 넣으면 카카오톡이 보여요.")
        if (showMail && clean(mail) && !isMail(mail)) notes.push("메일 주소를 확인해 주세요.")
        if (digits === "01000000000") notes.push("예시 번호예요. 가게 번호로 바꿔 주세요.")
        notes.push("게시한 화면에서는 오른쪽 아래에 떠 있어요.")
    }
    if (!onCanvas && links.length === 0) return null

    const panelId = uid + "panel"
    return (
        <div ref={rootRef} className={onCanvas ? "lbf-dock-still" : "lbf-dock"} style={{ ...style, fontSize: 16, lineHeight: 1.35, ...font, boxSizing: "border-box" }}>
            <style>{`.lbf-dock{position:fixed;right:calc(${GAP}px + env(safe-area-inset-right));bottom:calc(${GAP}px + env(safe-area-inset-bottom));z-index:900;max-width:calc(100vw - ${GAP * 2}px)}
.lbf-dock-still{position:relative;display:inline-block;max-width:100%}
.lbf-dock a:focus-visible,.lbf-dock button:focus-visible,.lbf-dock-still button:focus-visible{outline:3px solid ${panelTextColor || "#24281C"};outline-offset:3px}
@media print{.lbf-dock{display:none!important}}`}</style>
            {open && active && (
                <ul id={panelId} aria-label={buttonText || "문의"} style={{ listStyle: "none", margin: "0 0 10px", padding: 8, display: "grid", gap: 4, boxSizing: "border-box", minWidth: 200, maxWidth: "100%", background: panelColor, color: panelTextColor, borderRadius: radius, boxShadow: "0 6px 24px rgba(20,22,16,0.22)" }}>
                    {links.map((l) => (
                        <li key={l.kind}>
                            <a
                                href={l.href}
                                target={l.out ? "_blank" : undefined}
                                rel={l.out ? "noopener noreferrer" : undefined}
                                onClick={() => setOpen(false)}
                                style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 48, padding: "8px 12px", boxSizing: "border-box", borderRadius: Math.max(0, Math.min(radius, 24) - 4), color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}
                            >
                                <Icon kind={l.kind} />
                                <span style={{ minWidth: 0 }}>
                                    <span style={{ display: "block", fontWeight: 700 }}>{l.label}</span>
                                    {l.sub && <span style={{ display: "block", fontSize: "0.86em" }}>{l.sub}</span>}
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                    ref={mainRef}
                    type="button"
                    aria-expanded={open && active}
                    aria-controls={open && active ? panelId : undefined}
                    aria-label={open && active ? closeText || "문의 닫기" : undefined}
                    onClick={() => active && setOpen((o) => !o)}
                    style={{ display: "flex", alignItems: "center", gap: 8, height: BUTTON, minWidth: BUTTON, padding: "0 20px", boxSizing: "border-box", border: 0, borderRadius: Math.min(radius, BUTTON / 2) || 0, background: color, color: textColor, font: "inherit", fontWeight: 700, cursor: "pointer", boxShadow: onCanvas ? "none" : "0 4px 16px rgba(20,22,16,0.25)" }}
                >
                    {open && active ? <Close /> : <Chat />}
                    <span>{buttonText || "문의"}</span>
                </button>
            </div>
            {notes.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 13, maxWidth: 260, color: "#24281C", background: "#FFFFFF" }}>{notes.join(" ")}</p>}
        </div>
    )
}

ContactDock.defaultProps = {
    showPhone: true,
    phone: "010-0000-0000",
    phoneLabel: "전화",
    showKakao: true,
    kakao: "",
    kakaoLabel: "카카오톡",
    showMail: true,
    mail: "example@example.com",
    mailLabel: "메일",
    buttonText: "문의",
    closeText: "문의 닫기",
    keepSpace: true,
    color: "#24281C",
    textColor: "#FFFFFF",
    panelColor: "#FFFFFF",
    panelTextColor: "#24281C",
    radius: 28,
}

addPropertyControls(ContactDock, {
    showPhone: { type: ControlType.Boolean, title: "전화 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    phone: { type: ControlType.String, title: "전화번호", defaultValue: "010-0000-0000", hidden: (p) => !p.showPhone },
    phoneLabel: { type: ControlType.String, title: "전화 글", defaultValue: "전화", hidden: (p) => !p.showPhone },
    showKakao: { type: ControlType.Boolean, title: "카카오톡 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    kakao: { type: ControlType.String, title: "카카오톡 채널 주소", placeholder: "https://pf.kakao.com/_000000/chat", description: "주소를 넣어야 보여요.", hidden: (p) => !p.showKakao },
    kakaoLabel: { type: ControlType.String, title: "카카오톡 글", defaultValue: "카카오톡", hidden: (p) => !p.showKakao },
    showMail: { type: ControlType.Boolean, title: "메일 보이기", defaultValue: true, enabledTitle: "보임", disabledTitle: "숨김" },
    mail: { type: ControlType.String, title: "메일 주소", defaultValue: "example@example.com", hidden: (p) => !p.showMail },
    mailLabel: { type: ControlType.String, title: "메일 글", defaultValue: "메일", hidden: (p) => !p.showMail },
    buttonText: { type: ControlType.String, title: "단추 글", defaultValue: "문의" },
    closeText: { type: ControlType.String, title: "닫기 이름", defaultValue: "문의 닫기", description: "펼쳤을 때 화면 읽기 프로그램이 읽어 주는 이름이에요." },
    keepSpace: { type: ControlType.Boolean, title: "페이지 끝 여백", defaultValue: true, enabledTitle: "둠", disabledTitle: "안 둠", description: "끝까지 내렸을 때 마지막 버튼이 단추에 가리지 않게 페이지 끝에 빈 자리를 더해요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "단추 색", defaultValue: "#24281C" },
    textColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#FFFFFF" },
    panelColor: { type: ControlType.Color, title: "펼친 칸 바탕색", defaultValue: "#FFFFFF" },
    panelTextColor: { type: ControlType.Color, title: "펼친 칸 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 28, min: 0, max: 40 },
})
