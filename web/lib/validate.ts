import { cleanCopyUrl, COPY_HELP, rowsOf, toWon } from "./plugins";
// 입력 규칙. 화면과 서버가 같은 함수를 쓴다. (기능정의서 4장)
export function itemNameError(name: string): string | null {
  const n = [...name.trim()].length;
  if (n === 0) return "상품 이름을 적어 주세요";
  if (n > 40) return "상품 이름을 40자 안으로 적어 주세요";
  return null;
}
export function goalError(v: string): string | null {
  return /^\d{1,6}$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 100000 ? null : "목표는 1부터 100,000 사이 숫자로 적어 주세요";
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 로그인 뒤 돌아갈 곳. 우리 사이트 안 주소만 허용한다. */
export const safeNext = (n: string | null | undefined) => (n && /^\/(?![/\\])/.test(n) ? n : "/admin");

const len = (s: string) => [...s.trim()].length;
export type AssetText = { name: string; qty: string; license: string; evidence: string; expiresAt: string };
export function assetErrors(a: AssetText): Partial<Record<keyof AssetText, string>> {
  const e: Partial<Record<keyof AssetText, string>> = {};
  if (len(a.name) < 1) e.name = "자산 이름을 적어 주세요";
  else if (len(a.name) > 60) e.name = "자산 이름을 60자 안으로 적어 주세요";
  if (!/^\d{1,4}$/.test(a.qty.trim()) || Number(a.qty) < 1) e.qty = "개수는 1부터 9,999 사이 숫자로 적어 주세요";
  if (len(a.license) > 100) e.license = "라이선스 종류를 100자 안으로 적어 주세요";
  if (len(a.evidence) > 500) e.evidence = "출처를 500자 안으로 적어 주세요";
  if (a.expiresAt && (!/^\d{4}-\d{2}-\d{2}$/.test(a.expiresAt) || new Date(`${a.expiresAt}T00:00:00Z`).toJSON()?.slice(0, 10) !== a.expiresAt)) e.expiresAt = "기한 날짜를 다시 골라 주세요";
  return e;
}
export type ItemText = { name: string; priceText: string; pages: string; compat: string; licenseText: string };
export function itemErrors(i: ItemText): Partial<Record<keyof ItemText, string>> {
  const e: Partial<Record<keyof ItemText, string>> = {};
  const n = itemNameError(i.name);
  if (n) e.name = n;
  if (len(i.priceText) > 30) e.priceText = "가격을 30자 안으로 적어 주세요";
  if (i.pages.trim() && (!/^\d{1,3}$/.test(i.pages.trim()) || Number(i.pages) < 1)) e.pages = "페이지 수는 1부터 999 사이 숫자로 적어 주세요";
  if (len(i.compat) > 60) e.compat = "호환 버전을 60자 안으로 적어 주세요";
  if (len(i.licenseText) > 500) e.licenseText = "라이선스 문구를 500자 안으로 적어 주세요";
  return e;
}
export const FILE_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const FILE_MAX = 5 * 1024 * 1024;
export function fileError(f: { type: string; size: number }): string | null {
  if (!FILE_TYPES[f.type]) return "PDF나 사진(PNG·JPG·WebP) 파일을 골라 주세요";
  if (f.size > FILE_MAX) return "5MB보다 작은 파일을 골라 주세요";
  return null;
}

export type ContrastText = { name: string; fg: string; bg: string };
export const HEX = /^#[0-9a-f]{6}$/i;
/** #을 빼거나 세 글자로 적어도 받는다. */
export function cleanHex(v: string): string {
  const s = v.trim().replace(/^#?/, "#").toUpperCase();
  return /^#[0-9A-F]{3}$/.test(s) ? `#${[...s.slice(1)].map((c) => c + c).join("")}` : s;
}
export function contrastErrors(c: ContrastText): Partial<Record<keyof ContrastText, string>> {
  const e: Partial<Record<keyof ContrastText, string>> = {};
  if (len(c.name) < 1 || len(c.name) > 30) e.name = "글자 이름을 30자 안으로 적어 주세요";
  if (!HEX.test(cleanHex(c.fg))) e.fg = "색은 #4A2A3F처럼 적어 주세요";
  if (!HEX.test(cleanHex(c.bg))) e.bg = "색은 #FFFFFF처럼 적어 주세요";
  return e;
}

export function compareVersions(a: string, b: string): number {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
export type VersionText = { number: string; date: string; changes: string; notice: string };
export function versionErrors(v: VersionText, latest: string | null): Partial<Record<keyof VersionText, string>> {
  const e: Partial<Record<keyof VersionText, string>> = {};
  if (!/^\d{1,4}(\.\d{1,4}){0,2}$/.test(v.number.trim())) e.number = "버전은 1.4처럼 숫자와 점으로 적어 주세요";
  else if (latest && compareVersions(v.number.trim(), latest) <= 0) e.number = `이전 버전(${latest})보다 큰 번호를 적어 주세요`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) e.date = "올린 날짜를 골라 주세요";
  if (len(v.changes) < 1) e.changes = "바뀐 내용을 적어 주세요";
  else if (len(v.changes) > 500) e.changes = "바뀐 내용을 500자 안으로 적어 주세요";
  if (len(v.notice) > 500) e.notice = "공지 문구를 500자 안으로 적어 주세요";
  return e;
}

export type AskText = { email: string; body: string; agree: boolean };
export function askErrors(a: AskText): Partial<Record<keyof AskText, string>> {
  const e: Partial<Record<keyof AskText, string>> = {};
  if (!EMAIL_RE.test(a.email.trim()) || a.email.trim().length > 200) e.email = "이메일 주소를 다시 확인해 주세요";
  if (len(a.body) < 1) e.body = "문의 내용을 적어 주세요";
  else if (len(a.body) > 500) e.body = "내용을 500자 안으로 적어 주세요";
  if (!a.agree) e.agree = "동의해 주셔야 답을 드릴 수 있어요";
  return e;
}

/** 구매 버튼이 갈 수 있는 곳. 엉뚱한 주소로 손님을 보내지 않도록 정해 둔다. */
export const BUY_HOSTS = ["framer.com", "framer.link", "lemonsqueezy.com", "gumroad.com", "polar.sh", "contra.com"];
/** 비우면 "", 쓸 수 없는 주소면 null */
export function cleanBuyUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  u.protocol = "https:";
  return !u.username && !u.port && u.href.length <= 500 && BUY_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)) ? u.href : null;
}
export type ShelfText = { summary: string; detail: string; has: string; note: string; buyUrl: string };
export function shelfErrors(s: ShelfText): Partial<Record<keyof ShelfText, string>> {
  const e: Partial<Record<keyof ShelfText, string>> = {};
  if (len(s.summary) > 80) e.summary = "한 줄 소개를 80자 안으로 적어 주세요";
  if (len(s.detail) > 1000) e.detail = "설명을 1,000자 안으로 적어 주세요";
  const has = rowsOf(s.has);
  if (has.length > 12 || has.some((x) => len(x) > 100)) e.has = "12줄, 한 줄 100자 안으로 적어 주세요";
  if (len(s.note) > 300) e.note = "300자 안으로 적어 주세요";
  if (cleanBuyUrl(s.buyUrl) === null) e.buyUrl = "Framer, Lemon Squeezy, Gumroad, Polar, Contra의 구매 주소만 쓸 수 있어요";
  return e;
}

