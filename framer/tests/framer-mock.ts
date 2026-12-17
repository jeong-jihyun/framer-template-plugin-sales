export const ControlType = new Proxy({}, { get: (_t, k) => String(k) }) as any
export const RenderTarget = { canvas: "canvas", preview: "preview", current: () => (globalThis as any).__target || "preview" }
export const controls: Record<string, any> = {}
export function addPropertyControls(c: any, p: any) { controls[c.name] = p }
