// QR 코드 (LAYOUT BENCH 무료 플러그인) v1.0
// 지금 보고 있는 페이지 주소나 정한 주소를 QR 코드로 보여 주고, PNG 그림으로 받게 한다. 바깥 서버·라이브러리 없이 이 파일 안에서 만든다.
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// ───── QR 부호화 (ISO/IEC 18004, 바이트 방식, 오류 정정 M 단계) ─────
// 판(버전) 1~40마다 오류 정정 글자 수(한 묶음)와 묶음 수. 오류 정정 M 단계(약 15% 복원).
const ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
const ECC_FORMAT_M = 0 // 형식 정보에 적는 M 단계 값

// 판 하나에 데이터를 담을 수 있는 칸 수(기능 무늬를 뺀 나머지)
function rawModules(ver) {
    let n = (16 * ver + 128) * ver + 64
    if (ver >= 2) {
        const a = Math.floor(ver / 7) + 2
        n -= (25 * a - 10) * a - 55
        if (ver >= 7) n -= 36
    }
    return n
}
const dataCodewords = (ver) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * BLOCKS[ver]

// GF(256) 곱셈 (원시 다항식 x^8+x^4+x^3+x^2+1)
function gfMul(x, y) {
    let z = 0
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d)
        z ^= ((y >>> i) & 1) * x
    }
    return z & 0xff
}
function rsDivisor(degree) {
    const r = new Array(degree).fill(0)
    r[degree - 1] = 1
    let root = 1
    for (let i = 0; i < degree; i++) {
        for (let j = 0; j < degree; j++) {
            r[j] = gfMul(r[j], root)
            if (j + 1 < degree) r[j] ^= r[j + 1]
        }
        root = gfMul(root, 0x02)
    }
    return r
}
function rsRemainder(data, divisor) {
    const r = new Array(divisor.length).fill(0)
    for (const b of data) {
        const f = b ^ r.shift()
        r.push(0)
        for (let i = 0; i < divisor.length; i++) r[i] ^= gfMul(divisor[i], f)
    }
    return r
}
function alignPositions(ver, size) {
    if (ver === 1) return []
    const n = Math.floor(ver / 7) + 2
    const step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2
    const out = [6]
    for (let p = size - 7; out.length < n; p -= step) out.splice(1, 0, p)
    return out
}
const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x, y) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

function utf8(text) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(text))
    const s = unescape(encodeURIComponent(text))
    return Array.from(s, (c) => c.charCodeAt(0))
}

