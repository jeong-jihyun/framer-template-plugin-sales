"use client";
import { useEffect, useRef, useState } from "react";
const SIZE = { PC: [1280, 800], 폰: [390, 760] } as const;
/** 견본을 실제 폭으로 띄워 작게 보여 준다. 안에서 그대로 눌러 볼 수 있다. */
export function Preview({ src, name }: { src: string; name: string }) {
  const [view, setView] = useState<keyof typeof SIZE>("PC");
  const [room, setRoom] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setRoom(e.contentRect.width));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const [w, h] = SIZE[view];
  const scale = Math.min(1, room / w);
  return (
    <div className="preview">
      <div className="seg two-seg" role="group" aria-label="볼 화면">{(["PC", "폰"] as const).map((k) => <button type="button" key={k} aria-pressed={view === k} onClick={() => setView(k)}>{k} 화면</button>)}</div>
      <div ref={box}>{room > 0 && <div className="frame" style={{ width: w * scale, height: h * scale }}><iframe key={view} src={src} title={`${name} ${view} 미리보기`} style={{ width: w, height: h, transform: `scale(${scale})` }} /></div>}</div>
      <a className="btn quiet" href={src} target="_blank" rel="noopener">새 창에서 크게 보기</a>
    </div>
  );
}
