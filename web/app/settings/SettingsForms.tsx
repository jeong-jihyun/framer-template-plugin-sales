"use client";
import { useState, useTransition } from "react";
import { saveGoal } from "@/app/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { goalError } from "@/lib/validate";

export function GoalForm({ goal }: { goal: number }) {
  const [v, setV] = useState(String(goal));
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  return (
    <form noValidate className="card form" onSubmit={(e) => {
      e.preventDefault();
      const bad = goalError(v);
      if (bad) return setMsg({ err: bad });
      start(async () => {
        try { const r = await saveGoal(v); setMsg(r.ok ? { ok: "저장했어요" } : { err: r.message }); }
        catch { setMsg({ err: "인터넷 연결이 끊겼어요. 연결되면 다시 눌러 주세요" }); }
      });
    }}>
      <h2>한 달 판매 목표</h2>
      <label htmlFor="goal">목표 건수</label>
      <input id="goal" inputMode="numeric" value={v} onChange={(e) => { setV(e.target.value); setMsg({}); }} aria-invalid={!!msg.err} aria-describedby="goal-err" />
      <p id="goal-err" className="err" role="alert">{msg.err}</p>
      <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
      <p role="status" className="meta">{msg.ok}</p>
    </form>
  );
}

export function Logout() {
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn quiet" disabled={busy} onClick={async () => {
      setBusy(true);
      // 이 기기에서만 나간다. 같은 계정을 쓰는 다른 앱과 기기는 그대로 둔다.
      await supabaseBrowser().auth.signOut({ scope: "local" }).catch(() => {});
      window.location.assign("/");
    }}>{busy ? "나가는 중…" : "로그아웃"}</button>
  );
}
