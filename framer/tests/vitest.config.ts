import { defineConfig } from "vitest/config"
import { fileURLToPath } from "url"
// 부품 파일(../free)은 이 폴더 밖에 있어서 react를 이 폴더의 node_modules에서 찾게 알려 준다.
// Framer 대신 가짜 "framer" 모듈을 쓴다. 손님 기기 시간대가 달라도 맞는지 보려고 TZ=America/New_York 으로 돌린다(package.json).
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  resolve: {
    alias: {
      framer: here("./framer-mock.ts"),
      "react/jsx-runtime": here("./node_modules/react/jsx-runtime.js"),
      "react/jsx-dev-runtime": here("./node_modules/react/jsx-dev-runtime.js"),
      "react-dom/client": here("./node_modules/react-dom/client.js"),
      react: here("./node_modules/react/index.js"),
    },
  },
  esbuild: { jsx: "automatic" },
  test: { environment: "jsdom", include: ["*.test.tsx"] },
})
