// 가맹점 개통. 플러그인마다 채울 빈칸과 검사, 주문 계산, 보낼 문구와 발주서를 만드는 순수 함수만 둔다.
export type Input = { k: string; label: string; hint?: string; ph?: string; secret?: boolean; must?: boolean; pick?: readonly string[]; long?: boolean };
export type Module = { slug: string; name: string; needsOrder?: boolean; embed?: string; inputs: Input[]; link?: { name: string; url: string } };
export const WAYS = ["찾아가기", "가게 배달", "택배"] as const;
const SOLAPI: Input[] = [
  { k: "solapiKey", label: "솔라피 API Key", must: true, ph: "NCS로 시작해요" }, { k: "solapiSecret", label: "솔라피 API Secret", must: true, secret: true },
  { k: "solapiFrom", label: "솔라피에 등록한 발신번호", must: true, ph: "예: 0212345678" },
];
/** 주문을 받는 데 필요한 기본 빈칸. 주문서를 쓰는 플러그인이 하나라도 있으면 먼저 채운다. */
export const BASIC: Input[] = [
  { k: "products", label: "파는 상품", must: true, long: true, ph: "축하화환 | 89000 | 3단 화환\n꽃다발 | 45000 | 제철 꽃", hint: "한 줄에 하나씩, 이름 | 가격 | 설명 순서로 적어요. 다 팔린 것은 줄을 지우면 사라져요." },
  { k: "way", label: "손님이 받는 방법", must: true, pick: WAYS }, { k: "ribbon", label: "리본·카드 문구 받기", must: true, pick: ["받지 않기", "받기"] },
  { k: "notice", label: "주문서에 보일 안내", long: true, ph: "예: 오후 4시 뒤 주문은 다음 날 보내 드려요" },
];
export const MODULES: Module[] = [
  { slug: "map", name: "지도·길 찾기", embed: "지도", link: { name: "카카오 개발자 사이트", url: "https://developers.kakao.com/console/app" }, inputs: [{ k: "addr", label: "가게 주소", must: true, ph: "예: 성남시 분당구 정자일로 00" }, { k: "kakaoJsKey", label: "카카오 JavaScript 키 (지도 그림까지 보일 때)", hint: "없어도 주소와 길 찾기 버튼은 보여요. 넣을 때는 카카오 앱 설정의 웹 주소에 이 사이트 주소도 등록해 주세요." }] },
  { slug: "naver-booking", name: "네이버 예약 버튼", embed: "버튼", link: { name: "네이버 스마트플레이스", url: "https://new.smartplace.naver.com/" }, inputs: [{ k: "bookingUrl", label: "네이버 예약 주소", must: true, ph: "https://booking.naver.com/…" }, { k: "bookingText", label: "버튼 글자", ph: "네이버로 예약하기" }] },
  { slug: "kakao-chat", name: "카카오톡 문의 버튼", embed: "버튼", link: { name: "카카오톡 채널 관리자센터", url: "https://center-pf.kakao.com/" }, inputs: [{ k: "channelUrl", label: "카카오톡 채널 주소", must: true, ph: "https://pf.kakao.com/_abcd" }, { k: "chatText", label: "버튼 글자", ph: "카카오톡으로 문의하기" }] },
  { slug: "intro-video", name: "소개 영상", embed: "영상", link: { name: "유튜브 스튜디오", url: "https://studio.youtube.com/" }, inputs: [{ k: "videoUrl", label: "유튜브 영상 주소", must: true, ph: "https://youtu.be/…" }, { k: "videoTitle", label: "영상 제목", ph: "예: 1분 가게 소개" }] },
  { slug: "card-pay", name: "카드 결제", needsOrder: true, embed: "주문 버튼", link: { name: "토스페이먼츠 개발자센터", url: "https://developers.tosspayments.com/my/api-keys" }, inputs: [{ k: "tossClient", label: "클라이언트 키", must: true, ph: "test_ck_ 로 시작해요", hint: "'API 개별 연동 키'에 있는 것을 넣어요. 결제위젯용(gck, gsk) 키는 쓸 수 없어요." }, { k: "tossSecret", label: "시크릿 키", must: true, secret: true }] },
  { slug: "alimtalk", name: "알림톡·문자 보내기", needsOrder: true, link: { name: "솔라피 API 키 화면", url: "https://console.solapi.com/credentials" }, inputs: [...SOLAPI, { k: "pfId", label: "카카오 채널 ID (pfId)", hint: "비워 두면 문자로 보내요. 문구 심사를 통과한 뒤 아래 세 칸과 함께 넣으면 알림톡으로 바뀌어요." }, { k: "tplNew", label: "'주문 접수' 문구 번호" }, { k: "tplReady", label: "'준비·발송' 문구 번호" }, { k: "tplDone", label: "'완료' 문구 번호" }] },
  { slug: "fax-order", name: "발주서 팩스 보내기", needsOrder: true, link: { name: "솔라피 API 키 화면", url: "https://console.solapi.com/credentials" }, inputs: [...SOLAPI, { k: "faxTo", label: "발주서를 받을 팩스 번호", must: true, ph: "예: 0311234567" }] },
  { slug: "tracking", name: "배송 조회", needsOrder: true, link: { name: "스마트택배 API", url: "https://tracking.sweettracker.co.kr/" }, inputs: [{ k: "trackKey", label: "스마트택배 API 키", must: true, secret: true }] },
];
export const moduleOf = (slug: string) => MODULES.find((m) => m.slug === slug);
export type Settings = Record<string, string>;

