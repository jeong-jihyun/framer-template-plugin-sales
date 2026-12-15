// 시험할 때만 쓴다: NODE_OPTIONS=--import=./tests/framer-fixture.mjs — shop.framer.website 요청을 시험 서버로 돌린다.
const real = globalThis.fetch;
globalThis.fetch = (u, o) => real(String(u).replace("https://shop.framer.website", "http://127.0.0.1:54399/site"), o);
