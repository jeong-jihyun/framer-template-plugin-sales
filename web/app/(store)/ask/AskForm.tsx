"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Field, guard } from "@/components/forms";
import { TOPICS, type Topic } from "@/lib/showcase";
import { askErrors, type AskText } from "@/lib/validate";
import { sendAsk } from "./actions";

export function AskForm({ list, first, days }: { list: { id: string; name: string }[]; first: { t: string; topic: Topic }; days: number }) {
  const [t, setT] = useState(first.t);
  const [topic, setTopic] = useState<Topic>(first.topic);
  const [v, setV] = useState<AskText>({ email: "", body: "", agree: false });
  const [web, setWeb] = useState("");
  const [errs, setErrs] = useState<Partial<Record<keyof AskText, string>>>({});
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, start] = useTransition();
  if (done) return <section className="card form" role="status"><h2>문의를 보냈어요</h2><p>{v.email.trim()}으로 답해 드려요. 답이 안 보이면 스팸함도 확인해 주세요.</p><Link className="btn" href="/">상품 더 보기</Link></section>;
  const set = (p: Partial<AskText>) => { setV({ ...v, ...p }); setErrs({}); setErr(""); };
  return (
    <form noValidate className="card form" onSubmit={(e) => {
      e.preventDefault();
      const bad = askErrors(v);
      setErrs(bad);
      if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
      start(async () => { const r = await guard(() => sendAsk({ t, topic, ...v, website: web })); if (r.ok) setDone(true); else setErr(r.message); });
    }}>
      <div className="two">
        <Field id="t" label="상품"><select id="t" value={t} onChange={(e) => setT(e.target.value)}><option value="">고르지 않음</option>{list.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
        <Field id="topic" label="문의 종류"><select id="topic" value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>{TOPICS.map((x) => <option key={x}>{x}</option>)}</select></Field>
      </div>
      {topic === "환불" && <p className="hintbox">환불은 결제한 곳(Framer 마켓플레이스나 결제 서비스)의 주문 내역에서 신청해 주세요. 저희가 카드 결제를 직접 취소할 수는 없어요. 신청이 안 되면 여기에 적어 주세요.</p>}
      <Field id="email" label="답을 받을 이메일" err={errs.email}><input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={v.email} onChange={(e) => set({ email: e.target.value })} aria-invalid={!!errs.email} aria-describedby="email-err" /></Field>
      <Field id="body" label="내용" hint="카드 번호나 비밀번호는 적지 마세요." err={errs.body}><textarea id="body" rows={5} maxLength={600} placeholder={topic === "제작 요청" ? "어떤 업종인지, 꼭 있어야 하는 것이 무엇인지 적어 주세요" : undefined} value={v.body} onChange={(e) => set({ body: e.target.value })} aria-invalid={!!errs.body} aria-describedby="body-err" /></Field>
      <p className="trap" aria-hidden="true"><label>비워 두세요<input tabIndex={-1} autoComplete="off" name="website" value={web} onChange={(e) => setWeb(e.target.value)} /></label></p>
      <div className="field">
        <label className="tick"><input id="agree" type="checkbox" checked={v.agree} onChange={(e) => set({ agree: e.target.checked })} aria-describedby="agree-err" />개인정보 수집·이용에 동의해요</label>
        <p className="meta">모으는 것: 이메일, 문의 내용. 쓰는 곳: 문의 답변. 보관: {days}일 뒤 자동으로 지워요. 동의하지 않을 수 있지만, 그러면 답을 드릴 수 없어요.</p>
        <p id="agree-err" className="err" role="alert">{errs.agree}</p>
      </div>
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "보내는 중…" : "문의 보내기"}</button>
    </form>
  );
}
