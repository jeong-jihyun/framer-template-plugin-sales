// 상황별 안내 (LAYOUT BENCH 무료 플러그인) v1.0
// 질문 2~4개에 차례로 답하면 맞는 상품이나 메뉴를 알려 준다. 뒤로 가서 답을 바꿀 수 있다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const MAX = 4
const clean = (s) => String(s || "").trim()
const squash = (s) => String(s || "").replace(/\s+/g, "")
// 한 줄에 하나씩(또는 쉼표로 나눠) 적은 답을 목록으로 바꾼다.
const split = (s) =>
    String(s || "")
        .split(/[\n,]/)
        .map((x) => x.trim())
        .filter(Boolean)
const safeLink = (s) => {
    const v = clean(s)
    return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(v) ? v : ""
}
// 결과마다 '맞는 답'에 고른 답이 몇 개 들어 있는지 세어 가장 많은 것을 고른다. 같으면 목록에서 앞에 있는 것.
function pick(results, chosen) {
    let best = -1
    let top = 0
    results.forEach((r, i) => {
        const keys = split(r.match).map(squash)
        const score = chosen.filter((a) => keys.includes(squash(a))).length
        if (score > top) {
            top = score
            best = i
        }
    })
    return best
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 480
 */
export default function GuideQuiz(props) {
    const { questions, results, stepText, backText, restartText, resultLabel, noMatchText, font, color, textColor, answerColor, answerTextColor, pickedColor, pickedTextColor, lineColor, radius, padding, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const qs = (questions || []).map((q) => ({ question: clean(q && q.question), answers: split(q && q.answers) })).filter((q) => q.question && q.answers.length > 0)
    const used = qs.slice(0, MAX)
    const rs = (results || []).filter((r) => r && clean(r.name))
    const [step, setStep] = useState(0)
    const [chosen, setChosen] = useState([])
    const headRef = useRef(null)
    const moved = useRef(false)

    // 다음 질문이나 결과로 넘어가면 그 제목으로 선택을 옮겨 키보드·화면 읽기 사용자가 이어서 읽게 한다.
    useEffect(() => {
        if (!moved.current) return
        if (headRef.current) headRef.current.focus()
    }, [step])

    if (used.length === 0)
        return onCanvas ? (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 16, border: "1px dashed #8A8F80", borderRadius: radius, background: "#FFFFFF", color: "#24281C", fontSize: 15 }}>
                오른쪽 칸에 질문과 답, 결과를 넣어 주세요.
            </div>
        ) : null

    const at = Math.min(step, used.length)
    const go = (n) => {
        moved.current = true
        setStep(n)
    }
    const answer = (a) => {
        const next = chosen.slice(0, used.length)
        next[at] = a
        setChosen(next)
        go(at + 1)
    }
    const shell = { ...style, fontSize: 16, lineHeight: 1.5, ...font, width: "100%", boxSizing: "border-box", padding, background: color, color: textColor, borderRadius: radius, border: `1px solid ${lineColor}` } as const
    const smallBtn = { minHeight: 44, minWidth: 44, padding: "8px 14px", border: `1px solid ${lineColor}`, borderRadius: Math.min(radius, 999), background: "transparent", color: "inherit", font: "inherit", fontWeight: 600, cursor: "pointer" } as const
    const css = <style>{`.lbf-quiz button:focus-visible,.lbf-quiz a:focus-visible{outline:3px solid ${textColor || "#24281C"};outline-offset:2px}.lbf-quiz [tabindex="-1"]:focus{outline:none}`}</style>
    const notes = []
    if (onCanvas) {
        if (qs.length < 2) notes.push("질문은 2~4개가 알맞아요.")
        if (qs.length > MAX) notes.push(`질문은 ${MAX}개까지만 보여요.`)
        if (rs.length === 0) notes.push("결과를 넣어 주세요.")
    }
    const noteBox = notes.length > 0 && <p style={{ margin: "10px 0 0", fontSize: 13 }}>{notes.join(" ")}</p>

    if (at >= used.length) {
        const best = pick(rs, chosen.slice(0, used.length))
        const r = best >= 0 ? rs[best] : null
        const url = r ? safeLink(r.link) : ""
        return (
            <div className="lbf-quiz" style={shell}>
                {css}
                <h3 ref={headRef} tabIndex={-1} style={{ margin: 0, fontSize: "0.94em", fontWeight: 600 }}>
                    {resultLabel || "이런 걸 추천해요"}
                </h3>
                <div aria-live="polite">
                    {r ? (
                        <>
                            <p data-result="" style={{ margin: "6px 0 0", fontSize: "1.3em", fontWeight: 700, overflowWrap: "anywhere" }}>
                                {clean(r.name)}
                            </p>
                            {clean(r.desc) && <p style={{ margin: "6px 0 0", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{clean(r.desc)}</p>}
                            {url && clean(r.linkText) && (
                                <a href={url} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, marginTop: 8, color: "inherit", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>
                                    {clean(r.linkText)}
                                </a>
                            )}
                        </>
                    ) : (
                        <p data-result="" style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>
                            {noMatchText || "딱 맞는 것을 찾지 못했어요. 가게에 물어봐 주세요."}
                        </p>
                    )}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                    <button type="button" style={smallBtn} onClick={() => go(used.length - 1)}>
                        {backText || "뒤로"}
                    </button>
                    <button
                        type="button"
                        style={smallBtn}
                        onClick={() => {
                            setChosen([])
                            go(0)
                        }}
                    >
                        {restartText || "처음부터 다시"}
                    </button>
                </div>
                {noteBox}
            </div>
        )
    }

    const q = used[at]
    return (
        <div className="lbf-quiz" style={shell}>
            {css}
            <p style={{ margin: 0, fontSize: "0.88em" }}>
                {String(stepText || "{지금} / {전체}")
                    .replace("{지금}", String(at + 1))
                    .replace("{전체}", String(used.length))}
            </p>
            <h3 ref={headRef} tabIndex={-1} style={{ margin: "4px 0 12px", fontSize: "1.15em", fontWeight: 700, overflowWrap: "anywhere" }}>
                {q.question}
            </h3>
            <div role="group" aria-label={q.question} style={{ display: "grid", gap: 8 }}>
                {q.answers.map((a, i) => {
                    const on = chosen[at] === a
                    return (
                        <button
                            key={i}
                            type="button"
                            aria-pressed={on}
                            onClick={() => answer(a)}
                            style={{ width: "100%", minHeight: 48, padding: "10px 16px", boxSizing: "border-box", border: `1px solid ${on ? pickedColor : lineColor}`, borderRadius: Math.min(radius, 999), background: on ? pickedColor : answerColor, color: on ? pickedTextColor : answerTextColor, font: "inherit", fontWeight: 600, textAlign: "left", cursor: "pointer", overflowWrap: "anywhere" }}
                        >
                            {a}
                        </button>
                    )
                })}
            </div>
            {at > 0 && (
                <div style={{ marginTop: 14 }}>
                    <button type="button" style={smallBtn} onClick={() => go(at - 1)}>
                        {backText || "뒤로"}
                    </button>
                </div>
            )}
            {noteBox}
        </div>
    )
}

const DEFAULT_QUESTIONS = [
    { question: "어떤 맛이 좋아요?", answers: "부드러운 맛\n진한 맛" },
    { question: "따뜻하게, 차갑게?", answers: "따뜻하게\n차갑게" },
]
const DEFAULT_RESULTS = [
    { name: "카페 라테", desc: "부드럽고 따뜻한 한 잔이에요.", match: "부드러운 맛, 따뜻하게" },
    { name: "아이스 라테", desc: "부드럽고 시원한 한 잔이에요.", match: "부드러운 맛, 차갑게" },
    { name: "아메리카노", desc: "진하고 따뜻한 한 잔이에요.", match: "진한 맛, 따뜻하게" },
    { name: "콜드브루", desc: "진하고 시원한 한 잔이에요.", match: "진한 맛, 차갑게" },
]
GuideQuiz.defaultProps = {
    questions: DEFAULT_QUESTIONS,
    results: DEFAULT_RESULTS,
    stepText: "{지금} / {전체}",
    backText: "뒤로",
    restartText: "처음부터 다시",
    resultLabel: "이런 걸 추천해요",
    noMatchText: "딱 맞는 것을 찾지 못했어요. 가게에 물어봐 주세요.",
    color: "#FFFFFF",
    textColor: "#24281C",
    answerColor: "#FFF4B8",
    answerTextColor: "#24281C",
    pickedColor: "#24281C",
    pickedTextColor: "#FFFFFF",
    lineColor: "#E3E6DA",
    radius: 14,
    padding: 20,
}

addPropertyControls(GuideQuiz, {
    questions: {
        type: ControlType.Array,
        title: "질문",
        maxCount: MAX,
        control: {
            type: ControlType.Object,
            controls: {
                question: { type: ControlType.String, title: "질문", placeholder: "어떤 맛이 좋아요?" },
                answers: { type: ControlType.String, title: "답", displayTextArea: true, placeholder: "한 줄에 하나씩", description: "한 줄에 답 하나씩 적어요." },
            },
        },
        defaultValue: DEFAULT_QUESTIONS,
    },
    results: {
        type: ControlType.Array,
        title: "결과",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "이름", placeholder: "카페 라테" },
                desc: { type: ControlType.String, title: "설명", displayTextArea: true },
                match: { type: ControlType.String, title: "맞는 답", placeholder: "부드러운 맛, 따뜻하게", description: "이 결과에 맞는 답을 쉼표로 나눠 적어요. 고른 답이 가장 많이 들어 있는 결과가 나와요." },
                link: { type: ControlType.Link, title: "링크" },
                linkText: { type: ControlType.String, title: "링크 글", placeholder: "메뉴 보기" },
            },
        },
        defaultValue: DEFAULT_RESULTS,
    },
    stepText: { type: ControlType.String, title: "차례 글", defaultValue: "{지금} / {전체}" },
    backText: { type: ControlType.String, title: "뒤로 단추 글", defaultValue: "뒤로" },
    restartText: { type: ControlType.String, title: "다시 하기 글", defaultValue: "처음부터 다시" },
    resultLabel: { type: ControlType.String, title: "결과 제목", defaultValue: "이런 걸 추천해요" },
    noMatchText: { type: ControlType.String, title: "맞는 결과가 없을 때 글", defaultValue: "딱 맞는 것을 찾지 못했어요. 가게에 물어봐 주세요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    answerColor: { type: ControlType.Color, title: "답 단추 색", defaultValue: "#FFF4B8" },
    answerTextColor: { type: ControlType.Color, title: "답 단추 글자색", defaultValue: "#24281C" },
    pickedColor: { type: ControlType.Color, title: "고른 답 색", defaultValue: "#24281C" },
    pickedTextColor: { type: ControlType.Color, title: "고른 답 글자색", defaultValue: "#FFFFFF" },
    lineColor: { type: ControlType.Color, title: "테두리 색", defaultValue: "#E3E6DA" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
    padding: { type: ControlType.Number, title: "안쪽 여백", defaultValue: 20, min: 0, max: 40 },
})
