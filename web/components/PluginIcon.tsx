import type { ReactNode } from "react";
import { FREE_ART } from "./freeArt";
// 앱스토어처럼 보이는 플러그인 그림. 직접 그린 것이며 네이버, 카카오 같은 회사 로고는 쓰지 않는다.
const Y = "#A9D0FF", INK = "#0E2238", W = "#fff", G = "#1B5CC8", L = "#CFE2FA", O = "#0E2238";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ART: Record<string, ReactNode> = {
  map: <><path d="M10 20l14-6 16 6 14-6v32l-14 6-16-6-14 6z" fill={W} /><path d="M24 14v32M40 20v32" stroke={L} strokeWidth="3" /><path d="M32 46c-8-9-12-14-12-20a12 12 0 0 1 24 0c0 6-4 11-12 20z" fill={O} /><circle cx="32" cy="26" r="4.5" fill={W} /></>,
  "naver-booking": <><rect x="13" y="16" width="38" height="36" rx="7" fill={W} /><path d="M13 23a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7v4H13z" fill={Y} /><path d="M23 11v9M41 11v9" stroke={W} strokeWidth="4" {...line} /><path d="M23 39l6.500 6.500L42 33" stroke={G} strokeWidth="5" {...line} /></>,
  "kakao-chat": <><path d="M27 12c-9.400 0-17 6-17 13.500 0 4.800 3 8.900 7.600 11.300L16 44l8.500-5.100c.8.100 1.700.1 2.500.1 9.400 0 17-6 17-13.500S36.400 12 27 12z" fill={Y} /><path d="M41 28c8 0 14 5 14 11.200 0 3.900-2.400 7.300-6.200 9.300L50 54l-6.800-3.800c-7.900.6-15.200-4.200-15.200-11C28 33 33.500 28 41 28z" fill={W} /><path d="M35 39h.1M41.500 39h.1M48 39h.1" stroke={INK} strokeWidth="4" {...line} /></>,
  "intro-video": <><rect x="10" y="15" width="44" height="34" rx="9" fill={W} /><path d="M27 24.500v15a1.500 1.500 0 0 0 2.300 1.300l12-7.500a1.500 1.500 0 0 0 0-2.600l-12-7.500a1.500 1.500 0 0 0-2.300 1.300z" fill={O} /></>,
  "card-pay": <><rect x="15" y="13" width="38" height="26" rx="6" fill={W} transform="rotate(8 34 26)" /><rect x="10" y="23" width="42" height="28" rx="6" fill={INK} /><path d="M10 30h42v6H10z" fill={G} /><rect x="16" y="41" width="10" height="5" rx="2" fill={Y} /><path d="M38 43.500h8" stroke={W} strokeWidth="3" {...line} /></>,
  alimtalk: <><path d="M32 12a14 14 0 0 1 14 14v9l5 8H13l5-8v-9a14 14 0 0 1 14-14z" fill={W} /><path d="M26 47a6 6 0 0 0 12 0z" fill={INK} /><path d="M32 12V9" stroke={W} strokeWidth="5" {...line} /><circle cx="46" cy="18" r="8" fill={O} /><path d="M46 14.500v4M46 21.800v.1" stroke={W} strokeWidth="2.600" {...line} /></>,
  "fax-order": <><rect x="20" y="9" width="24" height="20" rx="3" fill={W} stroke={INK} strokeWidth="2.500" /><path d="M25 16h14M25 21.500h9" stroke={G} strokeWidth="2.800" {...line} /><rect x="9" y="26" width="46" height="20" rx="6" fill={INK} /><rect x="17" y="37" width="30" height="17" rx="3" fill={Y} /><path d="M23 43h18M23 48h11" stroke={INK} strokeWidth="2.800" {...line} /><circle cx="48" cy="32" r="2" fill={L} /></>,
  tracking: <><rect x="7" y="18" width="31" height="25" rx="4" fill={W} /><path d="M38 25h9.500a3 3 0 0 1 2.500 1.300L57 35v8H38z" fill={Y} /><path d="M43 29h4.500l3.500 5h-8z" fill={INK} /><circle cx="18" cy="45" r="6" fill={INK} /><circle cx="46" cy="45" r="6" fill={INK} /><circle cx="18" cy="45" r="2.200" fill={W} /><circle cx="46" cy="45" r="2.200" fill={W} /><path d="M14 26h14M14 32h8" stroke={G} strokeWidth="3" {...line} /></>,
  booking: <><rect x="11" y="14" width="36" height="36" rx="7" fill={W} /><path d="M11 21a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v4H11z" fill={O} /><path d="M19 33h.1M29 33h.1M19 41h.1" stroke={INK} strokeWidth="5" {...line} /><circle cx="43" cy="43" r="11.500" fill={INK} /><path d="M43 37v6.500l4 2.500" stroke={W} strokeWidth="3" {...line} /></>,
  calculator: <><rect x="15" y="9" width="34" height="46" rx="7" fill={W} /><rect x="20" y="14" width="24" height="11" rx="3" fill={L} /><path d="M33 19.500h7" stroke={G} strokeWidth="3" {...line} /><path d="M23 33h.1M32 33h.1M23 41h.1M32 41h.1M23 49h.1M32 49h.1M41 33h.1" stroke={INK} strokeWidth="5.500" {...line} /><path d="M41 41v8" stroke={O} strokeWidth="5.500" {...line} /></>,
};
/** 새로 등록한 플러그인은 퍼즐 조각 그림을 쓴다. 모든 그림은 파란 바탕 하나에 흰색, 남색, 하늘색만 쓴다. */
const PUZZLE = <path d="M14 24a3 3 0 0 1 3-3h8c-2-7 3-10 7-10s9 3 7 10h8a3 3 0 0 1 3 3v8c-7-2-10 3-10 7s3 9 10 7v5a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill={W} />;
export function PluginIcon({ slug, size = 64 }: { slug: string; size?: number }) {
  return <span className="app-icon" aria-hidden="true" style={{ width: size, height: size, background: "#3B70B8" }}><svg viewBox="0 0 64 64" width="100%" height="100%">{ART[slug] ?? FREE_ART[slug] ?? PUZZLE}</svg></span>;
}