export const SELL_AT = ["Framer", "내 사이트", "둘 다"] as const;
export type SellAt = (typeof SELL_AT)[number];
export type SellText = { priceWon: string; copyUrl: string };
/** 내 사이트에서 팔 때 필요한 것. Framer에서만 팔면 검사하지 않는다. */
export function sellErrors(at: SellAt, paid: boolean, s: SellText): Partial<Record<keyof SellText, string>> {
  const e: Partial<Record<keyof SellText, string>> = {};
  if (at === "Framer") return e;
  const n = toWon(s.priceWon);
  if (paid && !(n >= 100 && n <= 100_000_000)) e.priceWon = "100원부터 1억 원까지 숫자로 적어 주세요";
  const c = cleanCopyUrl(s.copyUrl);
  if (!c) e.copyUrl = c === null ? COPY_HELP : "산 사람에게 줄 복사 링크를 적어 주세요";
  return e;
}
export function makerErrors(m: { name: string; intro: string }): { name?: string; intro?: string } {
  const e: { name?: string; intro?: string } = {};
  if (len(m.name) < 2 || len(m.name) > 20) e.name = "이름을 2자에서 20자 사이로 적어 주세요";
  else if (/판짜기|layout ?bench|관리자|framer|프레이머/i.test(m.name)) e.name = "이 상점이나 Framer로 오해할 수 있는 이름은 쓸 수 없어요";
  if (len(m.intro) > 200) e.intro = "200자 안으로 적어 주세요";
  return e;
}