const url = (s: string) => { try { const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); return u.username || u.port ? null : u; } catch { return null; } };
export const youtubeId = (s: string) => { const u = url(s.trim()); if (!u) return null; const h = u.hostname.replace(/^(www|m)\./, ""); const id = h === "youtu.be" ? u.pathname.slice(1) : h === "youtube.com" || h === "youtube-nocookie.com" ? u.searchParams.get("v") ?? /^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname)?.[1] : null; return id && /^[\w-]{11}$/.test(id) ? id : null; };
export const channelId = (s: string) => /^(?:(?:https?:\/\/)?pf\.kakao\.com\/)?(_[A-Za-z0-9]{2,20})(?:\/.*)?$/.exec(s.trim())?.[1] ?? null;
export const bookingLink = (s: string) => { const u = url(s.trim()); return u && ["booking.naver.com", "m.booking.naver.com", "naver.me", "map.naver.com", "m.place.naver.com", "pcmap.place.naver.com"].includes(u.hostname) && u.pathname.length > 1 ? `https://${u.host}${u.pathname}${u.search}` : null; };
export const digits = (s: string) => s.replace(/[^\d]/g, "");
export const isPhone = (s: string) => /^0\d{8,10}$/.test(digits(s)) || /^1[568]\d{6}$/.test(digits(s));
export const isMobile = (s: string) => /^01[016789]\d{7,8}$/.test(digits(s));

export type Product = { id: string; name: string; price: number; note: string };
/** 이름 | 가격 | 설명. 번호는 이름과 값으로 만들어, 손님이 보는 사이 값이 바뀌면 주문이 멈춘다. */
export function products(text: string): Product[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [name = "", price = "", ...rest] = l.split("|").map((x) => x.trim()); const n = /^\d{1,8}$/.test(price.replace(/[,원\s]/g, "")) ? Number(price.replace(/[,원\s]/g, "")) : NaN; return { id: `${name}#${n}`, name, price: n, note: rest.join(" ") }; });
}
/** 빈칸 검사. 이미 저장된 비밀 칸(kept)은 비워 두어도 된다. */
export function inputErrors(inputs: Input[], v: Settings, kept: string[] = []): Record<string, string> {
  const e: Record<string, string> = {};
  for (const i of inputs) {
    const s = (v[i.k] ?? "").trim();
    if (!s) { if (i.must && !(i.secret && kept.includes(i.k))) e[i.k] = i.pick ? "하나를 골라 주세요" : "이 칸을 채워 주세요"; continue; }
    if (s.length > (i.k === "products" ? 4000 : i.long ? 500 : 300)) e[i.k] = "너무 길어요. 줄여서 적어 주세요";
    else if (i.pick && !i.pick.includes(s)) e[i.k] = "하나를 골라 주세요";
    else if (i.k === "products") { const p = products(s); if (p.length > 50) e[i.k] = "상품은 50개까지 넣을 수 있어요"; else { const at = p.findIndex((x) => !x.name || x.name.length > 40 || !(x.price > 0)); if (at >= 0) e[i.k] = `${at + 1}번째 줄을 '이름 | 가격 | 설명' 순서로 고쳐 주세요`; else if (new Set(p.map((x) => x.name)).size < p.length) e[i.k] = "이름이 같은 상품이 있어요"; } }
    else if (i.k === "bookingUrl" && !bookingLink(s)) e[i.k] = "네이버 예약이나 네이버 지도 주소를 넣어 주세요";
    else if (i.k === "channelUrl" && !channelId(s)) e[i.k] = "pf.kakao.com/_ 로 시작하는 채널 주소를 넣어 주세요";
    else if (i.k === "videoUrl" && !youtubeId(s)) e[i.k] = "유튜브 영상 주소를 넣어 주세요";
    else if (i.k === "tossClient" && !/^(test|live)_ck_\w+$/.test(s)) e[i.k] = "test_ck_ 나 live_ck_ 로 시작하는 키를 넣어 주세요";
    else if (i.k === "tossSecret" && !/^(test|live)_sk_\w+$/.test(s)) e[i.k] = "test_sk_ 나 live_sk_ 로 시작하는 키를 넣어 주세요";
    else if (i.k === "kakaoJsKey" && !/^[0-9a-f]{32}$/i.test(s)) e[i.k] = "32자리 JavaScript 키를 넣어 주세요";
    else if ((i.k === "solapiFrom" || i.k === "faxTo") && !isPhone(s)) e[i.k] = "번호를 다시 확인해 주세요";
  }
  if (inputs.some((i) => i.k === "pfId")) { const set = ["pfId", "tplNew", "tplReady", "tplDone"], on = set.filter((k) => (v[k] ?? "").trim()); if (on.length && on.length < 4) for (const k of set) if (!on.includes(k)) e[k] = "알림톡으로 보내려면 네 칸을 모두 채워 주세요"; }
  return e;
}

