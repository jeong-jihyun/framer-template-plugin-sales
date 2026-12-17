"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, Picks } from "@/components/forms";
import { FIELDS, KINDS, MOODS, needsErrors, PAGES, won, type Needs, type NeedsText } from "@/lib/order";
import Link from "next/link";
import { billOf, openPack, type Catalog, type Plugin } from "@/lib/plugins";
import { playOf } from "@/lib/playbook";
import { sendOrder } from "./actions";

export function OrderForm({ catalog, picked, likes, days, first }: { catalog: Catalog; picked: string[]; likes: string[]; days: number; first: { like: string; kind: Needs["kind"]; field: string } }) {
  const router = useRouter();
  const [kind, setKind] = useState<Needs["kind"]>(first.kind);
  const [field, setField] = useState(first.field || FIELDS[0]);
  const [like, setLike] = useState(first.like);
  const [pages, setPages] = useState<string[]>(playOf(first.field || FIELDS[0]).pages);
  const [mood, setMood] = useState<(typeof MOODS)[number]>(MOODS[0]);
  const [due, setDue] = useState("");
  const [web, setWeb] = useState("");
  const [v, setV] = useState<NeedsText>({ title: "", goal: "", must: "", email: "", agree: false });
  const [errs, setErrs] = useState<Partial<Record<keyof NeedsText, string>>>({});
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const [plug, setPlug] = useState(picked);
  const bill = billOf(plug, catalog), pack = catalog.packages.find((k) => k.field === field && openPack(k, catalog.plugins)), packOn = !!pack && pack.plugins.every((x) => plug.includes(x));
  // 많으면 고르기 힘드니 추천 묶음, 유료, 이미 고른 것을 먼저 보이고 나머지는 접어 둔다.
  const isNear = (p: Plugin) => picked.includes(p.slug) || p.price > 0 || p.state === "바로 개통" || !!pack?.plugins.includes(p.slug), [near, far] = [catalog.plugins.filter(isNear), catalog.plugins.filter((p) => !isNear(p))].map((l) => l.sort((a, b) => Number(b.fields.includes(field)) - Number(a.fields.includes(field))));
  const tick = (p: Plugin) => <label key={p.slug} className="tick"><input type="checkbox" checked={plug.includes(p.slug)} onChange={() => setPlug(plug.includes(p.slug) ? plug.filter((x) => x !== p.slug) : [...plug, p.slug])} /><span>{p.name}<br /><span className="meta">{p.price ? won(p.price) : "무료"}</span></span></label>;
  const play = playOf(field);
  const set = (p: Partial<NeedsText>) => { setV({ ...v, ...p }); setErrs({}); setErr(""); };
  const bind = (k: "title" | "goal" | "must" | "email") => ({ id: k, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => set({ [k]: e.target.value }) });
  return (
    <form noValidate className="card form after" onSubmit={(e) => {
      e.preventDefault();
      const bad = needsErrors(v);
      setErrs(bad);
      if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
      start(async () => {
        try { const r = await sendOrder({ ...v, plugins: plug, kind, field, like, pages: kind === "홈페이지" ? pages : [], mood, due, website: web }); if (r.ok) router.push(`/order/${r.token}?new=1`); else setErr(r.message); }
        catch { setErr("인터넷 연결이 끊겼어요. 적은 내용은 그대로 있으니 연결되면 다시 눌러 주세요"); }
      });
    }}>
      <Picks legend="무엇이 필요한가요" name="kind" options={KINDS} value={kind} onChange={setKind} />
      <div className="two">
        <Field id="title" label="가게나 서비스 이름" err={errs.title}><input placeholder="예: 모퉁이 커피" {...bind("title")} /></Field>
        <Field id="field" label="업종"><select id="field" value={field} onChange={(e) => { setField(e.target.value); setPages(playOf(e.target.value).pages); }}>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select></Field>
      </div>
      <Field id="goal" label="무엇을 하고 싶은가요" err={errs.goal}><textarea rows={3} placeholder={play.placeholder} {...bind("goal")} /></Field>
      {kind === "홈페이지" && <fieldset><legend>필요한 화면</legend>{PAGES.map((p) => <label key={p} className="tick"><input type="checkbox" checked={pages.includes(p)} onChange={(e) => setPages(e.target.checked ? PAGES.filter((x) => x === p || pages.includes(x)) : pages.filter((x) => x !== p))} />{p}</label>)}</fieldset>}
      {kind === "홈페이지" && <details className="trade"><summary>{field}에 기본으로 넣어 드리는 것 {play.must.length}가지</summary><ul>{play.must.map((m) => <li key={m}>{m}</li>)}</ul></details>}
      {catalog.plugins.length > 0 && <div className="field"><fieldset><legend>달고 싶은 플러그인 (없으면 넘어가기)</legend>{near.map(tick)}</fieldset>
        {far.length > 0 && <details className="trade"><summary>다른 플러그인 {far.length}개 더 보기</summary><fieldset><legend className="sr">다른 플러그인</legend>{far.map(tick)}</fieldset></details>}
        {pack && !packOn && <button type="button" className="btn quiet" onClick={() => setPlug([...new Set([...plug, ...pack.plugins])])}>{field} 추천 묶음 {pack.plugins.length}개 모두 고르기</button>}
        {plug.length > 0 && <div className="hintbox" aria-live="polite"><p className="pair"><b>플러그인 {bill.picked.length}개</b><b>{won(bill.total)}</b></p>{bill.total < bill.sum && <p>{bill.pack} 묶음으로 {won(bill.sum - bill.total)} 덜 내요.</p>}{bill.monthly > 0 && <p>서버 관리비는 달마다 {won(bill.monthly)}이에요.</p>}<p className="meta">예정가예요. 홈페이지 값과 함께 견적으로 확정해요.</p></div>}
        <Link className="text-link" href="/plugins" target="_blank">플러그인 설명 보기</Link></div>}
      <Field id="must" label="꼭 있어야 하는 것 (한 줄에 하나씩)" hint="여기 적은 것은 다 만든 뒤 직접 눌러 보고 통과시키는 시험 항목이 돼요." err={errs.must}><textarea rows={4} placeholder={"메뉴 사진을 크게 보여 주기\n여는 시간을 첫 화면에 넣기"} {...bind("must")} /></Field>
      <Picks legend="분위기" name="mood" options={MOODS} value={mood} onChange={setMood} />
      <div className="two">
        <Field id="like" label="마음에 든 견본"><select id="like" value={like} onChange={(e) => setLike(e.target.value)}><option value="">없음</option>{likes.map((l) => <option key={l}>{l}</option>)}</select></Field>
        <Field id="due" label="필요한 날짜 (없으면 비워 두기)"><input id="due" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      </div>
      <Field id="email" label="견적을 받을 이메일" err={errs.email}><input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" {...bind("email")} /></Field>
      <p className="trap" aria-hidden="true"><label>비워 두세요<input tabIndex={-1} autoComplete="off" name="website" value={web} onChange={(e) => setWeb(e.target.value)} /></label></p>
      <div className="field">
        <label className="tick"><input id="agree" type="checkbox" checked={v.agree} onChange={(e) => set({ agree: e.target.checked })} aria-describedby="agree-err" />개인정보 수집·이용에 동의해요</label>
        <p className="meta">모으는 것: 이메일, 의뢰 내용. 쓰는 곳: 견적과 제작. 의뢰 내용은 AI로 제작할 때 AI 서비스에 전달되고, 이메일은 전달하지 않아요. 보관: {days}일, 견적에 동의하시면 거래 기록으로 5년. 동의하지 않으면 의뢰를 받을 수 없어요.</p>
        <p id="agree-err" className="err" role="alert">{errs.agree}</p>
      </div>
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "보내는 중…" : "견적 요청하기"}</button>
    </form>
  );
}
