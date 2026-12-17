"use client";
import { useState, useTransition } from "react";
import { addItem } from "@/app/actions";
import { guard, Picks } from "@/components/forms";
import { FIELDS } from "@/lib/order";
import { itemNameError } from "@/lib/validate";

export function AddItem({ first, maker }: { first: boolean; maker: boolean }) {
  const [kind, setKind] = useState<"템플릿" | "플러그인">("템플릿"), word = maker ? "상품" : "템플릿";
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [field, setField] = useState("");
  const [paid, setPaid] = useState<"유료" | "무료">("유료");
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [busy, start] = useTransition();

  const submit = () => {
    const bad = itemNameError(name);
    if (bad) return setMsg({ err: bad });
    start(async () => {
      const r = await guard(() => addItem({ name, kind, paid: paid === "유료", field }));
      if (!r.ok) return setMsg({ err: r.message });
      setMsg({ ok: `'${name.trim()}'을 등록했어요. 아래에서 눌러 소개와 그림을 채우면 ${maker ? "심사를 요청할" : "상점에 보여 줄"} 수 있어요` }); setName(""); setField(""); setOpen(false);
    });
  };

  return (
    <>
      <p role="status" className={msg.ok ? "okmsg" : "sr"}>{msg.ok}</p>
      {!open && !first ? <button className="btn" onClick={() => { setOpen(true); setMsg({}); }}>{word} 새로 등록하기</button> : (
        <form noValidate className="card form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <h2>{first ? `첫 ${word}을 등록해 주세요` : `${word} 새로 등록하기`}</h2>
          {maker && <Picks legend="종류" name="kind" options={["템플릿", "플러그인"] as const} value={kind} onChange={setKind} />}
          <label htmlFor="name">{word} 이름</label>
          <input id="name" value={name} placeholder="예: 작은 가게 랜딩" onChange={(e) => { setName(e.target.value); if (msg.err) setMsg({}); }} aria-invalid={!!msg.err} aria-describedby="name-err" />
          <p id="name-err" className="err" role="alert">{msg.err}</p>
          <div className="field"><label htmlFor="new-field">업종</label><select id="new-field" value={field} onChange={(e) => setField(e.target.value)}><option value="">나중에 고르기</option>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select></div>
          <Picks legend="가격" name="paid" options={["유료", "무료"] as const} value={paid} onChange={setPaid} />
          <button className="btn" disabled={busy}>{busy ? "저장 중…" : "등록"}</button>
          {!first && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>닫기</button>}
        </form>
      )}
    </>
  );
}