export type OrderForm = { items: { id: string; n: number }[]; who: string; phone: string; when: string; to: string; toPhone: string; addr: string; from: string; ribbon: string; memo: string; agree: boolean };
export type Detail = { lines: { name: string; n: number; sum: number }[]; way: string; who: string; when: string; to: string; toPhone: string; addr: string; from: string; ribbon: string; memo: string };
const one = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
/** 손님이 보낸 것에서 금액은 쓰지 않는다. 설정에 있는 값으로 여기서 계산한다. nowKst는 한국 시각 "2026-12-17T09:00" */
export function readOrder(raw: unknown, set: Settings, nowKst: string): { errors: Record<string, string> } | { errors: null; amount: number; phone: string; detail: Detail } {
  const b = (raw ?? {}) as Partial<Record<keyof OrderForm, unknown>>, e: Record<string, string> = {}, list = products(set.products ?? ""), way = set.way;
  const items = Array.isArray(b.items) ? b.items as { id?: unknown; n?: unknown }[] : [], lines: Detail["lines"] = [];
  for (const i of items) {
    const p = list.find((x) => x.id === i?.id), n = i?.n;
    if (!p) e.items = "그 사이 상품이 바뀌었어요. 화면을 새로 열어 주세요";
    else if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 99) e.items = "한 상품은 99개까지 주문할 수 있어요";
    else if (lines.some((l) => l.name === p.name)) e.items = "같은 상품이 두 번 담겼어요";
    else lines.push({ name: p.name, n, sum: p.price * n });
  }
  if (!items.length) e.items = "상품을 골라 주세요";
  const d: Detail = { lines, way, who: one(b.who), when: one(b.when), to: one(b.to), toPhone: digits(one(b.toPhone)), addr: one(b.addr), from: one(b.from), ribbon: one(b.ribbon), memo: one(b.memo) }, phone = digits(one(b.phone));
  if (!d.who || d.who.length > 20) e.who = "이름을 20자 안으로 적어 주세요";
  if (!isMobile(phone)) e.phone = "휴대폰 번호를 다시 확인해 주세요";
  if (way === "택배") d.when = "";
  else if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d.when)) e.when = "날짜와 시각을 골라 주세요";
  else if (d.when <= nowKst) e.when = "지금보다 뒤의 시각을 골라 주세요";
  if (way === "찾아가기") { d.to = d.toPhone = d.addr = ""; }
  else {
    if (!d.to || d.to.length > 40) e.to = "받는 분이나 장소를 40자 안으로 적어 주세요";
    if (!d.addr || d.addr.length > 150) e.addr = "받는 주소를 150자 안으로 적어 주세요";
    if (d.toPhone && !isPhone(d.toPhone)) e.toPhone = "받는 분 전화번호를 다시 확인해 주세요";
  }
  if (set.ribbon !== "받기") { d.from = d.ribbon = ""; } else if (d.from.length > 40 || d.ribbon.length > 60) e.ribbon = "보내는 분은 40자, 문구는 60자까지 적을 수 있어요";
  if (d.memo.length > 100) e.memo = "100자 안으로 적어 주세요";
  if (b.agree !== true) e.agree = "동의해 주셔야 주문할 수 있어요";
  const amount = lines.reduce((s, l) => s + l.sum, 0);
  if (amount > 10_000_000) e.items = "한 번에 1,000만 원까지 주문할 수 있어요";
  return Object.keys(e).length ? { errors: e } : { errors: null, amount, phone, detail: d };
}
export const titleOf = (d: Detail) => `${d.lines[0].name}${d.lines.length > 1 ? ` 외 ${d.lines.length - 1}건` : d.lines[0].n > 1 ? ` ${d.lines[0].n}개` : ""}`;
export const whenText = (w: string) => (w ? `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일 ${w.slice(11)}` : "");

