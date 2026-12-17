// 메일 글 채우기 (LAYOUT BENCH 무료 플러그인) v1.0
// 손님이 몇 칸을 채우고 단추를 누르면 손님의 메일 앱이 열리고 받는 사람·제목·글이 채워진다. 서버로 보내지 않는다.
import { useId, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (s) => String(s || "").trim()
const isMail = (s) => /^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(clean(s))
const NOTICE = "메일 앱에서 보내기를 눌러야 전달돼요."
const KINDS = { text: "text", tel: "tel", email: "email", date: "date", textarea: "textarea" }
// 메일 글의 줄바꿈은 CRLF로 적는다(RFC 6068).
const crlf = (s) => String(s || "").replace(/\r?\n/g, "\r\n")
function mailtoUrl(to, subject, fields, values) {
    const body = fields.map((f, i) => (f.kind === "textarea" ? `${f.label}:\r\n${crlf(values[i])}` : `${f.label}: ${clean(values[i])}`)).join("\r\n\r\n")
    return `mailto:${clean(to)}?subject=${encodeURIComponent(clean(subject))}&body=${encodeURIComponent(body)}`
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 480
 */
export default function MailForm(props) {
    const { to, subject, fields, submitText, notice, requiredMark, requiredText, openedText, fallbackText, font, color, textColor, buttonColor, buttonTextColor, lineColor, errorColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const uid = useId()
    const list = (fields || []).filter((f) => f && clean(f.label)).map((f) => ({ label: clean(f.label), kind: KINDS[f.kind] || "text", required: !!f.required }))
    const [values, setValues] = useState({})
    const [errors, setErrors] = useState({})
    const [url, setUrl] = useState("")
    const refs = useRef([])
    const valid = isMail(to)

    if (!valid)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 받을 메일 주소를 넣어 주세요.
            </div>
        )

    const submit = (e) => {
        e.preventDefault()
        if (onCanvas) return
        const vals = list.map((_, i) => String(values[i] || ""))
        const bad = {}
        list.forEach((f, i) => {
            if (f.required && !clean(vals[i])) bad[i] = true
        })
        setErrors(bad)
        const first = list.findIndex((_, i) => bad[i])
        if (first >= 0) {
            setUrl("")
            if (refs.current[first]) refs.current[first].focus()
            return
        }
        const link = mailtoUrl(to, subject, list, vals)
        setUrl(link)
        // 손님 기기의 메일 앱을 연다. 아무 곳으로도 전송하지 않는다.
        const a = document.createElement("a")
        a.href = link
        a.click()
    }

    const field = {
        width: "100%",
        boxSizing: "border-box",
        minHeight: 48,
        padding: "10px 12px",
        font: "inherit",
        color: "inherit",
        background: color,
        border: `1px solid ${lineColor}`,
        borderRadius: Math.min(radius, 12),
    } as const
    const noticeText = clean(notice) || NOTICE
    return (
        <form className="lbf-mail" noValidate onSubmit={submit} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius }}>
            <style>{`.lbf-mail input:focus-visible,.lbf-mail textarea:focus-visible,.lbf-mail button:focus-visible,.lbf-mail a:focus-visible{outline:3px solid ${textColor || "#24281C"};outline-offset:2px}`}</style>
            {list.map((f, i) => {
                const id = `${uid}f${i}`
                const errId = id + "e"
                const common = {
                    id,
                    ref: (el) => {
                        refs.current[i] = el
                    },
                    value: values[i] || "",
                    onChange: (e) => {
                        const v = e.target.value
                        setValues((o) => ({ ...o, [i]: v }))
                        if (errors[i] && clean(v)) setErrors((o) => ({ ...o, [i]: false }))
                    },
                    "aria-required": f.required || undefined,
                    "aria-invalid": errors[i] ? true : undefined,
                    "aria-describedby": errors[i] ? errId : undefined,
                }
                return (
                    <div key={i} style={{ marginBottom: 14, minWidth: 0 }}>
                        <label htmlFor={id} style={{ display: "block", fontWeight: 700, marginBottom: 6, overflowWrap: "anywhere" }}>
                            {f.label}
                            {f.required && requiredMark ? <span style={{ fontWeight: 400 }}> {requiredMark}</span> : null}
                        </label>
                        {f.kind === "textarea" ? (
                            <textarea {...common} rows={5} style={{ ...field, minHeight: 120, resize: "vertical" }} />
                        ) : (
                            <input {...common} type={f.kind} autoComplete={f.kind === "tel" ? "tel" : f.kind === "email" ? "email" : undefined} style={field} />
                        )}
                        {errors[i] && (
                            <p id={errId} style={{ margin: "4px 0 0", color: errorColor, fontSize: "0.92em" }}>
                                {requiredText || "꼭 적어 주세요."}
                            </p>
                        )}
                    </div>
                )
            })}
            <button
                type="submit"
                style={{ width: "100%", minHeight: 52, padding: "10px 16px", boxSizing: "border-box", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" }}
            >
                {submitText || "메일 앱에 글 채우기"}
            </button>
            <p data-notice="" style={{ margin: "10px 0 0", fontWeight: 700, overflowWrap: "anywhere" }}>
                {noticeText}
            </p>
            <div role="status" aria-live="polite" style={{ overflowWrap: "anywhere" }}>
                {url && (
                    <p style={{ margin: "8px 0 0" }}>
                        {openedText || "메일 앱을 열었어요."}{" "}
                        {fallbackText || "메일 앱이 열리지 않으면 이 주소로 보내 주세요:"}{" "}
                        <a href={url} style={{ color: "inherit", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>
                            {clean(to)}
                        </a>
                    </p>
                )}
            </div>
            {onCanvas && list.length === 0 && <p style={{ margin: "8px 0 0", fontSize: 13 }}>오른쪽 칸에 물어볼 칸을 넣어 주세요.</p>}
            {onCanvas && clean(to) === "example@example.com" && <p style={{ margin: "8px 0 0", fontSize: 13 }}>예시 메일이에요. 가게 메일로 바꿔 주세요.</p>}
        </form>
    )
}

const DEFAULT_FIELDS = [
    { label: "이름", kind: "text", required: true },
    { label: "연락처", kind: "tel", required: false },
    { label: "문의 내용", kind: "textarea", required: true },
]
MailForm.defaultProps = {
    to: "example@example.com",
    subject: "홈페이지 문의",
    fields: DEFAULT_FIELDS,
    submitText: "메일 앱에 글 채우기",
    notice: NOTICE,
    requiredMark: "(꼭)",
    requiredText: "꼭 적어 주세요.",
    openedText: "메일 앱을 열었어요.",
    fallbackText: "메일 앱이 열리지 않으면 이 주소로 보내 주세요:",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#24281C",
    buttonTextColor: "#FFFFFF",
    lineColor: "#8A8F80",
    errorColor: "#B3261E",
    radius: 14,
    padding: 16,
}

addPropertyControls(MailForm, {
    to: { type: ControlType.String, title: "받을 메일", defaultValue: "example@example.com", placeholder: "shop@example.com" },
    subject: { type: ControlType.String, title: "메일 제목", defaultValue: "홈페이지 문의" },
    fields: {
        type: ControlType.Array,
        title: "물어볼 칸",
        control: {
            type: ControlType.Object,
            controls: {
                label: { type: ControlType.String, title: "칸 이름", placeholder: "이름" },
                kind: { type: ControlType.Enum, title: "종류", options: ["text", "textarea", "tel", "email", "date"], optionTitles: ["짧은 글", "긴 글", "전화번호", "메일 주소", "날짜"], defaultValue: "text" },
                required: { type: ControlType.Boolean, title: "꼭 적기", defaultValue: false, enabledTitle: "꼭", disabledTitle: "골라서" },
            },
        },
        defaultValue: DEFAULT_FIELDS,
    },
    submitText: { type: ControlType.String, title: "단추 글", defaultValue: "메일 앱에 글 채우기" },
    notice: { type: ControlType.String, title: "보내기 안내 글", defaultValue: NOTICE, description: "늘 보여요. 비우면 기본 글이 나와요." },
    requiredMark: { type: ControlType.String, title: "꼭 적는 칸 표시", defaultValue: "(꼭)" },
    requiredText: { type: ControlType.String, title: "빈 칸 안내 글", defaultValue: "꼭 적어 주세요." },
    openedText: { type: ControlType.String, title: "연 뒤 글", defaultValue: "메일 앱을 열었어요." },
    fallbackText: { type: ControlType.String, title: "안 열릴 때 글", defaultValue: "메일 앱이 열리지 않으면 이 주소로 보내 주세요:" },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "단추 색", defaultValue: "#24281C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "칸 테두리 색", defaultValue: "#8A8F80" },
    errorColor: { type: ControlType.Color, title: "안내 글자색(빈 칸)", defaultValue: "#B3261E" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
