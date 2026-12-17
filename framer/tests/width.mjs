// 60개 부품을 320·390·700·1280px 폭에 기본값으로 놓고, 옆으로 넘치는지와 44px보다 작은 누르는 곳을 재는 width.html을 만든다.
// 쓰는 법: framer/tests 에서 npm install → node width.mjs → width.html 을 브라우저로 열면 맨 위 노란 줄에 결과가 나온다.
import { readdirSync, writeFileSync, readFileSync, rmSync } from "fs"
import { buildSync } from "esbuild"
const names = readdirSync("../free").filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4)).sort()
const entry = `import { createRoot } from "react-dom/client"
${names.map((n) => `import ${n} from "../free/${n}.tsx"`).join("\n")}
const ALL = [${names.map((n) => `["${n}", ${n}]`).join(",")}]
const W = [320, 390, 700, 1280], out = document.getElementById("rows"), jobs = []
for (const [name, C] of ALL) {
  const sec = document.createElement("section"); sec.innerHTML = "<h2>" + name + "</h2>"; out.appendChild(sec)
  for (const w of W) {
    const box = document.createElement("div"); box.className = "box"; box.style.width = w + "px"; box.dataset.n = name; box.dataset.w = String(w)
    const sc = document.createElement("div"); sc.className = "sc"; sc.appendChild(box); sec.appendChild(sc)
    createRoot(box).render(<C {...(C.defaultProps || {})} />); jobs.push(box)
  }
}
setTimeout(() => {
  const bad = [], small = []
  for (const box of jobs) {
    const r = box.getBoundingClientRect(); let max = r.right
    for (const el of box.querySelectorAll("*")) {
      const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue
      const b = el.getBoundingClientRect(); if (b.width === 0 && b.height === 0) continue
      if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") continue
      let p = el.parentElement, clipped = false
      while (p && p !== box) { if (getComputedStyle(p).overflowX !== "visible") { clipped = true; break } p = p.parentElement }
      if (!clipped) max = Math.max(max, b.right)
      const it = el.matches("button,a[href],input:not([type=hidden]),select,textarea,[role=slider],[role=tab],[role=switch],summary")
      if (it && !el.closest("[aria-hidden=true]") && b.width > 0 && (b.width < 43.5 || b.height < 43.5)) small.push(box.dataset.n + "@" + box.dataset.w + " " + el.tagName.toLowerCase() + " " + Math.round(b.width) + "x" + Math.round(b.height) + " '" + (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 20) + "'")
    }
    const over = Math.max(max - r.right, box.scrollWidth - box.clientWidth)
    if (over > 1) bad.push(box.dataset.n + "@" + box.dataset.w + " +" + Math.round(over) + "px")
  }
  const res = document.getElementById("res")
  res.textContent = "검사 " + jobs.length + "칸 · 넘침 " + bad.length + "개: " + (bad.join(", ") || "없음") + " ‖ 44px 미만 " + small.length + "개: " + ([...new Set(small)].join(" | ") || "없음")
}, 2500)
`
writeFileSync("width-entry.tsx", entry)
const js = buildSync({ entryPoints: ["width-entry.tsx"], bundle: true, minify: true, write: false, format: "iife", jsx: "automatic", alias: { framer: "./framer-mock.ts" }, nodePaths: ["node_modules"], define: { "process.env.NODE_ENV": '"production"' } }).outputFiles[0].text
rmSync("width-entry.tsx")
writeFileSync("width.html", `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>무료 부품 폭 점검</title>
<style>body{margin:0;font:15px/1.5 sans-serif;background:#fff;color:#24281C}#res{position:sticky;top:0;z-index:9999;background:#FFF4B8;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}section{padding:8px 12px;border-top:1px solid #ddd}h2{font-size:15px;margin:4px 0}.sc{overflow-x:auto;margin:6px 0;padding:4px 0}.box{transform:translateZ(0);outline:1px dashed #aaa;min-height:20px}</style></head>
<body><div id="res">재는 중…</div><div id="rows"></div><script>${js.replace(/<\/script/g, "<\\/script")}</script></body></html>`)
console.log("width.html 을 만들었어요:", names.length, "개 부품")