export type Step = "new" | "ready" | "done";
/** 심사에 낼 문구. 가게가 솔라피에 그대로 붙여 넣는다. */
export const TEMPLATES: Record<Step, string> = {
  new: "[#{가게}] 주문을 받았어요.\n\n주문번호: #{번호}\n주문: #{상품}\n금액: #{금액}\n\n주문 내역은 아래에서 볼 수 있어요.\nhttps://#{주소}",
  ready: "[#{가게}] #{소식}\n\n주문번호: #{번호}\n주문: #{상품}\n\n주문 내역은 아래에서 볼 수 있어요.\nhttps://#{주소}",
  done: "[#{가게}] 주문이 완료됐어요. 고맙습니다.\n\n주문번호: #{번호}\n주문: #{상품}",
};
export function message(step: Step, o: { shop: string; no: string; detail: Detail; amount: number; link: string }): { text: string; variables: Record<string, string> } {
  const all: Record<string, string> = { "#{가게}": o.shop, "#{번호}": o.no, "#{상품}": titleOf(o.detail), "#{금액}": `${o.amount.toLocaleString("ko-KR")}원`, "#{주소}": o.link.replace(/^https?:\/\//, ""), "#{소식}": o.detail.way === "찾아가기" ? "준비를 마쳤어요. 찾으러 오세요." : "주문하신 상품을 보냈어요." };
  const variables = Object.fromEntries(Object.entries(all).filter(([k]) => TEMPLATES[step].includes(k)));
  return { text: Object.entries(variables).reduce((t, [k, v]) => t.replaceAll(k, v), TEMPLATES[step]), variables };
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** 팩스로 나가는 발주서. 흑백으로 흐리게 찍혀도 읽히게 큰 글자와 굵은 선만 쓴다. */
export function faxHtml(o: { shop: string; no: string; phone: string; detail: Detail; at: string }): string {
  const d = o.detail, row = (a: string, b: string) => (b ? `<tr><th>${a}</th><td>${esc(b)}</td></tr>` : "");
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>발주서 ${esc(o.no)}</title><style>body{margin:40px;font:20px/1.5 "Malgun Gothic","맑은 고딕","Noto Sans KR",sans-serif;color:#000;background:#fff}h1{font-size:40px;text-align:center;margin:0 0 24px;letter-spacing:12px}table{width:100%;border-collapse:collapse;margin-bottom:24px}th,td{border:2px solid #000;padding:12px;text-align:left;vertical-align:top}th{width:170px}.big{font-size:28px;font-weight:bold}</style></head><body><h1>발주서</h1><table>${row("보내는 곳", o.shop)}${row("주문번호", o.no)}${row("주문한 때", o.at)}</table><table><tr><th>상품</th><td class="big">${d.lines.map((l) => `${esc(l.name)} ${l.n}개`).join("<br>")}</td></tr>${d.when ? `<tr><th>도착 시각</th><td class="big">${esc(whenText(d.when))}</td></tr>` : ""}${row("받는 분", d.to)}${row("받는 분 전화", d.toPhone)}${row("받는 주소", d.addr)}${d.ribbon ? `<tr><th>리본 문구</th><td class="big">${esc(d.ribbon)}</td></tr>` : ""}${row("보내는 분", d.from)}${row("요청", d.memo)}${row("주문한 분", `${d.who} ${o.phone}`)}</table><table><tr><th>인수자 서명</th><td style="height:90px"></td></tr></table></body></html>`;
}

export const CARRIERS: Record<string, string> = { "04": "CJ대한통운", "05": "한진택배", "08": "롯데택배", "06": "로젠택배", "01": "우체국택배" };
export type Track = { done: boolean; level: number; steps: { at: string; where: string; what: string }[] };
/** 스마트택배 답. 모양이 다르면 null */
export function readTrack(raw: unknown): Track | null {
  const r = raw as { trackingDetails?: { timeString?: string; where?: string; kind?: string }[]; level?: number; complete?: boolean; completeYN?: string } | null;
  if (!r || !Array.isArray(r.trackingDetails)) return null;
  const level = Number(r.level) || 1;
  return { level, done: r.complete === true || r.completeYN === "Y" || level >= 6, steps: r.trackingDetails.map((s) => ({ at: String(s.timeString ?? ""), where: String(s.where ?? ""), what: String(s.kind ?? "") })).reverse() };
}
/** 설정이 끝나지 않은 까닭. 켤 수 있으면 "" */
export const blocked = (m: Module, set: Settings) => (m.needsOrder && Object.keys(inputErrors(BASIC, set)).length ? "먼저 위의 '가게와 상품'을 채워 주세요" : "");
