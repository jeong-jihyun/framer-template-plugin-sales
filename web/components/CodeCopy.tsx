"use client";
import { useEffect, useState } from "react";
/** 부품 코드를 통째로 복사한다. 폰에서도 바로 복사되도록 코드를 미리 받아 둔다. */
export function CodeCopy({ src, label = "코드 복사" }: { src: string; label?: string }) {
  const [code, setCode] = useState(""), [s, setS] = useState<"" | "ok" | "no">("");
  useEffect(() => { let on = true; fetch(src).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => on && setCode(t), () => on && setS("no")); return () => { on = false; }; }, [src]);
  return <><button type="button" className="btn quiet" disabled={!code} onClick={async () => { try { await navigator.clipboard.writeText(code); setS("ok"); } catch { setS("no"); } }}><span role="status">{s === "ok" ? "코드를 복사했어요" : label}</span></button>
    {s === "no" && <p className="meta">복사되지 않으면 <a className="text-link" href={src} target="_blank" rel="noopener">코드 화면</a>을 열어 모두 선택해 복사해 주세요.</p>}</>;
}
