"use client";
import { useState, useTransition } from "react";
import { guard } from "@/components/forms";
import type { Check } from "@/lib/order";
import { agreeQuote, sendTest } from "../actions";

export function Agree({ token, quoteNo }: { token: string; quoteNo: number }) {
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <label className="tick"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />금액, 날짜, 시험 항목을 확인했어요</label>
      {!on && <p className="meta">위 칸에 체크하면 동의할 수 있어요.</p>}
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={!on || busy} onClick={() => start(async () => { const r = await guard(() => agreeQuote(token, quoteNo)); if (!r.ok) setErr(r.message); })}>{busy ? "보내는 중…" : "이 견적에 동의하기"}</button>
    </>
  );
}

export function TestForm({ token, round, left, checks }: { token: string; round: number; left: number; checks: Check[] }) {
  const [m, setM] = useState<Check[]>(checks.map((c) => ({ ...c, state: c.state === "ok" ? "ok" : "", note: "" })));
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const set = (i: number, p: Partial<Check>) => { setM(m.map((c, k) => (k === i ? { ...c, ...p } : c))); setErr(""); };
  const todo = m.filter((c) => !c.state).length, fix = m.filter((c) => c.state === "fix").length;
  return (
    <form className="form" noValidate onSubmit={(e) => {
      e.preventDefault();
      if (todo) return setErr(`아직 고르지 않은 항목이 ${todo}개 있어요`);
      const i = m.findIndex((c) => c.state === "fix" && !c.note.trim());
      if (i >= 0) { setErr("고칠 것은 어떻게 고치면 되는지 적어 주세요"); return document.getElementById(`note${i}`)?.focus(); }
      start(async () => { const r = await guard(() => sendTest(token, round, m)); if (!r.ok) setErr(r.message); });
    }}>
      <ol className="tests">{m.map((c, i) => (
        <li key={c.text}>
          <p id={`c${i}`}>{c.text}</p>
          <div className="pairs" role="group" aria-labelledby={`c${i}`}>
            <button type="button" className={`btn quiet${c.state === "ok" ? " on" : ""}`} aria-pressed={c.state === "ok"} onClick={() => set(i, { state: "ok" })}>통과</button>
            <button type="button" className={`btn quiet${c.state === "fix" ? " on no" : ""}`} aria-pressed={c.state === "fix"} onClick={() => set(i, { state: "fix" })}>고쳐 주세요</button>
          </div>
          {c.state === "fix" && <textarea id={`note${i}`} rows={2} maxLength={300} aria-label={`${c.text}: 고칠 내용`} placeholder="무엇을 어떻게 고칠까요" value={c.note} onChange={(e) => set(i, { note: e.target.value })} />}
        </li>
      ))}</ol>
      {fix > 0 && <p className="hintbox">{left > 0 ? `무료 수정이 ${left}번 남았어요. 고칠 것을 한 번에 모두 적어 주시면 좋아요.` : "무료 수정을 모두 썼어요. 보내시면 추가 비용이 있는지 메일로 먼저 알려 드려요."}</p>}
      {!fix && !todo && <p className="hintbox">인수하면 제작이 끝나고 잔금을 보내는 순서로 넘어가요. 되돌릴 수 없어요.</p>}
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "보내는 중…" : fix ? `고칠 것 ${fix}개 보내기` : "모두 통과, 인수합니다"}</button>
    </form>
  );
}
