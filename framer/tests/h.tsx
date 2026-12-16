// 공통 시험 도구
import { vi } from "vitest"
import { act } from "react"
import { createRoot } from "react-dom/client"
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
export const C = "../free/" // 시험은 framer/tests 폴더에서 돌린다
// 한국 시간 "2026-12-15T14:00" → Date
export const kst = (s: string) => new Date(s + ":00+09:00")
export async function mount(Comp: any, props: any = {}, target = "preview") {
  ;(globalThis as any).__target = target
  const el = document.createElement("div"); document.body.appendChild(el)
  const root = createRoot(el)
  const all = { ...(Comp.defaultProps || {}), ...props }
  await act(async () => { root.render(<Comp {...all} />) })
  return { el, root, text: () => el.textContent || "", rerender: async (p: any) => act(async () => root.render(<Comp {...all} {...p} />)), unmount: () => act(() => root.unmount()) }
}
export const tick = (ms: number) => act(async () => { vi.advanceTimersByTime(ms) })
export const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve() })
// 상대 휘도 대비
export function contrast(a: string, b: string) {
  const L = (h: string) => { const v = h.replace("#", "").match(/../g)!.map((x) => parseInt(x, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05)
}
// 설정 칸을 모두 비운 props (문자열 "", 목록 [], 숫자 0, 불리언 false)
export function emptied(Comp: any) {
  const o: any = {}
  for (const [k, v] of Object.entries(Comp.defaultProps || {})) o[k] = Array.isArray(v) ? [] : typeof v === "string" ? "" : typeof v === "number" ? 0 : typeof v === "boolean" ? false : undefined
  return o
}
