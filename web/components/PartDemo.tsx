"use client";
import { useEffect, useRef, useState } from "react";
/** 부품 견본. 내용만큼 높이를 맞추고, 화면에 붙는 부품은 굴려 볼 수 있게 높이를 정해 둔다. */
const STICKY = ["back-to-top", "contact-dock", "notice-bar", "closed-popup", "seasonal", "read-progress", "text-size", "theme-switch", "table-of-contents", "print-button"];
export function PartDemo({ src, name }: { src: string; name: string }) {
  const ref = useRef<HTMLIFrameElement>(null), [h, setH] = useState(420), [turn, setTurn] = useState(0), sticky = STICKY.some((s) => src.endsWith(`=${s}`));
  useEffect(() => {
    if (sticky) return;
    let ro: ResizeObserver | null = null;
    const fit = () => { const d = ref.current?.contentDocument, part = d?.getElementById("part"); if (!d || !part) return false; const set = () => setH(Math.min(900, Math.max(96, Math.ceil(part.getBoundingClientRect().height) + 48))); ro?.disconnect(); ro = new ResizeObserver(set); ro.observe(part); return true; };
    fit(); const f = ref.current; f?.addEventListener("load", fit);
    return () => { f?.removeEventListener("load", fit); ro?.disconnect(); };
  }, [sticky, turn]);
  return <><iframe key={turn} ref={ref} className="try part" style={{ height: sticky ? 420 : h }} title={`${name} 견본`} src={src} /><button type="button" className="btn quiet gap" onClick={() => setTurn(turn + 1)}>처음부터 다시 해 보기</button></>;
}
