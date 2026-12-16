// 판짜기공방 플러그인 (LAYOUT BENCH) v1.0
// 가게 번호를 적고 종류를 고르면 끝. 나머지는 가게 설정 화면에서 바꾸고, 바꾸면 홈페이지를 다시 게시하지 않아도 반영된다.
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

const SITE = "https://framer-template-plugin-sales.vercel.app"
const KINDS = ["map", "naver-booking", "kakao-chat", "intro-video", "card-pay"]
const NAMES = ["지도·길 찾기", "네이버 예약 버튼", "카카오톡 문의 버튼", "소개 영상", "주문·결제 버튼"]
const START = { map: 400, "naver-booking": 56, "kakao-chat": 56, "intro-video": 220, "card-pay": 56 }
const hex = (c) => {
    const s = String(c || "").trim()
    if (/^#[0-9a-f]{6}/i.test(s)) return s.slice(1, 7)
    const m = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/)
    return m ? m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, "0")).join("") : ""
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 */
export default function LayoutBenchPlugin(props) {
    const { shop, kind, float, ownColor, color, textColor, style } = props
    const frame = useRef(null)
    const [height, setHeight] = useState(0)
    const id = String(shop || "").trim()
    const good = id === "demo" || /^[0-9a-f]{10}$/.test(id)
    const button = kind !== "map" && kind !== "intro-video"
    const onCanvas = RenderTarget.current() === RenderTarget.canvas

    useEffect(() => {
        const hear = (e) => {
            if (e.origin !== SITE || !frame.current || e.source !== frame.current.contentWindow) return
            const h = Number(e.data && e.data.layoutBench)
            if (h > 0 && h < 4000) setHeight(h)
        }
        window.addEventListener("message", hear)
        return () => window.removeEventListener("message", hear)
    }, [])
    useEffect(() => setHeight(0), [id, kind])

    const pinned = float && button
    const box = pinned
        ? { position: "fixed", left: 16, right: 16, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 50, maxWidth: 420, marginInline: "auto" }
        : { ...style, position: "relative", width: "100%" }
    if (!good)
        return (
            <div style={{ ...style, width: "100%", boxSizing: "border-box", padding: 20, border: "1px dashed #8A8F80", borderRadius: 12, background: "#fff", color: "#24281C", font: "500 15px/1.5 sans-serif" }}>
                오른쪽 칸에 가게 번호 10자리를 넣어 주세요. 번호는 가게 설정 화면 위에 있어요.
            </div>
        )
    // 편집 화면에서는 움직이지 않는 자리 그림만 보여 준다. 실제 모양은 미리보기와 게시한 화면에서 나온다.
    if (onCanvas)
        return (
            <div style={{ ...style, width: "100%", height: button ? 56 : START[kind], boxSizing: "border-box", display: "grid", placeItems: "center", alignContent: "center", gap: 4, padding: 12, borderRadius: 14, textAlign: "center", background: button ? (ownColor ? color : kind === "kakao-chat" ? "#FEE500" : kind === "naver-booking" ? "#03A94D" : "#24281C") : "#E6EADC", color: button ? (ownColor ? textColor : kind === "kakao-chat" ? "#191600" : "#FFFFFF") : "#24281C", font: "700 17px/1.4 sans-serif" }}>
                {NAMES[KINDS.indexOf(kind)]}
                {!button && <span style={{ fontSize: 14, fontWeight: 400 }}>미리보기를 누르면 실제 모양이 보여요</span>}
            </div>
        )
    const q = ownColor ? `?c=${hex(color)}&t=${hex(textColor)}` : ""
    return (
        <div style={box}>
            <iframe
                ref={frame}
                src={`${SITE}/w/${id}/${kind}${q}`}
                title={NAMES[KINDS.indexOf(kind)]}
                loading={kind === "map" || kind === "intro-video" ? "lazy" : "eager"}
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                style={{ display: "block", width: "100%", height: height || START[kind], border: 0, background: "transparent", colorScheme: "light" }}
            />
        </div>
    )
}
LayoutBenchPlugin.defaultProps = { shop: "demo", kind: "map", float: false, ownColor: false, color: "#24281C", textColor: "#FFFFFF" }
addPropertyControls(LayoutBenchPlugin, {
    shop: { type: ControlType.String, title: "가게 번호", defaultValue: "demo", placeholder: "10자리" },
    kind: { type: ControlType.Enum, title: "종류", options: KINDS, optionTitles: NAMES, defaultValue: "map" },
    float: { type: ControlType.Boolean, title: "아래에 붙이기", defaultValue: false, hidden: (p) => p.kind === "map" || p.kind === "intro-video" },
    ownColor: { type: ControlType.Boolean, title: "색 바꾸기", defaultValue: false, hidden: (p) => p.kind === "intro-video" },
    color: { type: ControlType.Color, title: "버튼 색", defaultValue: "#24281C", hidden: (p) => !p.ownColor },
    textColor: { type: ControlType.Color, title: "글자 색", defaultValue: "#FFFFFF", hidden: (p) => !p.ownColor },
})
