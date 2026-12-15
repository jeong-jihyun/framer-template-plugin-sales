"use client";
import { useState, useTransition } from "react";
import { addVersion, deleteVersion, setNoticed } from "@/app/actions";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmDelete, Field, guard } from "@/components/forms";
import type { Version } from "@/lib/core";
import { versionErrors, type VersionText } from "@/lib/validate";

const suggest = (v?: string) => { if (!v) return "1.0"; const p = v.split("."); p[p.length - 1] = String(Number(p.at(-1)) + 1); return p.join("."); };

export function VersionBook({ itemId, itemName, versions, today, editable }: { itemId: string; itemName: string; versions: Version[]; today: string; editable: boolean }) {
  const latest = versions[0]?.number ?? null;
  const fresh = (): VersionText => ({ number: suggest(versions[0]?.number), date: today, changes: "", notice: "" });
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<VersionText>(fresh);
  const [noticed, setN] = useState(false);
  const [errs, setErrs] = useState<ReturnType<typeof versionErrors>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, start] = useTransition();
  const bind = (k: keyof VersionText) => ({ id: k, value: t[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setT({ ...t, [k]: e.target.value }); setErrs({ ...errs, [k]: undefined }); setMsg({}); } });
  const show = open || !versions.length;
  return (
    <>
      <p role="status" className={msg.ok ? "okmsg" : "sr"}>{msg.ok}</p>
      {editable && (!show ? <button className="btn" onClick={() => { setT(fresh()); setN(false); setErrs({}); setMsg({}); setOpen(true); }}>새 버전 기록</button> : (
        <form noValidate className="card form" onSubmit={(e) => {
          e.preventDefault();
          const bad = versionErrors(t, latest);
          setErrs(bad);
          const first = Object.keys(bad)[0];
          if (first) return document.getElementById(first)?.focus();
          start(async () => { const r = await guard(() => addVersion(itemId, { ...t, noticed })); if (r.ok) { setMsg({ ok: `${t.number.trim()} 버전을 저장했어요` }); setOpen(false); } else setMsg({ err: r.message }); });
        }}>
          <h2>새 버전 기록</h2>
          <div className="two">
            <Field id="number" label="버전" err={errs.number}><input inputMode="decimal" {...bind("number")} /></Field>
            <Field id="date" label="올린 날짜" err={errs.date}><input type="date" {...bind("date")} /></Field>
          </div>
          <Field id="changes" label="바뀐 내용" err={errs.changes}><textarea rows={2} placeholder="예: 모바일 메뉴 고침" {...bind("changes")} /></Field>
          <Field id="notice" label="구매자 공지 문구" hint="Framer에 올릴 공지 글이에요. 비워 둬도 돼요." err={errs.notice}><textarea rows={3} {...bind("notice")} /></Field>
          <button type="button" className="btn quiet" disabled={!t.changes.trim()} onClick={() => setT({ ...t, notice: `'${itemName}' ${t.number.trim()} 버전을 올렸어요.\n바뀐 내용: ${t.changes.trim()}\n불편한 점은 문의로 알려 주세요.` })}>{t.changes.trim() ? "바뀐 내용으로 문구 만들기" : "바뀐 내용을 적으면 문구를 만들어 드려요"}</button>
          <label className="tick"><input type="checkbox" checked={noticed} onChange={(e) => setN(e.target.checked)} />이미 공지했어요</label>
          <p className="err" role="alert">{msg.err}</p>
          <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
          {versions.length > 0 && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>닫기</button>}
        </form>
      ))}
      <ul className="item-grid after">{versions.map((v) => <Row key={v.number} v={v} editable={editable} />)}</ul>
    </>
  );
}

function Row({ v, editable }: { v: Version; editable: boolean }) {
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <li className="card form">
      <div><h2>{v.number}</h2><p className="meta">{v.date}</p></div>
      <p>{v.changes}</p>
      {v.notice && <><p className="quote">{v.notice}</p><CopyButton text={v.notice} label="공지 문구 복사" /></>}
      {editable && v.id ? <>
        <label className="tick"><input type="checkbox" checked={v.noticed} disabled={busy} onChange={(e) => { const on = e.target.checked; setErr(""); start(async () => { const r = await guard(() => setNoticed(v.id!, on)); if (!r.ok) setErr(r.message); }); }} />구매자에게 공지했어요</label>
        <p className="err" role="alert">{err}</p>
        <ConfirmDelete what={`${v.number} 버전`} warn="이 버전 기록이 지워져요." run={() => deleteVersion(v.id!)} />
      </> : <p className="meta">{v.noticed ? "공지함" : "공지 전"}</p>}
    </li>
  );
}
