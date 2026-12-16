// 시험할 때만 쓴다: NODE_OPTIONS=--import=./tests/framer-fixture.mjs — shop.framer.website와 토스페이먼츠 요청을 시험용으로 돌린다.
import { createServer } from "node:http";
const real = globalThis.fetch, pays = new Map(), log = [];
globalThis.fetch = async (u, o) => {
  const url = String(u);
  if (url.startsWith("https://api.solapi.com/")) {
    const path = url.slice(23), J = (d, s = 200) => Response.json(d, { status: s }), auth = /^HMAC-SHA256 apiKey=(\w+), date=(\S+), salt=(\w+), signature=(\w+)$/.exec(o.headers.authorization);
    const { createHmac } = await import("node:crypto");
    if (!auth || auth[1] !== "NCSOK" || createHmac("sha256", "goodsecret").update(auth[2] + auth[3]).digest("hex") !== auth[4]) return J({ errorCode: "SignatureDoesNotMatch", errorMessage: "서명이 맞지 않습니다" }, 403);
    if (path === "cash/v1/balance") return J({ balance: 5000, point: 20 });
    const b = JSON.parse(o.body); log.push({ path, ...b });
    if (path === "storage/v1/files") return J({ fileId: "ST01FX" });
    return b.messages[0].to === "01099999999" ? J({ failedMessageList: [{ statusMessage: "발신번호 미등록" }], groupInfo: {} }) : J({ failedMessageList: [], groupInfo: { count: { total: 1 } } });
  }
  if (url.startsWith("https://info.sweettracker.co.kr/")) { const q = new URL(url).searchParams; if (q.get("t_key") !== "trackok") return Response.json({ status: false, msg: "유효하지 않은 키" }, { status: 400 }); return Response.json(url.includes("companylist") ? { Company: [{ Code: "04", Name: "CJ대한통운" }] } : { level: 4, completeYN: "N", trackingDetails: [{ timeString: "2026-12-17 07:10", where: "성남", kind: "집화" }, { timeString: "2026-12-17 10:20", where: "옥천", kind: "간선상차" }] }); }
  if (url.startsWith("https://api.tosspayments.com/v1/payments/")) {
    const path = url.split("/payments/")[1], J = (d, s = 200) => Response.json(d, { status: s });
    if (o.headers.authorization !== `Basic ${Buffer.from("test_sk_fixture:").toString("base64")}`) return J({ code: "UNAUTHORIZED_KEY" }, 401);
    if (path.endsWith("/cancel")) { const p = pays.get(path.split("/")[0]); log.push({ cancel: p.paymentKey }); p.status = "CANCELED"; return J(p); }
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
