"use client";
import { useState, useTransition } from "react";
import { addItem, deleteItem, type Result } from "@/app/actions";
import { itemNameError } from "@/lib/validate";

const OFFLINE = "인터넷 연결이 끊겼어요. 적은 내용은 그대로 있으니 연결되면 다시 눌러 주세요";
async function guard(run: () => Promise<Result>): Promise<Result> {
  try { return await run(); } catch { return { ok: false, message: OFFLINE }; }
}

export function AddItem({ first }: { first: boolean }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("템플릿");
  const [paid, setPaid] = useState(true);
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [busy, start] = useTransition();

  const submit = () => {
    const bad = itemNameError(name);
    if (bad) return setMsg({ err: bad });
    start(async () => {
      const r = await guard(() => addItem({ name, kind, paid }));
      if (!r.ok) return setMsg({ err: r.message });
      setMsg({ ok: `'${name.trim()}'을 저장했어요` }); setName(""); setOpen(false);
    });
  };

  return (
    <>
      <p role="status" className={msg.ok ? "okmsg" : "sr"}>{msg.ok}</p>
      {!open && !first ? <button className="btn narrow" onClick={() => { setOpen(true); setMsg({}); }}>상품 등록</button> : (
        <form noValidate className="card form narrow" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <h2>{first ? "첫 템플릿을 등록해 주세요" : "상품 등록"}</h2>
          <label htmlFor="name">상품 이름</label>
          <input id="name" value={name} placeholder="예: 작은 가게 랜딩" onChange={(e) => { setName(e.target.value); if (msg.err) setMsg({}); }} aria-invalid={!!msg.err} aria-describedby="name-err" />
          <p id="name-err" className="err" role="alert">{msg.err}</p>
          <fieldset><legend>종류</legend>
            {["템플릿", "플러그인"].map((k) => <label key={k} className="pick"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{k}</label>)}
          </fieldset>
          <fieldset><legend>가격</legend>
            {[true, false].map((p) => <label key={String(p)} className="pick"><input type="radio" name="paid" checked={paid === p} onChange={() => setPaid(p)} />{p ? "유료" : "무료"}</label>)}
          </fieldset>
          <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
          {!first && <button type="button" className="link" onClick={() => setOpen(false)}>닫기</button>}
        </form>
      )}
    </>
  );
}

export function DeleteItem({ id, name }: { id: string; name: string }) {
  const [ask, setAsk] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  if (!ask) return <button className="link" aria-label={`${name} 지우기`} onClick={() => setAsk(true)}>지우기</button>;
  return (
    <div className="confirm" role="group" aria-label={`${name} 지우기 확인`}>
      <p>자산·버전·판매 기록까지 함께 지워지고 되돌릴 수 없어요.</p>
      <p className="err" role="alert">{err}</p>
      <button className="link danger" disabled={busy} onClick={() => start(async () => { const r = await guard(() => deleteItem(id)); if (!r.ok) setErr(r.message); })}>{busy ? "지우는 중…" : "완전히 지우기"}</button>
      <button className="link" autoFocus onClick={() => setAsk(false)}>그만두기</button>
    </div>
  );
}
