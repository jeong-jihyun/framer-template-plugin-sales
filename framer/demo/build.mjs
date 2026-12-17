// 상점의 "직접 눌러 보기" 견본을 만든다. framer/free 를 고쳤으면 framer/tests 에서 npm install 뒤 `npm run demo` 를 다시 돌린다.
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "fs"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
import { createRequire } from "module"
const here = dirname(fileURLToPath(import.meta.url)), tests = join(here, "../tests"), out = join(here, "../../web/public/parts"), tmp = join(here, ".tmp")
const { buildSync } = createRequire(join(tests, "package.json"))("esbuild")
const names = readdirSync(join(here, "../free")).filter((f) => f.endsWith(".tsx")).map((f) => f.slice(0, -4))
export const slugOf = (n) => n.replace(/[A-Z]/g, (c, i) => (i ? "-" : "") + c.toLowerCase())
rmSync(out, { recursive: true, force: true }); rmSync(tmp, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); mkdirSync(tmp)
writeFileSync(join(tmp, "go.tsx"), `import { createRoot } from "react-dom/client"
import { props, recent, withPage } from "../props.mjs"
export function go(name, C) {
  if (name === "RecentViews") try { localStorage.setItem("lb-recent-views", JSON.stringify(recent.map(([n, h]) => ({ link: location.pathname + location.search + h, name: n, image: "" })))) } catch {}
  const extra = { ...(props[name] || {}) }
  if (name === "SimpleTabs") { extra.titles = ["메뉴", "오시는 길", "예약"]; extra.screens = ["따뜻한 커피와 갓 구운 쿠키가 있어요.", "예시역 1번 출구에서 걸어서 5분이에요.", "전화나 홈페이지로 예약해 주세요."].map((t) => <p style={{ margin: 0, padding: 16 }}>{t}</p>) }
  if (withPage.includes(name)) document.getElementById("page").hidden = false
  createRoot(document.getElementById("part")).render(<C {...(C.defaultProps || {})} {...extra} />)
}`)
for (const n of names) writeFileSync(join(tmp, slugOf(n) + ".tsx"), `import C from "../../free/${n}.tsx"\nimport { go } from "./go"\ngo("${n}", C)`)
buildSync({ entryPoints: names.map((n) => join(tmp, slugOf(n) + ".tsx")), bundle: true, splitting: true, format: "esm", minify: true, jsx: "automatic", target: "es2020", outdir: out, chunkNames: "c-[hash]", alias: { framer: join(tests, "framer-mock.ts") }, nodePaths: [join(tests, "node_modules")], define: { "process.env.NODE_ENV": '"production"' } })
rmSync(tmp, { recursive: true })
// 상점의 '코드 복사'가 읽는 원본. 비밀이 없는 무료 부품과 설정형 부품만 둔다.
mkdirSync(join(out, "src"))
for (const n of names) copyFileSync(join(here, "../free", `${n}.tsx`), join(out, "src", `${slugOf(n)}.txt`))
copyFileSync(join(here, "../LayoutBenchPlugin.tsx"), join(out, "src/layout-bench-plugin.txt"))
const P = (t) => `<p>${t}</p>`
writeFileSync(join(out, "view.html"), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>플러그인 견본</title>
<style>body{margin:0;padding:16px;background:#fff;color:#24281C;font:400 16px/1.6 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}#page h2{margin:28px 0 6px;font-size:1.25rem}#page p{margin:0 0 12px}</style></head>
<body><div id="part"></div><main id="page" hidden><h2 id="notice">가게 소개</h2>${P("이 글은 견본이에요. 부품이 글과 함께 어떻게 움직이는지 보여 주려고 넣었어요.")}${P("골목 끝에 있는 작은 가게예요. 아침마다 커피를 볶고, 낮에는 동네 사람들이 쉬어 가요.")}<h2>오늘의 메뉴</h2>${P("따뜻한 커피와 갓 구운 쿠키가 있어요. 계절마다 재료를 바꿔요.")}${P("단골손님이 가장 많이 찾는 것은 고소한 라떼예요.")}<h2>오시는 길</h2>${P("예시역 1번 출구에서 걸어서 5분이에요. 건물 지하에 차를 댈 수 있어요.")}${P("비가 오는 날에는 지하 통로로 오시면 편해요.")}<h2>예약하기</h2>${P("네 분보다 많으면 미리 알려 주세요. 자리를 붙여 놓을게요.")}${P("바꾸거나 취소할 때는 하루 전까지 말씀해 주세요.")}</main>
<script>try{for(const s of [localStorage,sessionStorage])for(const k of Object.keys(s))if(k.startsWith("lb-"))s.removeItem(k)}catch(e){}
const p=new URLSearchParams(location.search).get("p")||"";if(/^[a-z]+(-[a-z]+)*$/.test(p)){const s=document.createElement("script");s.type="module";s.src="/parts/"+p+".js";document.body.append(s)}</script></body></html>`)
console.log(names.length, "개 견본을 만들었어요")
