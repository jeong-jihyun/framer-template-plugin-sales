"use client";
import { useState, useTransition } from "react";
import { Field, guard } from "@/components/forms";
import { Icon } from "@/components/icons";
import { quoteErrors, won, type QuoteText } from "@/lib/order";
import { askAiAgain, cancelOrder, confirmDeposit, finish, saveBuilt, sendQuote, sendToTest } from "../actions";

const RUN = { deposit: confirmDeposit, again: askAiAgain, cancel: cancelOrder, test: sendToTest };
export function Act({ id, what, label, quiet, ask }: { id: string; what: keyof typeof RUN; label: string; quiet?: boolean; ask?: string }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const go = () => start(async () => { setErr(""); const r = await guard(() => RUN[what](id)); if (!r.ok) setErr(r.message); });
  return (
    <div>
      {ask && open ? <div className="confirm"><p>{ask}</p><button type="button" className="link danger" disabled={busy} onClick={go}>{label}</button><button type="button" className="link" autoFocus onClick={() => setOpen(false)}>그만두기</button></div>
        : <button type="button" className={`btn${quiet ? " quiet" : ""}`} disabled={busy} onClick={() => (ask ? setOpen(true) : go())}>{busy ? "저장 중…" : label}</button>}
      <p className="err" role="alert">{err}</p>
    </div>
  );
}

export function Quote({ id, first, sent }: { id: string; first: QuoteText; sent: boolean }) {
  const [q, setQ] = useState(first);
  const [errs, setErrs] = useState<Partial<Record<keyof QuoteText, string>>>({});
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const bind = (k: keyof QuoteText) => ({ id: k, value: q[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setQ({ ...q, [k]: e.target.value }); setErrs({}); setErr(""); } });
  return (
    <form className="card form" noValidate onSubmit={(e) => {
      e.preventDefault();
      const bad = quoteErrors(q, new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()));
      setErrs(bad);
      if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
      start(async () => { const r = await guard(() => sendQuote(id, q)); if (!r.ok) setErr(r.message); });
    }}>
      <h2>{sent ? "보낸 견적 고치기" : "견적 보내기"}</h2>
      <div className="two">
        <Field id="amount" label="전체 금액 (원)" err={errs.amount}><input inputMode="numeric" placeholder="예: 500000" {...bind("amount")} onBlur={() => { const n = Number(q.amount.replace(/,/g, "")); if (n && !q.deposit) setQ({ ...q, deposit: String(Math.round(n / 2)) }); }} /></Field>
        <Field id="deposit" label="착수금 (비우면 절반)" err={errs.deposit}><input inputMode="numeric" {...bind("deposit")} /></Field>
        <Field id="due" label="완성 날짜" err={errs.due}><input type="date" {...bind("due")} /></Field>
        <Field id="revisions" label="무료 수정 횟수" err={errs.revisions}><input inputMode="numeric" {...bind("revisions")} /></Field>
      </div>
      <Field id="payNote" label="돈 보낼 곳" hint="계좌나 결제 링크를 적어요. 입금할 차례인 손님에게만 보여요." err={errs.payNote}><textarea rows={2} {...bind("payNote")} /></Field>
      <Field id="checks" label="시험 항목 (한 줄에 하나씩)" hint="손님 요구사항으로 미리 채웠어요. 눌러 보고 통과인지 알 수 있게 다듬어 주세요. 동의한 뒤에는 바꿀 수 없어요." err={errs.checks}><textarea rows={8} {...bind("checks")} /></Field>
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "저장 중…" : sent ? "고친 견적 보내기" : "견적 보내기"}</button>
    </form>
  );
}

export function Build({ id, url, ready, checks }: { id: string; url: string; ready: boolean; checks: string[] }) {
  const [v, setV] = useState(url);
  const [err, setErr] = useState("");
  const [on, setOn] = useState<string[]>([]);
  const [busy, start] = useTransition();
  const left = checks.length - on.length;
  return (
    <section className="card form">
      <form noValidate onSubmit={(e) => { e.preventDefault(); setErr(""); start(async () => { const r = await guard(() => saveBuilt(id, v)); if (!r.ok) setErr(r.message); }); }}>
        <h2>만든 결과 점검</h2>
        <Field id="built" label="시험 주소" hint="AI가 게시한 주소예요. Claude가 만들면 자동으로 들어와요." err={err}><input id="built" inputMode="url" autoCapitalize="none" placeholder="my-shop.framer.website" value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} /></Field>
        <button className={`btn${ready ? " quiet" : ""}`} disabled={busy}>{busy ? "저장 중…" : "시험 주소 저장"}</button>
      </form>
      {ready && <>
        <a className="btn quiet" href={url} target="_blank" rel="noopener noreferrer">열어 보기<Icon name="out" size={18} /></a>
        <fieldset><legend>손님에게 보내기 전에 먼저 확인하세요</legend>{checks.map((c) => <label key={c} className="tick wide"><input type="checkbox" checked={on.includes(c)} onChange={(e) => setOn(e.target.checked ? [...on, c] : on.filter((x) => x !== c))} />{c}</label>)}</fieldset>
        {left > 0 ? <p className="meta">{left}개를 더 확인하면 손님에게 보낼 수 있어요. 잘못된 것이 있으면 위에서 AI에게 다시 요청하세요.</p> : <Act id={id} what="test" label="손님에게 시험 맡기기" />}
      </>}
    </section>
  );
}

export function Finish({ id, rest }: { id: string; rest: number }) {
  const [v, setV] = useState("");
  const [paid, setPaid] = useState(rest === 0);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <form className="card form" noValidate onSubmit={(e) => { e.preventDefault(); setErr(""); start(async () => { const r = await guard(() => finish(id, v)); if (!r.ok) setErr(r.message); }); }}>
      <h2>잔금 {won(rest)}과 전달</h2>
      {rest > 0 && <label className="tick"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />잔금이 들어온 것을 확인했어요</label>}
      <Field id="deliver" label="원본 링크" hint="Framer에서 File → Copy Remix Link로 복사해요. 전달하기를 눌러야 손님에게 보여요." err={err}><input id="deliver" inputMode="url" autoCapitalize="none" placeholder="https://framer.com/projects/new?duplicate=…" value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} /></Field>
      {!paid && <p className="meta">잔금을 확인하고 체크하면 전달할 수 있어요.</p>}
      <button className="btn" disabled={!paid || busy}>{busy ? "저장 중…" : "원본 전달하기"}</button>
    </form>
  );
}
