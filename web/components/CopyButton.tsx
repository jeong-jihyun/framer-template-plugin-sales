"use client";
import { useState } from "react";
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [s, setS] = useState<"" | "ok" | "no">("");
  return (
    <button type="button" className="link" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setS("ok"); } catch { setS("no"); }
      setTimeout(() => setS(""), 2400);
    }}><span role="status">{s === "ok" ? "복사했어요" : s === "no" ? "길게 눌러 복사해 주세요" : label}</span></button>
  );
}
