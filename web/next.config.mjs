import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
/** @type {import('next').NextConfig} */
export default {
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  // 1~5단계 때의 주소로 들어와도 옮긴 화면으로 보낸다.
  redirects: async () => ["items", "sales", "inquiries", "settings"].map((p) => ({ source: `/${p}/:rest*`, destination: `/admin/${p}/:rest*`, permanent: false })),
};
