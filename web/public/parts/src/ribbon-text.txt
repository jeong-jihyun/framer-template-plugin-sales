// 리본 문구 고르기 (LAYOUT BENCH 무료 플러그인) v1.0
// 축하·근조·개업 가운데 상황과 문구를 고르면 리본에 쓴 모습을 미리 보여 준다. 근조를 고르면 꾸밈이 빠지고 차분한 색으로 바뀐다.
import { useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const clean = (list) => (Array.isArray(list) ? list : []).map((s) => String(s || "").trim()).filter(Boolean)

// 축하·개업 리본 위에만 올리는 꽃 매듭 그림
function Bow({ color }) {
    return (
        <svg width="72" height="34" viewBox="0 0 72 34" aria-hidden="true" data-deco="bow" style={{ display: "block", margin: "0 auto -6px" }}>
            <path d="M36 17C26 4 10 2 8 10s12 14 28 7Z" fill={color} />
            <path d="M36 17c10-13 26-15 28-7s-12 14-28 7Z" fill={color} />
            <circle cx="36" cy="17" r="6" fill={color} stroke="#FFFFFF" strokeWidth="2" />
        </svg>
    )
}

// 리본 한 줄. 글자를 한 자씩 세로로 쌓는다(세로쓰기 CSS보다 폭이 좁은 화면에서 안전함).
function Strip({ text, bg, ink, calm, label, radius }) {
    const chars: string[] = Array.from(String(text))
    return (
        <div
            role="img"
            aria-label={`${label}: ${text}`}
            style={{
                flex: "0 0 auto",
                width: 64,
                minHeight: 160,
                boxSizing: "border-box",
                padding: "16px 6px 30px",
                background: bg,
                color: ink,
                border: calm ? "1px solid #8A8F80" : "none",
                borderRadius: `${Math.min(radius, 8)}px ${Math.min(radius, 8)}px 0 0`,
                clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 18px), 0 100%)",
                textAlign: "center",
                fontWeight: 700,
                fontSize: 20,
                lineHeight: 1.2,
            }}
        >
            {chars.map((ch, i) => (
                <span key={i} aria-hidden="true" style={{ display: "block", height: ch.trim() ? "auto" : "0.5em" }}>
                    {ch.trim() ? ch : ""}
                </span>
            ))}
        </div>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function RibbonText(props) {
    const {
        title,
        congratsLabel,
        condolenceLabel,
        openingLabel,
        congratsPhrases,
        condolencePhrases,
        openingPhrases,
        senderText,
        phraseLabel,
        senderLabel,
        guideText,
        emptyText,
        font,
        color,
        textColor,
        lineColor,
        pickColor,
        pickTextColor,
        festiveRibbon,
        festiveInk,
        bowColor,
        calmRibbon,
        calmInk,
        radius,
        padding,
        style,
    } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const kinds = [
        { id: "congrats", label: String(congratsLabel || "").trim() || "축하", list: clean(congratsPhrases), calm: false },
        { id: "condolence", label: String(condolenceLabel || "").trim() || "근조", list: clean(condolencePhrases), calm: true },
        { id: "opening", label: String(openingLabel || "").trim() || "개업", list: clean(openingPhrases), calm: false },
    ]
    const [kind, setKind] = useState("congrats")
    const [pick, setPick] = useState(0)
    const cur = kinds.find((k) => k.id === kind) || kinds[0]
    const index = Math.max(0, Math.min(pick, cur.list.length - 1))
    const phrase = cur.list[index] || ""
    const sender = String(senderText || "").trim()
    const calm = cur.calm
    const cls = "lbf-ribbon"

    const choose = (id) => {
        setKind(id)
        setPick(0)
    }
    const btn = (on) => ({
        minHeight: 44,
        minWidth: 44,
        padding: "8px 14px",
        border: `1px solid ${on ? pickColor : lineColor}`,
        borderRadius: Math.min(radius, 999),
        background: on ? pickColor : "#FFFFFF",
        color: on ? pickTextColor : textColor,
        font: "inherit",
        fontWeight: on ? 700 : 500,
        cursor: "pointer",
        maxWidth: "100%",
        overflowWrap: "anywhere" as const,
        textAlign: "left" as const,
        boxSizing: "border-box" as const,
    })

    return (
        <div
            className={cls}
            data-mood={calm ? "calm" : "festive"}
            style={{ ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, minWidth: 0 }}
        >
            <style>{`.${cls} button:focus-visible{outline:3px solid ${textColor};outline-offset:2px}`}</style>
            {String(title || "").trim() && <p style={{ margin: "0 0 12px", fontWeight: 700, fontSize: "1.15em", overflowWrap: "anywhere" }}>{title}</p>}
            <div role="group" aria-label="상황 고르기" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {kinds.map((k) => (
                    <button key={k.id} type="button" aria-pressed={k.id === kind} onClick={() => choose(k.id)} style={btn(k.id === kind)}>
                        {k.label}
                    </button>
                ))}
            </div>

            {cur.list.length > 0 ? (
                <div role="group" aria-label={`${cur.label} 문구 고르기`} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    {cur.list.map((p, i) => (
                        <button key={i + p} type="button" aria-pressed={i === index} onClick={() => setPick(i)} style={btn(i === index)}>
                            {p}
                        </button>
                    ))}
                </div>
            ) : (
                <p style={{ margin: "12px 0 0", overflowWrap: "anywhere" }}>{emptyText}</p>
            )}

            {phrase && (
                <div aria-live="polite" style={{ marginTop: 16, paddingTop: calm ? 16 : 4, borderTop: `1px solid ${lineColor}` }}>
                    {!calm && <Bow color={bowColor} />}
                    <div style={{ display: "flex", justifyContent: "center", gap: 18, flexWrap: "wrap" }}>
                        <Strip text={phrase} bg={calm ? calmRibbon : festiveRibbon} ink={calm ? calmInk : festiveInk} calm={calm} label={phraseLabel || "문구 리본"} radius={radius} />
                        {sender && <Strip text={sender} bg={calm ? calmRibbon : festiveRibbon} ink={calm ? calmInk : festiveInk} calm={calm} label={senderLabel || "보내는 분 리본"} radius={radius} />}
                    </div>
                </div>
            )}
            {String(guideText || "").trim() && <p style={{ margin: "14px 0 0", fontSize: "0.9em", overflowWrap: "anywhere" }}>{guideText}</p>}
            {onCanvas && kinds.every((k) => k.list.length === 0) && <div style={{ marginTop: 8, fontSize: 13 }}>오른쪽 칸에 상황별 문구를 넣어 주세요.</div>}
        </div>
    )
}

RibbonText.defaultProps = {
    title: "리본 문구 고르기",
    congratsLabel: "축하",
    condolenceLabel: "근조",
    openingLabel: "개업",
    congratsPhrases: ["축 결혼", "축 생일", "축 승진"],
    condolencePhrases: ["근조", "삼가 고인의 명복을 빕니다"],
    openingPhrases: ["축 개업", "축 발전", "번창하세요"],
    senderText: "보내는 분 이름",
    phraseLabel: "문구 리본",
    senderLabel: "보내는 분 리본",
    guideText: "고른 문구를 주문할 때 알려 주세요. 다른 문구도 쓸 수 있어요.",
    emptyText: "이 상황의 문구는 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    lineColor: "#E3E6DA",
    pickColor: "#FFE45C",
    pickTextColor: "#24281C",
    festiveRibbon: "#B3261E",
    festiveInk: "#FFFFFF",
    bowColor: "#B3261E",
    calmRibbon: "#F1F1EC",
    calmInk: "#24281C",
    radius: 14,
    padding: 16,
}

const phrases = (title, defaultValue) => ({ type: ControlType.Array as const, title, defaultValue, control: { type: ControlType.String as const, placeholder: "리본에 쓸 문구" } })
addPropertyControls(RibbonText, {
    title: { type: ControlType.String, title: "제목", defaultValue: "리본 문구 고르기" },
    congratsLabel: { type: ControlType.String, title: "축하 이름", defaultValue: "축하" },
    congratsPhrases: phrases("축하 문구", ["축 결혼", "축 생일", "축 승진"]),
    condolenceLabel: { type: ControlType.String, title: "근조 이름", defaultValue: "근조" },
    condolencePhrases: phrases("근조 문구", ["근조", "삼가 고인의 명복을 빕니다"]),
    openingLabel: { type: ControlType.String, title: "개업 이름", defaultValue: "개업" },
    openingPhrases: phrases("개업 문구", ["축 개업", "축 발전", "번창하세요"]),
    senderText: { type: ControlType.String, title: "보내는 분 자리 글", defaultValue: "보내는 분 이름", description: "두 번째 리본에 보여요. 비우면 리본 하나만 보여요." },
    phraseLabel: { type: ControlType.String, title: "문구 리본 이름", defaultValue: "문구 리본", description: "화면 읽기 프로그램이 읽어 주는 이름이에요." },
    senderLabel: { type: ControlType.String, title: "보내는 분 리본 이름", defaultValue: "보내는 분 리본" },
    guideText: { type: ControlType.String, title: "안내 글", defaultValue: "고른 문구를 주문할 때 알려 주세요. 다른 문구도 쓸 수 있어요.", displayTextArea: true },
    emptyText: { type: ControlType.String, title: "문구가 없을 때 글", defaultValue: "이 상황의 문구는 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    lineColor: { type: ControlType.Color, title: "줄 색", defaultValue: "#E3E6DA" },
    pickColor: { type: ControlType.Color, title: "고른 단추 색", defaultValue: "#FFE45C" },
    pickTextColor: { type: ControlType.Color, title: "고른 단추 글자색", defaultValue: "#24281C" },
    festiveRibbon: { type: ControlType.Color, title: "축하·개업 리본 색", defaultValue: "#B3261E" },
    festiveInk: { type: ControlType.Color, title: "축하·개업 리본 글자색", defaultValue: "#FFFFFF" },
    bowColor: { type: ControlType.Color, title: "매듭 색", defaultValue: "#B3261E" },
    calmRibbon: { type: ControlType.Color, title: "근조 리본 색", defaultValue: "#F1F1EC", description: "근조를 고르면 매듭 꾸밈이 빠지고 이 색으로 바뀌어요." },
    calmInk: { type: ControlType.Color, title: "근조 리본 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 16, min: 0, max: 40 },
})
