"use client";
import { useState, useTransition } from "react";
import { blockMaker, reviewItem } from "@/app/market";
import { Field, guard } from "@/components/forms";
import { Icon } from "@/components/icons";
import { won } from "@/lib/order";
import type { ReviewItem, Reviews } from "@/lib/maker";

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="filelink" href={href} target="_blank" rel="noopener noreferrer">{children}<Icon name="out" size={18} /></a>;
export function ReviewCard({ i, cover, day }: { i: ReviewItem; cover: string | null; day: string }) {
  const [seen, setSeen] = useState(false), [back, setBack] = useState(false), [note, setNote] = useState(""), [err, setErr] = useState(""), [busy, start] = useTransition();
  const run = (ok: boolean) => { setErr(""); start(async () => { const r = await guard(() => reviewItem(i.id, ok, note, i.submitted_at)); if (!r.ok) setErr(r.message); }); };
  const ok = i.review === "승인", wait = i.review === "심사 중", id = `back-${i.id}`;
  return <section className="card form"><div className="pair"><h3>{i.name}</h3><em className={`chip ${ok ? (i.on ? "done" : "bad") : wait ? "info" : "bad"}`}>{ok ? (i.on ? "판매 중" : "내려가 있음") : i.review}</em></div>
    <p className="meta">{i.maker} · {i.email} · {i.kind}{i.field && ` · ${i.field}`}{wait && ` · ${day} 요청`}</p>
    {ok && !i.on && <p className="left">{i.blocked ? "제작자를 막아 두어 상점에서 내려가 있어요." : "권리 기한이 지났거나 데모에 개인정보가 있어 상점에서 내려가 있어요."}</p>}
    {cover && <img className="cover" src={cover} alt={`${i.name} 대표 그림`} />}
    <p><b>{i.summary}</b></p>{i.detail && <p className="pre">{i.detail}</p>}
    {i.review === "돌려보냄" ? <p className="hintbox pre">돌려보낸 까닭: {i.review_note}</p> : <>
      <dl><dt>파는 곳</dt><dd>{[i.sell_site && `내 사이트 ${i.paid ? won(i.price_won ?? 0) : "무료"}`, i.buy_url && `Framer ${i.paid ? i.price_text || "값 안 적음" : "무료"}`].filter(Boolean).join(", ")}</dd><dt>사용 조건</dt><dd>{i.license_text || "적지 않음"}</dd></dl>
      <div className="links-row">{i.demo_url && <Out href={i.demo_url}>데모 열기</Out>}{i.sell_site && <Out href={i.copy_url}>복사 링크 열기</Out>}{i.buy_url && <Out href={i.buy_url}>Framer 화면 열기</Out>}</div>
      <details className="trade"><summary>자산 권리 {i.assets.length}개 보기</summary><ul>{i.assets.map((a) => <li key={a.id}><b>{a.name}</b> ({a.kind}) {a.license}<br />상업용 {a.commercial ? "허용" : "확인 안 됨"}, 재배포 {a.redistribute ? "허용" : "확인 안 됨"}{a.expires_at && `, ${a.expires_at}까지`}{a.evidence && <><br />{a.evidence}</>}{a.file_name && <><br /><a className="text-link" href={`/evidence/${a.id}`} target="_blank" rel="noopener">사본 보기: {a.file_name}</a></>}</li>)}</ul></details>
      {wait && <label className="tick wide"><input type="checkbox" checked={seen} onChange={(e) => { setSeen(e.target.checked); setErr(""); }} />실제 사람 이름·얼굴, 남의 상표가 없는 것을 직접 봤어요</label>}
      {wait && !back && <button type="button" className="btn" disabled={busy} onClick={() => (seen ? run(true) : setErr("데모를 열어 보고 위 칸을 체크해 주세요"))}>{busy ? "데모를 다시 검사하는 중…" : "승인하고 상점에 내보내기"}</button>}
      {back && <Field id={id} label="제작자에게 보일 까닭"><textarea id={id} rows={3} autoFocus value={note} placeholder="예: 폰 화면에서 메뉴가 겹쳐 보여요. 고친 뒤 다시 요청해 주세요." onChange={(e) => { setNote(e.target.value); setErr(""); }} /></Field>}
      <p className="err" role="alert">{err}</p>
      {back ? <div className="card-actions"><button type="button" className="link danger" disabled={busy} onClick={() => run(false)}>{busy ? "보내는 중…" : ok ? "내리고 돌려보내기" : "돌려보내기"}</button><button type="button" className="link" onClick={() => { setBack(false); setErr(""); }}>그만두기</button></div>
        : <button type="button" className="btn quiet" onClick={() => { setBack(true); setErr(""); }}>{ok ? "상점에서 내리기" : "고칠 것을 적어 돌려보내기"}</button>}</>}
  </section>;
}
export function MakerRow({ m }: { m: Reviews["makers"][number] }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(""), [busy, start] = useTransition();
  const run = () => start(async () => { const r = await guard(() => blockMaker(m.id, !m.blocked)); if (r.ok) setAsk(false); else setErr(r.message); });
  return <li className="row wrap"><span className="row-body"><b>{m.name}{m.blocked && " (막아 둠)"}</b><span className="meta">{m.email} · 승인한 상품 {m.on}개</span>{m.intro && <span className="meta">{m.intro}</span>}</span>
    {!ask ? <button type="button" className="link" onClick={() => (m.blocked ? run() : setAsk(true))} disabled={busy}>{m.blocked ? "다시 열기" : "막기"}</button>
      : <div className="confirm" role="group" aria-label={`${m.name} 막기 확인`}><p>이 제작자의 상품이 모두 상점에서 내려가고 새로 심사를 요청할 수 없어요.</p><button type="button" className="link danger" disabled={busy} onClick={run}>막기</button><button type="button" className="link" autoFocus onClick={() => setAsk(false)}>그만두기</button></div>}<p className="err" role="alert">{err}</p></li>;
}
