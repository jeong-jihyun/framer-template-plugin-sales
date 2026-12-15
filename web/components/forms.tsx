"use client";
import { useState, useTransition } from "react";
import type { Result } from "@/app/actions";

const OFFLINE = "인터넷 연결이 끊겼어요. 적은 내용은 그대로 있으니 연결되면 다시 눌러 주세요";
export async function guard(run: () => Promise<Result>): Promise<Result> {
  try { return await run(); } catch { return { ok: false, message: OFFLINE }; }
}

export function Field({ id, label, err, hint, children }: { id: string; label: string; err?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="meta">{hint}</p>}
      {children}
      <p id={`${id}-err`} className="err" role="alert">{err}</p>
    </div>
  );
}

export function Picks<T extends string>({ legend, name, options, value, onChange }: { legend: string; name: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset><legend>{legend}</legend>
      {options.map((o) => <label key={o} className="pick"><input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} />{o}</label>)}
    </fieldset>
  );
}

/** 두 번 눌러야 지워지는 버튼 */
export function ConfirmDelete({ what, warn, run, done }: { what: string; warn: string; run: () => Promise<Result>; done?: () => void }) {
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  if (!ask) return <button type="button" className="link" aria-label={`${what} 지우기`} onClick={() => setAsk(true)}>지우기</button>;
  return (
    <div className="confirm" role="group" aria-label={`${what} 지우기 확인`}>
      <p>{warn}</p>
      <p className="err" role="alert">{err}</p>
      <button type="button" className="link danger" disabled={busy} onClick={() => start(async () => { const r = await guard(run); if (r.ok) done?.(); else setErr(r.message); })}>{busy ? "지우는 중…" : "완전히 지우기"}</button>
      <button type="button" className="link" autoFocus onClick={() => setAsk(false)}>그만두기</button>
    </div>
  );
}
