"use client";
import { useEffect, useRef, useState } from "react";
/** 내용 높이를 홈페이지에 알려 빈 곳이나 잘린 곳이 없게 한다. */
export function Fit({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, send = () => window.parent !== window && window.parent.postMessage({ layoutBench: Math.ceil(el.getBoundingClientRect().height) }, "*");
    const o = new ResizeObserver(send); o.observe(el); send(); return () => o.disconnect();
  }, []);
  return <div ref={box}>{children}</div>;
}
export function Video({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  if (on && id) return <iframe className="w-video" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />;
  return <button type="button" className="w-video" onClick={() => setOn(true)}>{id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" />}<span className="w-play" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span><b>{on ? "견본이라 영상이 없어요. 켜면 여기에서 바로 재생돼요." : title}</b></button>;
}
type Kakao = { maps: { load: (f: () => void) => void; Map: new (el: HTMLElement, o: object) => object; LatLng: new (a: string, b: string) => object; Marker: new (o: object) => object; services: { Geocoder: new () => { addressSearch: (a: string, f: (r: { x: string; y: string }[], s: string) => void) => void } } } };
export function KakaoMap({ js, addr, name, demo }: { js: string; addr: string; name: string; demo: boolean }) {
  const el = useRef<HTMLDivElement>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    if (!js) return;
    const s = document.createElement("script");
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${js}&libraries=services&autoload=false`;
    s.onerror = () => setBad(true);
    s.onload = () => { const k = (window as unknown as { kakao?: Kakao }).kakao; if (!k) return setBad(true); k.maps.load(() => new k.maps.services.Geocoder().addressSearch(addr, (r, st) => { if (st !== "OK" || !r[0] || !el.current) return setBad(true); const at = new k.maps.LatLng(r[0].y, r[0].x); new k.maps.Marker({ map: new k.maps.Map(el.current, { center: at, level: 3 }), position: at, title: name }); })); };
    document.head.append(s); return () => s.remove();
  }, [js, addr, name]);
  if (demo) return <div className="w-sketch" aria-hidden="true"><i /><span>견본 지도</span></div>;
  return js && !bad ? <div ref={el} className="w-kakao" role="img" aria-label={`${name} 지도`} /> : null;
}
export function Copy({ text }: { text: string }) {
  const [say, setSay] = useState("주소 복사");
  return <button type="button" className="w-copy" onClick={() => navigator.clipboard.writeText(text).then(() => setSay("복사했어요"), () => setSay("길게 눌러 복사하세요"))}>{say}</button>;
}
