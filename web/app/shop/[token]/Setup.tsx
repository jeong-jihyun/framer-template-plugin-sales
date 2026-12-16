"use client";
import { useState, useTransition } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Field, Picks } from "@/components/forms";
import { Icon } from "@/components/icons";
import { BASIC, inputErrors, moduleOf, TEMPLATES, type Input, type Settings } from "@/lib/shop";
import { saveBasic, turnOff, turnOn, type Said } from "./actions";

const LOST: Said = { ok: false, message: "인터넷 연결이 끊겼어요. 적은 내용은 그대로 있으니 다시 눌러 주세요" };
function useForm(inputs: Input[], first: Settings, at: string, kept: string[] = []) {
  const [v, setV] = useState<Settings>(Object.fromEntries(inputs.map((i) => [i.k, first[i.k] ?? ""])));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [say, setSay] = useState<Said | null>(null);
  const [busy, start] = useTransition();
  const run = (f: () => Promise<Said>, check = true) => {
    const bad = check ? inputErrors(inputs, v, kept) : {};
    setErrs(bad); setSay(null);
    const go = (e: Record<string, string>) => document.getElementById(`${at}-${Object.keys(e)[0]}`)?.focus();
    if (Object.keys(bad).length) return go(bad);
    start(async () => { const r = await f().catch(() => LOST); setSay(r); if (r.errors) { setErrs(r.errors); go(r.errors); } if (r.ok) setV((x) => ({ ...x, ...Object.fromEntries(inputs.filter((i) => i.secret).map((i) => [i.k, ""])) })); });
  };
  const put = (k: string, s: string) => { setV({ ...v, [k]: s }); setErrs({ ...errs, [k]: "" }); setSay(null); };
  const fields = inputs.map((i) => {
    const id = `${at}-${i.k}`, p = { id, value: v[i.k], placeholder: i.secret && kept.includes(i.k) ? "저장돼 있어요. 바꿀 때만 적어요" : i.ph, "aria-invalid": !!errs[i.k], "aria-describedby": `${id}-err`, onChange: (e: { target: { value: string } }) => put(i.k, e.target.value) };
    if (i.pick) return <div key={i.k} className="field"><Picks legend={i.label} name={id} options={i.pick} value={v[i.k]} onChange={(x) => put(i.k, x)} /><p className="err" role="alert">{errs[i.k]}</p></div>;
    return <Field key={i.k} id={id} label={i.label} hint={i.hint} err={errs[i.k]}>{i.long ? <textarea rows={i.k === "products" ? 5 : 2} {...p} /> : <input {...p} type={i.secret ? "password" : "text"} autoComplete="off" autoCapitalize="none" spellCheck={false} />}</Field>;
  });
  return { v, busy, run, fields, note: say && <p role="status" className={say.ok ? "okmsg" : "err"}>{say.message}</p> };
}
export function Basic({ token, first, done, page }: { token: string; first: Settings; done: boolean; page: string }) {
  const f = useForm(BASIC, first, "basic");
  return <form className="card form" noValidate onSubmit={(e) => { e.preventDefault(); f.run(() => saveBasic(token, f.v)); }}><div className="pair"><h2>가게와 상품</h2><em className={`chip ${done ? "done" : "bad"}`}>{done ? "채웠어요" : "먼저 채워 주세요"}</em></div>{f.fields}{f.note}<button className="btn" disabled={f.busy}>{f.busy ? "저장 중…" : "저장"}</button>{done && <a className="filelink" href={page} target="_blank" rel="noopener">손님 주문서 보기<Icon name="out" size={18} /></a>}</form>;
}
export function ModuleCard({ token, pub, site, slug, first, kept, on }: { token: string; pub: string; site: string; slug: string; first: Settings; kept: string[]; on: boolean }) {
  const [open, setOpen] = useState(!on), m = moduleOf(slug)!, f = useForm(m.inputs, first, slug, kept), src = `${site}/w/${pub}/${slug}`;
  return <form className="card form" noValidate onSubmit={(e) => { e.preventDefault(); f.run(() => turnOn(token, slug, f.v)); }}>
    <details className="fold" open={open} onToggle={(e) => e.target === e.currentTarget && setOpen(e.currentTarget.open)}><summary><h2>{m.name}</h2><em className={`chip ${on ? "done" : ""}`}>{on ? "켜짐" : "꺼짐"}</em></summary><div>
    {m.link && <a className="filelink" href={m.link.url} target="_blank" rel="noopener noreferrer">{m.link.name} 열기<Icon name="out" size={18} /></a>}
    {m.inputs.some((i) => i.k === "solapiKey") && <p className="hintbox">알림톡과 팩스는 솔라피 열쇠를 함께 써요. 한쪽에서 바꾸면 다른 쪽도 바뀌어요.</p>}
    {f.fields}
    {slug === "alimtalk" && <details className="trade"><summary>심사에 낼 문구 세 가지</summary>{(["new", "ready", "done"] as const).map((k, i) => <div key={k} className="gap"><b>{["주문 접수", "준비·발송", "완료"][i]}</b><p className="quote gap">{TEMPLATES[k]}</p><CopyButton text={TEMPLATES[k]} label="문구 복사" /></div>)}</details>}
    {f.note}
    <button className="btn" disabled={f.busy}>{f.busy ? "업체에 확인하는 중…" : on ? "바꾼 것 저장" : "저장하고 켜기"}</button>
    {on && <button type="button" className="btn quiet" disabled={f.busy} onClick={() => f.run(() => turnOff(token, slug), false)}>끄기</button>}
    {on && (m.embed ? <details className="trade"><summary>홈페이지에 놓는 법</summary><p>Framer에서는 &lsquo;판짜기공방 플러그인&rsquo; 부품을 놓고 가게 번호 <b>{pub}</b>, 종류 <b>{m.name}</b>을 골라요.</p><p className="gap">다른 홈페이지에는 이 코드를 붙여 넣어요.</p><p className="quote gap">{`<iframe src="${src}" title="${m.name}" style="width:100%;height:${slug === "map" ? 420 : slug === "intro-video" ? 360 : 64}px;border:0" allow="autoplay; fullscreen"></iframe>`}</p><CopyButton text={`<iframe src="${src}" title="${m.name}" style="width:100%;height:${slug === "map" ? 420 : slug === "intro-video" ? 360 : 64}px;border:0" allow="autoplay; fullscreen"></iframe>`} label="코드 복사" /></details> : <p className="meta">홈페이지에 놓을 것은 없어요. 주문이 들어오면 저절로 움직여요.</p>)}
    </div></details></form>;
}
