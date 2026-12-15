import { FRAMER_HOSTS } from "./hosts";
export const PLACES = ["블로그", "영상", "뉴스레터", "SNS", "기타"] as const;
export const DISCLOSURE = "이 글에는 추천 링크가 있어요. 이 링크로 가입하거나 결제하시면 제가 수수료를 받습니다.";
/** 추천 링크는 Framer로만 보낸다. 아무 곳으로나 보내는 주소로 쓰이지 않게 하려는 것이다. */
export function referralUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > 480) return null;
  let u: URL;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[\w.-]+:\d/.test(s) ? s : `https://${s}`); } catch { return null; }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return null;
  const ok = ["framer.com", "framer.link", ...FRAMER_HOSTS].some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  return ok ? u.href : null;
}
