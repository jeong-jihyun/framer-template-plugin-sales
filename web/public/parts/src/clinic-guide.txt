// 진료 과목 안내 (LAYOUT BENCH 무료 플러그인) v1.0
// 불편한 곳을 고르면 병원이 적어 둔 볼 과목을 알려 준다. "진단이 아니에요. 급하면 119" 안내는 칸을 비워도 늘 보인다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const txt = (s) => String(s || "").trim()
const BASE_NOTICE = "진단이 아니에요. 급하면 119에 전화하세요."
// 안내 글을 비우거나 119를 빼도 119 안내가 빠지지 않게 한다.
function notice(text) {
    const s = txt(text)
    if (!s) return BASE_NOTICE
    return s.includes("119") ? s : `${s} 급하면 119에 전화하세요.`
}

function Alert() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 2 }}>
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M12 7v6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="12" cy="16.6" r="1.3" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function ClinicGuide(props) {
    const { items, title, promptText, resultLabel, noticeText, emptyText, font, color, textColor, lineColor, pickColor, pickTextColor, noticeColor, noticeTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (Array.isArray(items) ? items : []).filter((x) => x && txt(x.symptom))
    const [pick, setPick] = useState(-1)
    const cur = pick >= 0 && pick < list.length ? list[pick] : null
    const cls = "lbf-clinic"

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {txt(title) && <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: "1.15em", overflowWrap: "anywhere" }}>{title}</p>}
            <p role="note" data-notice="emergency" style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "0 0 12px", padding: "10px 12px", borderRadius: Math.min(radius, 12), background: noticeColor, color: noticeTextColor, fontWeight: 700, overflowWrap: "anywhere" }}>
                <Alert />
                <span style={{ minWidth: 0 }}>{notice(noticeText)}</span>
            </p>
            {list.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 증상과 과목을 넣어 주세요." : emptyText}</p>
            ) : (
                <>
                    {txt(promptText) && <p style={{ margin: "0 0 8px", overflowWrap: "anywhere" }}>{promptText}</p>}
                    <div role="group" aria-label={txt(promptText) || "불편한 곳 고르기"} style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {list.map((x, i) => (
                            <button
                                key={i}
                                type="button"
                                aria-pressed={i === pick}
                                onClick={() => setPick(i)}
                                style={{ minHeight: 44, minWidth: 44, padding: "8px 14px", border: `1px solid ${i === pick ? pickColor : lineColor}`, borderRadius: Math.min(radius, 999), background: i === pick ? pickColor : "#FFFFFF", color: i === pick ? pickTextColor : textColor, font: "inherit", fontWeight: i === pick ? 700 : 500, cursor: "pointer", maxWidth: "100%", overflowWrap: "anywhere", textAlign: "left", boxSizing: "border-box" }}
                            >
                                {txt(x.symptom)}
                            </button>
                        ))}
                    </div>
                    <div aria-live="polite" style={{ marginTop: cur ? 14 : 0 }}>
                        {cur && (
                            <div style={{ paddingTop: 12, borderTop: `1px solid ${lineColor}` }}>
                                <p style={{ margin: 0, fontSize: "0.9em", fontWeight: 600 }}>{txt(resultLabel) || "볼 과목"}</p>
                                <p data-result style={{ margin: "2px 0 0", fontSize: "1.3em", fontWeight: 700, overflowWrap: "anywhere" }}>{txt(cur.department) || emptyText}</p>
                                {txt(cur.note) && <p style={{ margin: "6px 0 0", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{txt(cur.note)}</p>}
                            </div>
                        )}
                    </div>
                </>
            )}
            {onCanvas && list.some((x) => txt(x.symptom).startsWith("예시")) && <div style={{ marginTop: 8, fontSize: 13 }}>기본 목록은 예시예요. 병원에서 실제로 보는 증상과 과목으로 바꿔 주세요.</div>}
        </div>
    )
}

ClinicGuide.defaultProps = {
    items: [
        { symptom: "예시 증상 A", department: "예시 과목 A", note: "증상과 볼 과목은 병원에서 직접 적어 주세요." },
        { symptom: "예시 증상 B", department: "예시 과목 B", note: "" },
    ],
    title: "어디가 불편하세요?",
    promptText: "불편한 곳을 고르면 볼 과목을 알려 드려요.",
    resultLabel: "볼 과목",
    noticeText: BASE_NOTICE,
    emptyText: "어느 과목을 볼지는 병원에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    pickColor: "#FFE45C",
    pickTextColor: "#24281C",
    noticeColor: "#FFF4B8",
    noticeTextColor: "#24281C",
    radius: 14,
    padding: 16,
}

addPropertyControls(ClinicGuide, {
    items: {
        type: ControlType.Array,
        title: "증상과 과목",
        description: "기본 두 줄은 예시예요. 병원에서 실제로 보는 증상과 과목으로 바꿔 주세요.",
        defaultValue: ClinicGuide.defaultProps.items,
        control: {
            type: ControlType.Object,
            controls: {
                symptom: { type: ControlType.String, title: "불편한 곳", defaultValue: "" },
                department: { type: ControlType.String, title: "볼 과목", defaultValue: "" },
                note: { type: ControlType.String, title: "덧붙일 글", defaultValue: "", displayTextArea: true, placeholder: "예: 2층 접수처로 오세요" },
            },
        },
    },
    title: { type: ControlType.String, title: "제목", defaultValue: "어디가 불편하세요?" },
    promptText: { type: ControlType.String, title: "고르기 안내 글", defaultValue: "불편한 곳을 고르면 볼 과목을 알려 드려요." },
    resultLabel: { type: ControlType.String, title: "결과 이름", defaultValue: "볼 과목" },
    noticeText: { type: ControlType.String, title: "주의 글", defaultValue: BASE_NOTICE, displayTextArea: true, description: "늘 보여요. 비우거나 119를 빼면 119 안내가 저절로 붙어요." },
    emptyText: { type: ControlType.String, title: "목록이 없을 때 글", defaultValue: "어느 과목을 볼지는 병원에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    pickColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#FFE45C" },
    pickTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#24281C" },
    noticeColor: { type: ControlType.Color, title: "주의 글 바탕", defaultValue: "#FFF4B8" },
    noticeTextColor: { type: ControlType.Color, title: "주의 글 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
