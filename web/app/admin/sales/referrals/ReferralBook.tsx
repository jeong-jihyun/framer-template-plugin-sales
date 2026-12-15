"use client";
import { useState, useTransition } from "react";
import { addReferral, deleteReferral, setDisclosed } from "@/app/actions";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmDelete, Field, guard } from "@/components/forms";
import { LightCell } from "@/components/ui";
import type { Referral } from "@/lib/data";
import { DISCLOSURE, PLACES, referralUrl } from "@/lib/referral";

export function ReferralBook({ list, origin, editable }: { list: Referral[]; origin: string; editable: boolean }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [place, setPlace] = useState<string>("");
  const [url, setUrl] = useState("");
  const [disclosed, setD] = useState(false);
  const [errs, setErrs] = useState<{ name?: string; place?: string; url?: string }>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, start] = useTransition();
  const submit = () => {
    const bad: typeof errs = {};
    if (!name.trim() || [...name.trim()].length > 40) bad.name = "링크 이름을 40자 안으로 적어 주세요";
    if (!place) bad.place = "걸어 둔 곳을 골라 주세요";
    if (!referralUrl(url)) bad.url = "Framer 추천 링크를 적어 주세요 (framer.com, framer.link 등)";
    setErrs(bad);
    if (Object.keys(bad).length) return;
    start(async () => { const r = await guard(() => addReferral({ name, place, url, disclosed })); if (r.ok) { setMsg({ ok: `'${name.trim()}'을 저장했어요. 아래 짧은 주소를 걸어 주세요` }); setName(""); setPlace(""); setUrl(""); setD(false); setOpen(false); } else setMsg({ err: r.message }); });
  };
  return (
    <>
      <p role="status" className={msg.ok ? "okmsg" : "sr"}>{msg.ok}</p>
      {editable && (!open && list.length > 0 ? <button className="btn" onClick={() => { setOpen(true); setMsg({}); }}>추천 링크 추가</button> : (
        <form noValidate className="card form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <h2>추천 링크 추가</h2>
          <p className="meta">클릭을 셀 수 있는 짧은 주소를 만들어 드려요. 횟수만 세고 누가 눌렀는지는 남기지 않아요.</p>
          <div className="two">
            <Field id="rname" label="링크 이름" err={errs.name}><input id="rname" placeholder="예: 템플릿 소개 글" value={name} onChange={(e) => { setName(e.target.value); setErrs({ ...errs, name: undefined }); }} aria-invalid={!!errs.name} aria-describedby="rname-err" /></Field>
            <Field id="place" label="걸어 둔 곳" err={errs.place}><select id="place" value={place} onChange={(e) => { setPlace(e.target.value); setErrs({ ...errs, place: undefined }); }} aria-invalid={!!errs.place} aria-describedby="place-err"><option value="">골라 주세요</option>{PLACES.map((p) => <option key={p}>{p}</option>)}</select></Field>
          </div>
          <Field id="rurl" label="Framer 추천 링크" err={errs.url}><input id="rurl" type="url" inputMode="url" autoCapitalize="none" placeholder="framer.link/…" value={url} onChange={(e) => { setUrl(e.target.value); setErrs({ ...errs, url: undefined }); }} aria-invalid={!!errs.url} aria-describedby="rurl-err" /></Field>
          <label className="tick"><input type="checkbox" checked={disclosed} onChange={(e) => setD(e.target.checked)} />글이나 영상에 광고 표시를 넣었어요</label>
          <p className="err" role="alert">{msg.err}</p>
          <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
          {list.length > 0 && <button type="button" className="btn quiet" onClick={() => setOpen(false)}>닫기</button>}
        </form>
      ))}
      <ul className="item-grid after">{list.map((r) => <Row key={r.id} r={r} link={r.code ? `${origin}/r/${r.code}` : ""} editable={editable} />)}</ul>
      <section className="card form after">
        <h2>광고 표시 문구</h2>
        <p className="quote">{DISCLOSURE}</p>
        <CopyButton text={DISCLOSURE} label="문구 복사" />
        <p className="meta">추천으로 받는 수수료율은 Framer 안내에서 확인해 주세요. 이 도구는 금액을 계산하지 않아요.</p>
      </section>
    </>
  );
}

function Row({ r, link, editable }: { r: Referral; link: string; editable: boolean }) {
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <li className="card form">
      <div className="asset-head"><LightCell v={r.disclosed ? "ok" : "bad"} /><h2>{r.name}</h2></div>
      <p className="meta">{r.place}</p>
      <p><span className="big">{r.total}번</span> <span className="meta">눌렀어요 · 이번 달 {r.month}번</span></p>
      {link && <><p className="code-link">{link}</p><CopyButton text={link} label="짧은 주소 복사" /></>}
      {!r.disclosed && <p className="left">추천 링크에 광고 표시를 넣어 주세요</p>}
      {editable && <>
        <label className="tick"><input type="checkbox" checked={r.disclosed} disabled={busy} onChange={(e) => { const on = e.target.checked; setErr(""); start(async () => { const x = await guard(() => setDisclosed(r.id, on)); if (!x.ok) setErr(x.message); }); }} />광고 표시를 넣었어요</label>
        <p className="err" role="alert">{err}</p>
        <ConfirmDelete what={r.name} warn="클릭 기록이 지워지고, 이미 걸어 둔 짧은 주소도 열리지 않아요." run={() => deleteReferral(r.id)} />
      </>}
    </li>
  );
}
