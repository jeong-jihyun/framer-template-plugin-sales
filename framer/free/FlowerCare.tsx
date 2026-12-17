// 꽃말·관리법 (LAYOUT BENCH 무료 플러그인) v1.0
// 꽃 이름을 고르면 가게가 적어 둔 꽃말, 물 주는 법, 빛을 보여 주고, 반려동물에게 해롭다고 표시한 꽃은 눈에 띄게 알린다.
import { useId, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const txt = (s) => String(s || "").trim()

function Warn() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none", marginTop: 1 }}>
            <path d="M12 3 2 20.5h20L12 3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 10v5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="12" cy="17.6" r="1.3" fill="currentColor" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function FlowerCare(props) {
    const { flowers, title, selectLabel, meaningLabel, waterLabel, lightLabel, toxicText, safeText, unknownText, noteText, emptyText, font, color, textColor, lineColor, warnColor, warnTextColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const list = (Array.isArray(flowers) ? flowers : []).filter((f) => f && txt(f.name))
    const [pick, setPick] = useState(0)
    const index = Math.max(0, Math.min(pick, list.length - 1))
    const f = list[index]
    const cls = "lbf-flower"
    const id = useId()
    const rows = f
        ? [
              [meaningLabel, txt(f.meaning)],
              [waterLabel, txt(f.water)],
              [lightLabel, txt(f.light)],
          ].filter((r) => r[1])
        : []
    const pet = f ? (f.pet === "toxic" || f.pet === "safe" ? f.pet : "unknown") : ""
    const petText = pet === "toxic" ? txt(toxicText) || "반려동물에게 해로워요" : pet === "safe" ? txt(safeText) : txt(unknownText)

    return (
        <div className={cls} style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}>
            <style>{`.${cls} select:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {txt(title) && <p style={{ margin: "0 0 12px", fontWeight: 700, fontSize: "1.15em", overflowWrap: "anywhere" }}>{title}</p>}
            {list.length === 0 ? (
                <p style={{ margin: 0, overflowWrap: "anywhere" }}>{onCanvas ? "오른쪽 칸에 꽃 목록을 넣어 주세요." : emptyText}</p>
            ) : (
                <>
                    <label htmlFor={id} style={{ display: "block", fontWeight: 600, overflowWrap: "anywhere" }}>
                        {txt(selectLabel) || "꽃 이름"}
                    </label>
                    <select
                        id={id}
                        value={index}
                        onChange={(e) => setPick(Number(e.target.value))}
                        style={{ display: "block", width: "100%", maxWidth: "100%", boxSizing: "border-box", minHeight: 44, marginTop: 6, padding: "8px 12px", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 12), background: "#FFFFFF", color: textColor, font: "inherit", fontWeight: 500 }}
                    >
                        {list.map((x, i) => (
                            <option key={i} value={i}>
                                {txt(x.name)}
                            </option>
                        ))}
                    </select>
                    <div aria-live="polite" style={{ marginTop: 12 }}>
                        <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: "1.1em", overflowWrap: "anywhere" }}>{txt(f.name)}</p>
                        {pet === "toxic" && (
                            <p data-pet="toxic" style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "0 0 12px", padding: "10px 12px", border: `2px solid ${warnTextColor}`, borderRadius: Math.min(radius, 12), background: warnColor, color: warnTextColor, fontWeight: 700, overflowWrap: "anywhere" }}>
                                <Warn />
                                <span style={{ minWidth: 0 }}>{petText}</span>
                            </p>
                        )}
                        <dl style={{ margin: 0 }}>
                            {rows.map(([k, v]) => (
                                <div key={k} style={{ padding: "8px 0", borderTop: `1px solid ${lineColor}` }}>
                                    <dt style={{ fontWeight: 600, fontSize: "0.9em" }}>{k}</dt>
                                    <dd style={{ margin: 0, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{v}</dd>
                                </div>
                            ))}
                        </dl>
                        {pet !== "toxic" && petText && <p data-pet={pet} style={{ margin: "8px 0 0", fontSize: "0.92em", overflowWrap: "anywhere" }}>{petText}</p>}
                    </div>
                </>
            )}
            {txt(noteText) && <p style={{ margin: "12px 0 0", fontSize: "0.88em", overflowWrap: "anywhere" }}>{noteText}</p>}
            {onCanvas && list.some((x) => txt(x.name).startsWith("예시")) && <div style={{ marginTop: 8, fontSize: 13 }}>기본 꽃 목록은 예시예요. 가게에서 파는 꽃과 실제 관리법으로 바꿔 주세요.</div>}
        </div>
    )
}

FlowerCare.defaultProps = {
    flowers: [
        { name: "예시 꽃 A", meaning: "예시: 꽃말을 적어 주세요", water: "예시: 물 주는 법을 적어 주세요", light: "예시: 빛을 얼마나 좋아하는지 적어 주세요", pet: "unknown" },
        { name: "예시 꽃 B (해로움 표시 예시)", meaning: "예시: 꽃말을 적어 주세요", water: "예시: 물 주는 법을 적어 주세요", light: "예시: 빛을 얼마나 좋아하는지 적어 주세요", pet: "toxic" },
    ],
    title: "꽃말·관리법",
    selectLabel: "꽃 이름 고르기",
    meaningLabel: "꽃말",
    waterLabel: "물 주기",
    lightLabel: "빛",
    toxicText: "반려동물에게 해로워요. 손이 닿지 않는 곳에 두세요.",
    safeText: "",
    unknownText: "반려동물에게 괜찮은지는 가게에 물어봐 주세요.",
    noteText: "관리법은 꽃 상태와 놓는 곳에 따라 다를 수 있어요.",
    emptyText: "꽃 관리법은 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    warnColor: "#FFF4B8",
    warnTextColor: "#8A1C14",
    radius: 14,
    padding: 16,
}

addPropertyControls(FlowerCare, {
    flowers: {
        type: ControlType.Array,
        title: "꽃 목록",
        description: "기본 두 줄은 예시예요. 꽃말·관리법·반려동물 정보는 가게가 확인한 내용으로 바꿔 주세요.",
        defaultValue: FlowerCare.defaultProps.flowers,
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "꽃 이름", defaultValue: "" },
                meaning: { type: ControlType.String, title: "꽃말", defaultValue: "", displayTextArea: true },
                water: { type: ControlType.String, title: "물 주기", defaultValue: "", displayTextArea: true },
                light: { type: ControlType.String, title: "빛", defaultValue: "", displayTextArea: true },
                pet: {
                    type: ControlType.Enum,
                    title: "반려동물",
                    options: ["unknown", "toxic", "safe"],
                    optionTitles: ["확인 안 함", "해로움", "해롭지 않음"],
                    defaultValue: "unknown",
                    description: "확실히 아는 것만 고르세요. 모르면 '확인 안 함'.",
                },
            },
        },
    },
    title: { type: ControlType.String, title: "제목", defaultValue: "꽃말·관리법" },
    selectLabel: { type: ControlType.String, title: "고르기 칸 이름", defaultValue: "꽃 이름 고르기" },
    meaningLabel: { type: ControlType.String, title: "꽃말 이름", defaultValue: "꽃말" },
    waterLabel: { type: ControlType.String, title: "물 주기 이름", defaultValue: "물 주기" },
    lightLabel: { type: ControlType.String, title: "빛 이름", defaultValue: "빛" },
    toxicText: { type: ControlType.String, title: "해로운 꽃 글", defaultValue: "반려동물에게 해로워요. 손이 닿지 않는 곳에 두세요.", displayTextArea: true },
    safeText: { type: ControlType.String, title: "해롭지 않은 꽃 글", defaultValue: "", placeholder: "비우면 아무것도 안 보여요" },
    unknownText: { type: ControlType.String, title: "확인 안 한 꽃 글", defaultValue: "반려동물에게 괜찮은지는 가게에 물어봐 주세요." },
    noteText: { type: ControlType.String, title: "아래 안내 글", defaultValue: "관리법은 꽃 상태와 놓는 곳에 따라 다를 수 있어요.", displayTextArea: true },
    emptyText: { type: ControlType.String, title: "꽃이 없을 때 글", defaultValue: "꽃 관리법은 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    warnColor: { type: ControlType.Color, title: "해로움 표시 바탕", defaultValue: "#FFF4B8" },
    warnTextColor: { type: ControlType.Color, title: "해로움 표시 글자색", defaultValue: "#8A1C14" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
