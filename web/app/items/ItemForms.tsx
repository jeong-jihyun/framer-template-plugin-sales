"use client";
import { useState, useTransition } from "react";
import { addItem } from "@/app/actions";
import { guard } from "@/components/forms";
import { itemNameError } from "@/lib/validate";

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
      {!open && !first ? <button className="btn" onClick={() => { setOpen(true); setMsg({}); }}>상품 등록</button> : (
        <form noValidate className="card form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <h2>{first ? "첫 템플릿을 등록해 주세요" : "상품 등록"}</h2>
          <label htmlFor="name">상품 이름</label>
          <input id="name" value={name} placeholder="예: 작은 가게 랜딩" onChange={(e) => { setName(e.target.value); if (msg.err) setMsg({}); }} aria-invalid={!!msg.err} aria-describedby="name-err" />
          <p id="name-err" className="err" role="alert">{msg.err}</p>
          <div className="two">
          <fieldset><legend>종류</legend>
            {["템플릿", "플러그인"].map((k) => <label key={k} className="pick"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{k}</label>)}
          </fieldset>
          <fieldset><legend>가격</legend>
            {[true, false].map((p) => <label key={String(p)} className="pick"><input type="radio" name="paid" checked={paid === p} onChange={() => setPaid(p)} />{p ? "유료" : "무료"}</label>)}
          </fieldset>
          </div>
          <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
          {!first && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>닫기</button>}
        </form>
      )}
    </>
  );
}