// 글 → 칸 배열(true = 어두운 칸). 담을 수 없을 만큼 길면 null.
function makeQr(text) {
    const bytes = utf8(text)
    let ver = 1
    for (; ver <= 40; ver++) {
        const need = 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8
        if (need <= dataCodewords(ver) * 8) break
    }
    if (ver > 40) return null
    const cap = dataCodewords(ver) * 8
    const bits = []
    const put = (v, n) => {
        for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1)
    }
    put(4, 4) // 바이트 방식
    put(bytes.length, ver <= 9 ? 8 : 16)
    for (const b of bytes) put(b, 8)
    put(0, Math.min(4, cap - bits.length))
    put(0, (8 - (bits.length % 8)) % 8)
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8)
    const data = []
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0))

    // 묶음으로 나눠 오류 정정 글자를 붙이고 번갈아 섞는다.
    const nb = BLOCKS[ver]
    const eccLen = ECC_PER_BLOCK[ver]
    const raw = Math.floor(rawModules(ver) / 8)
    const shortCount = nb - (raw % nb)
    const shortLen = Math.floor(raw / nb)
    const div = rsDivisor(eccLen)
    const blocks = []
    for (let i = 0, k = 0; i < nb; i++) {
        const d = data.slice(k, k + shortLen - eccLen + (i < shortCount ? 0 : 1))
        k += d.length
        const e = rsRemainder(d, div)
        if (i < shortCount) d.push(0)
        blocks.push(d.concat(e))
    }
    const all = []
    for (let i = 0; i < blocks[0].length; i++)
        for (let j = 0; j < nb; j++) if (i !== shortLen - eccLen || j >= shortCount) all.push(blocks[j][i])

    // 판 그리기
    const size = ver * 4 + 17
    const mod = Array.from({ length: size }, () => new Array(size).fill(false))
    const fn = Array.from({ length: size }, () => new Array(size).fill(false))
    const set = (x, y, dark) => {
        mod[y][x] = dark
        fn[y][x] = true
    }
    for (let i = 0; i < size; i++) {
        set(6, i, i % 2 === 0)
        set(i, 6, i % 2 === 0)
    }
    const finder = (cx, cy) => {
        for (let dy = -4; dy <= 4; dy++)
            for (let dx = -4; dx <= 4; dx++) {
                const x = cx + dx
                const y = cy + dy
                const d = Math.max(Math.abs(dx), Math.abs(dy))
                if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4)
            }
    }
    finder(3, 3)
    finder(size - 4, 3)
    finder(3, size - 4)
    const al = alignPositions(ver, size)
    for (let i = 0; i < al.length; i++)
        for (let j = 0; j < al.length; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
        }
    const drawFormat = (mask) => {
        const d = (ECC_FORMAT_M << 3) | mask
        let r = d
        for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537)
        const b = ((d << 10) | r) ^ 0x5412
        const bit = (i) => ((b >>> i) & 1) === 1
        for (let i = 0; i <= 5; i++) set(8, i, bit(i))
        set(8, 7, bit(6))
        set(8, 8, bit(7))
        set(7, 8, bit(8))
        for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
        for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
        for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
        set(8, size - 8, true)
    }
    drawFormat(0) // 자리만 잡아 둔다
    if (ver >= 7) {
        let r = ver
        for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25)
        const b = (ver << 12) | r
        for (let i = 0; i < 18; i++) {
            const dark = ((b >>> i) & 1) === 1
            const a = size - 11 + (i % 3)
            const c = Math.floor(i / 3)
            set(a, c, dark)
            set(c, a, dark)
        }
    }
    // 데이터 칸을 오른쪽 아래부터 두 줄씩 지그재그로 채운다.
    let n = 0
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5
        for (let v = 0; v < size; v++)
            for (let j = 0; j < 2; j++) {
                const x = right - j
                const up = ((right + 1) & 2) === 0
                const y = up ? size - 1 - v : v
                if (!fn[y][x] && n < all.length * 8) {
                    mod[y][x] = ((all[n >>> 3] >>> (7 - (n & 7))) & 1) === 1
                    n++
                }
            }
    }
    // 여덟 가지 가림 무늬 중 벌점이 가장 낮은 것을 쓴다.
    const apply = (m) => {
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]
    }
    let best = 0
    let bestScore = Infinity
    for (let m = 0; m < 8; m++) {
        apply(m)
        drawFormat(m)
        const s = penalty(mod, size)
        if (s < bestScore) {
            bestScore = s
            best = m
        }
        apply(m)
    }
    apply(best)
    drawFormat(best)
    return mod
}

function penalty(mod, size) {
    let s = 0
    const line = (get) => {
        for (let a = 0; a < size; a++) {
            let run = 1
            for (let b = 1; b <= size; b++) {
                if (b < size && get(a, b) === get(a, b - 1)) run++
                else {
                    if (run >= 5) s += 3 + run - 5
                    run = 1
                }
            }
            for (let b = 0; b + 7 <= size; b++) {
                const p = [1, 0, 1, 1, 1, 0, 1].every((v, i) => get(a, b + i) === (v === 1))
                if (!p) continue
                const lightBefore = b >= 4 && [1, 2, 3, 4].every((i) => !get(a, b - i))
                const lightAfter = b + 11 <= size && [7, 8, 9, 10].every((i) => !get(a, b + i))
                if (lightBefore || lightAfter) s += 40
            }
        }
    }
    line((y, x) => mod[y][x])
    line((x, y) => mod[y][x])
    let dark = 0
    for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
            if (mod[y][x]) dark++
            if (x + 1 < size && y + 1 < size) {
                const c = mod[y][x]
                if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) s += 3
            }
        }
    const total = size * size
    s += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10
    return s
}

// ───── PNG 만들기 (2색 팔레트, 압축하지 않은 deflate) ─────
const CRC = (() => {
    const t = []
    for (let n = 0; n < 256; n++) {
        let c = n
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        t.push(c >>> 0)
    }
    return t
})()
function crc32(bytes) {
    let c = 0xffffffff
    for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
}
const u32 = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]
function chunk(type, data) {
    const t = Array.from(String(type), (c) => c.charCodeAt(0))
    return [...u32(data.length), ...t, ...data, ...u32(crc32(t.concat(data)))]
}
function makePng(mod, scale, margin, dark, light) {
    const n = mod.length
    const w = (n + margin * 2) * scale
    const rowBytes = Math.ceil(w / 8)
    const raw = new Uint8Array((rowBytes + 1) * w)
    for (let py = 0; py < w; py++) {
        const my = Math.floor(py / scale) - margin
        for (let px = 0; px < w; px++) {
            const mx = Math.floor(px / scale) - margin
            if (my >= 0 && my < n && mx >= 0 && mx < n && mod[my][mx]) raw[py * (rowBytes + 1) + 1 + (px >> 3)] |= 0x80 >> (px & 7)
        }
    }
    const z = [0x78, 0x01]
    for (let i = 0; i < raw.length; i += 65535) {
        const len = Math.min(65535, raw.length - i)
        z.push(i + len >= raw.length ? 1 : 0, len & 255, len >>> 8, ~len & 255, (~len >>> 8) & 255)
        for (let j = 0; j < len; j++) z.push(raw[i + j])
    }
    let a = 1
    let b = 0
    for (const v of raw) {
        a = (a + v) % 65521
        b = (b + a) % 65521
    }
    z.push(...u32(((b << 16) | a) >>> 0))
    const ihdr = [...u32(w), ...u32(w), 1, 3, 0, 0, 0] // 1비트, 팔레트
    const png = [137, 80, 78, 71, 13, 10, 26, 10, ...chunk("IHDR", ihdr), ...chunk("PLTE", [...light, ...dark]), ...chunk("IDAT", z), ...chunk("IEND", [])]
    return new Uint8Array(png)
}

