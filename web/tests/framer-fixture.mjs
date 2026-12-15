// 시험할 때만 쓴다: NODE_OPTIONS=--import=./tests/framer-fixture.mjs — shop.framer.website와 토스페이먼츠 요청을 시험용으로 돌린다.
import { createServer } from "node:http";
const real = globalThis.fetch, pays = new Map(), log = [];
globalThis.fetch = async (u, o) => {
  const url = String(u);
  if (url.startsWith("https://api.tosspayments.com/v1/payments/")) {
    const path = url.split("/payments/")[1], J = (d, s = 200) => Response.json(d, { status: s });
    if (o.headers.authorization !== `Basic ${Buffer.from("test_sk_fixture:").toString("base64")}`) return J({ code: "UNAUTHORIZED_KEY" }, 401);
    if (path !== "confirm") { const p = pays.get(path); return p ? J(p) : J({ code: "NOT_FOUND_PAYMENT" }, 404); }
    const b = JSON.parse(o.body), p = pays.get(b.paymentKey); log.push(b);
    if (p.orderId !== b.orderId || p.totalAmount !== b.amount) return J({ code: "FORBIDDEN_REQUEST" }, 403);
    if (p.down) { p.down = false; throw new Error("연결 끊김 흉내"); }
    if (p.reject) return J({ code: "REJECT_CARD_COMPANY", message: "한도를 초과했습니다." }, 403);
    Object.assign(p, { status: "DONE", receipt: { url: "https://dashboard.tosspayments.com/receipt/x" } }); return J(p);
  }
  return real(url.replace("https://shop.framer.website", "http://127.0.0.1:54399/site"), o);
};
// 브라우저의 가짜 결제창이 '카드 인증 끝'을 알리는 곳. next가 여러 프로세스면 먼저 뜬 곳만 듣는다.
createServer((q, r) => { let t = ""; q.on("data", (c) => (t += c)).on("end", () => { r.setHeader("access-control-allow-origin", "*"); r.setHeader("access-control-allow-headers", "*"); if (q.method === "POST") { const p = JSON.parse(t); pays.set(p.paymentKey, p); } r.end(JSON.stringify(log)); }); }).on("error", () => {}).listen(54400, "127.0.0.1").unref();
