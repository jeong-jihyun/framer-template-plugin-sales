import type { CSSProperties } from "react";
import { bookingLink, channelId, youtubeId } from "@/lib/shop";
import { shopByPub } from "@/lib/shopserver";
import { Copy, Fit, KakaoMap, Video } from "./Widget";

// 홈페이지 안에 끼워 넣는 조각. 설정 화면에서 바꾸면 홈페이지를 다시 게시하지 않아도 바뀐다.
export const dynamic = "force-dynamic";
export const metadata = { title: "플러그인", robots: { index: false } };
type P = { params: Promise<{ pub: string; slug: string }>; searchParams: Promise<{ c?: string; t?: string }> };
export default async function Page({ params, searchParams }: P) {
  const { pub, slug } = await params, q = await searchParams, s = await shopByPub(pub).catch(() => null);
  const hex = (v: string | undefined, d: string) => (/^[0-9a-f]{6}$/i.test(v ?? "") ? `#${v}` : d);
  const demo = pub === "demo", v = s?.settings ?? {}, on = !!s?.open && s.live.includes(slug);
  const look = { "--wc": hex(q.c, slug === "kakao-chat" ? "#FEE500" : slug === "naver-booking" ? "#03A94D" : "#24281C"), "--wt": hex(q.t, slug === "kakao-chat" ? "#191600" : "#FFFFFF") } as CSSProperties;
  const Go = ({ href, children }: { href: string | null; children: React.ReactNode }) => (demo ? <details className="w-demo"><summary className="w-btn">{children}</summary><p>견본이라 연결하지 않아요. 켜면 가게 주소로 바로 열려요.</p></details> : <a className="w-btn" href={href ?? "#"} target="_blank" rel="noopener noreferrer">{children}</a>);
  let body: React.ReactNode = null;
  if (!s) body = <p className="w-off">가게 번호를 다시 확인해 주세요.</p>;
  else if (!on) body = <p className="w-off">아직 켜지 않은 플러그인이에요. 설정 화면에서 켜 주세요.</p>;
  else if (slug === "map") { const far = `https://map.kakao.com/?q=${encodeURIComponent(v.addr)}`; body = <div className="w-map"><KakaoMap js={v.kakaoJsKey ?? ""} addr={v.addr} name={s.name} demo={demo} /><div className="w-addr"><p><b>{s.name}</b><span>{v.addr}</span></p><Copy text={v.addr} /><Go href={far}>길 찾기</Go></div></div>; }
  else if (slug === "naver-booking") body = <Go href={bookingLink(v.bookingUrl ?? "")}>{v.bookingText || "네이버로 예약하기"}</Go>;
  else if (slug === "kakao-chat") { const id = channelId(v.channelUrl ?? ""); body = <Go href={id && `https://pf.kakao.com/${id}/chat`}>{v.chatText || "카카오톡으로 문의하기"}</Go>; }
  else if (slug === "intro-video") body = <Video id={youtubeId(v.videoUrl ?? "") ?? ""} title={v.videoTitle || `${s.name} 소개 영상`} />;
  else if (slug === "card-pay") body = <a className="w-btn" href={`/s/${s.pub}`} target="_blank" rel="noopener">주문하기</a>;
  else body = <p className="w-off">홈페이지에 따로 놓지 않는 플러그인이에요. 켜 두면 주문이 들어올 때 움직여요.</p>;
  return <main className="w" style={look}><style>{"html,body{background:transparent}"}</style><Fit>{body}</Fit></main>;
}
