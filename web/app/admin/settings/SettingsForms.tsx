"use client";
import { useState, useTransition } from "react";
import { saveGoal, saveRetention, wipeMine } from "@/app/actions";
import { Field, guard } from "@/components/forms";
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

export function RetentionForm({ days }: { days: number }) {
  const [v, setV] = useState(String(days));
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await guard(() => saveRetention(Number(v))); setMsg(r.ok ? { ok: "저장했어요" } : { err: r.message }); }); }}>
      <h2>손님 정보 보관 기간</h2>
      <Field id="keep" label="문의를 지우는 때" hint="새로 들어오는 문의부터 적용돼요. 이미 받은 문의는 손님이 동의한 날짜에 지워요." err={msg.err}>
        <select id="keep" value={v} onChange={(e) => { setV(e.target.value); setMsg({}); }}>{[30, 90, 180, 365].map((d) => <option key={d} value={d}>받은 지 {d}일 뒤</option>)}</select>
      </Field>
      <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
      <p role="status" className="meta">{msg.ok}</p>
    </form>
  );
}

export function Wipe() {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <section className="card form">
      <h2>내 데이터 모두 지우기</h2>
      <p>상품, 권리 기록과 사본 파일, 판매 내역, 추천 링크, 문의와 제작 의뢰를 모두 지워요. 상점에 건 상품도 내려가요. 거래 기록은 법에 따라 보관해야 할 수 있으니 진행했던 의뢰가 있으면 먼저 따로 저장해 주세요. 로그인 계정은 노쇼제로 같은 다른 앱과 함께 쓰기 때문에 남겨 둬요.</p>
      {!open ? <button className="btn quiet" onClick={() => setOpen(true)}>지우기</button> : <>
        <label className="tick"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />되돌릴 수 없다는 것을 알고 있어요</label>
        <p className="err" role="alert">{err}</p>
        {!sure && <p className="meta">위 칸에 체크하면 지울 수 있어요.</p>}
        <button className="link danger" disabled={!sure || busy} onClick={() => start(async () => {
          const r = await guard(wipeMine);
          if (!r.ok) return setErr(r.message);
          await supabaseBrowser().auth.signOut({ scope: "local" }).catch(() => {});
          window.location.assign("/");
        })}>{busy ? "지우는 중…" : "모두 지우기"}</button>
        <button className="link" onClick={() => { setOpen(false); setSure(false); setErr(""); }}>그만두기</button>
      </>}
    </section>
  );
}