// Framer 색 값("#24281C", "rgb(36, 40, 28)", "var(--token, rgba(...))")에서 RGB를 읽는다.
function rgbOf(c, fallback) {
    const s = String(c || "")
    const all = s.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi)
    if (!all) return fallback
    const v = all[all.length - 1]
    if (v[0] === "#") {
        let h = v.slice(1)
        if (h.length === 3 || h.length === 4) h = h.slice(0, 3).replace(/./g, (x) => x + x)
        if (h.length < 6) return fallback
        return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    }
    const nums = v.match(/[\d.]+/g)
    return nums && nums.length >= 3 ? nums.slice(0, 3).map((x) => Math.max(0, Math.min(255, Math.round(Number(x))))) : fallback
}
const lum = (rgb) => {
    const f = (v) => {
        const c = v / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2])
}

function Download() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 280
 */
export default function QrCode(props) {
    const { source, url, size, caption, showAddress, buttonText, fileName, tooLongText, font, qrColor, qrBackground, color, textColor, buttonColor, buttonTextColor, radius, style } = props
    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    // 지금 주소는 손님 브라우저에서만 알 수 있어, 그린 뒤에 채운다.
    const [here, setHere] = useState("")
    const [msg, setMsg] = useState("")
    useEffect(() => {
        if (source !== "current") return
        try {
            setHere(window.location.href)
        } catch (e) {}
    }, [source])

    const sample = "https://example.com"
    const text = source === "current" ? (onCanvas ? sample : here) : String(url || "").trim()
    const mod = text ? makeQr(text) : null
    const px = Math.max(96, Math.min(1000, Number(size) || 200))
    const dark = rgbOf(qrColor, [36, 40, 28])
    const light = rgbOf(qrBackground, [255, 255, 255])
    const weak = (Math.max(lum(dark), lum(light)) + 0.05) / (Math.min(lum(dark), lum(light)) + 0.05) < 4.5
    const inverted = lum(dark) > lum(light)

    const save = () => {
        if (onCanvas || !mod) return
        try {
            const scale = Math.max(4, Math.ceil(640 / (mod.length + 8)))
            const png = makePng(mod, scale, 4, dark, light)
            const blob = new Blob([png], { type: "image/png" })
            const href = URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = href
            a.download = (String(fileName || "").trim() || "qr").replace(/[\\/:*?"<>|]/g, "") + ".png"
            document.body.appendChild(a)
            a.click()
            a.remove()
            setTimeout(() => URL.revokeObjectURL(href), 10000)
            setMsg("")
        } catch (e) {
            setMsg("이 브라우저에서는 그림을 받을 수 없어요. 화면을 길게 눌러 저장해 주세요.")
        }
    }

    const n = mod ? mod.length : 21
    const full = n + 8
    const cells = []
    if (mod)
        for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) if (mod[y][x]) cells.push(`M${x + 4} ${y + 4}h1v1h-1z`)
    const notes = []
    if (onCanvas) {
        if (source === "current") notes.push("게시하면 손님이 보는 페이지 주소로 바뀌어요. 지금은 견본 주소예요.")
        if (source !== "current" && !String(url || "").trim()) notes.push("오른쪽 칸에 주소를 넣어 주세요.")
        if (weak || inverted) notes.push("QR 색이 바탕보다 진해야 폰 카메라가 잘 읽어요.")
    }

    return (
        <div className="lbf-qr" style={{ ...style, fontSize: 15, lineHeight: 1.45, ...font, width: "100%", boxSizing: "border-box", padding: 16, background: color, color: textColor, borderRadius: radius, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
            <style>{`.lbf-qr button:focus-visible{outline:3px solid ${textColor};outline-offset:3px}`}</style>
            {mod ? (
                <svg
                    role="img"
                    aria-label={"QR 코드: " + text}
                    viewBox={`0 0 ${full} ${full}`}
                    shapeRendering="crispEdges"
                    style={{ display: "block", width: px, maxWidth: "100%", height: "auto", aspectRatio: "1 / 1", borderRadius: Math.min(radius, 12) }}
                    data-modules={n}
                >
                    <rect width={full} height={full} fill={qrBackground} />
                    <path d={cells.join("")} fill={qrColor} />
                </svg>
            ) : (
                <div style={{ width: px, maxWidth: "100%", aspectRatio: "1 / 1", boxSizing: "border-box", display: "grid", placeItems: "center", padding: 12, background: "#E3E6DA", color: "#24281C", borderRadius: Math.min(radius, 12), fontSize: 14, overflowWrap: "anywhere" }}>
                    {text && !mod ? tooLongText : onCanvas || source !== "current" ? "주소를 넣으면 QR이 나와요" : ""}
                </div>
            )}
            {caption ? <p style={{ margin: 0, maxWidth: "100%", overflowWrap: "anywhere" }}>{caption}</p> : null}
            {showAddress && text && mod ? <p style={{ margin: 0, maxWidth: "100%", fontSize: "0.85em", overflowWrap: "anywhere" }}>{text}</p> : null}
            {buttonText && mod ? (
                <button
                    type="button"
                    onClick={save}
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, minWidth: 44, maxWidth: "100%", padding: "8px 16px", border: 0, borderRadius: Math.min(radius, 999), background: buttonColor, color: buttonTextColor, font: "inherit", fontWeight: 700, cursor: "pointer", overflowWrap: "anywhere" }}
                >
                    <Download />
                    {buttonText}
                </button>
            ) : null}
            <p role="status" aria-live="polite" style={{ margin: 0, fontSize: "0.88em", overflowWrap: "anywhere" }}>
                {msg}
            </p>
            {notes.length > 0 && <div style={{ fontSize: 13, overflowWrap: "anywhere" }}>{notes.join(" ")}</div>}
        </div>
    )
}

QrCode.defaultProps = {
    source: "current",
    url: "",
    size: 200,
    caption: "폰 카메라로 비춰 보세요",
    showAddress: false,
    buttonText: "그림으로 받기",
    fileName: "qr",
    tooLongText: "주소가 너무 길어 QR로 만들 수 없어요.",
    qrColor: "#24281C",
    qrBackground: "#FFFFFF",
    color: "#FFFFFF",
    textColor: "#24281C",
    buttonColor: "#FFE45C",
    buttonTextColor: "#24281C",
    radius: 14,
}

addPropertyControls(QrCode, {
    source: { type: ControlType.Enum, title: "어떤 주소", options: ["current", "custom"], optionTitles: ["지금 페이지", "정한 주소"], defaultValue: "current", displaySegmentedControl: true },
    url: { type: ControlType.String, title: "주소", placeholder: "https://", hidden: (p) => p.source !== "custom" },
    size: { type: ControlType.Number, title: "크기", defaultValue: 200, min: 96, max: 1000, step: 4, unit: "px", description: "화면이 좁으면 폭에 맞게 줄어들어요." },
    caption: { type: ControlType.String, title: "설명 글", defaultValue: "폰 카메라로 비춰 보세요" },
    showAddress: { type: ControlType.Boolean, title: "주소 글 보이기", defaultValue: false, enabledTitle: "보임", disabledTitle: "숨김" },
    buttonText: { type: ControlType.String, title: "받기 단추 글", defaultValue: "그림으로 받기", description: "비우면 단추가 안 보여요." },
    fileName: { type: ControlType.String, title: "받는 그림 이름", defaultValue: "qr" },
    tooLongText: { type: ControlType.String, title: "너무 길 때 글", defaultValue: "주소가 너무 길어 QR로 만들 수 없어요." },
    font: { type: ControlType.Font, title: "글꼴", controls: "extended", defaultFontType: "sans-serif" },
    qrColor: { type: ControlType.Color, title: "QR 색", defaultValue: "#24281C" },
    qrBackground: { type: ControlType.Color, title: "QR 바탕색", defaultValue: "#FFFFFF", description: "QR 색보다 밝아야 잘 읽혀요." },
    color: { type: ControlType.Color, title: "바탕색", defaultValue: "#FFFFFF" },
    textColor: { type: ControlType.Color, title: "글자색", defaultValue: "#24281C" },
    buttonColor: { type: ControlType.Color, title: "단추 색", defaultValue: "#FFE45C" },
    buttonTextColor: { type: ControlType.Color, title: "단추 글자색", defaultValue: "#24281C" },
    radius: { type: ControlType.Number, title: "모서리", defaultValue: 14, min: 0, max: 40 },
})
