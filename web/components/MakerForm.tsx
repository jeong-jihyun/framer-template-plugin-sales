"use client";
import { useState, useTransition } from "react";
import { saveMaker } from "@/app/market";
import { Field, guard } from "@/components/forms";
import type { Maker } from "@/lib/maker";
import { makerErrors } from "@/lib/validate";
/** 제작자 이름 정하기. 처음 등록할 때만 동의를 받는다. */
export function MakerForm({ maker }: { maker: Maker | null }) {
  const [v, setV] = useState({ name: maker?.name ?? "", intro: maker?.intro ?? "" }), [agree, setAgree] = useState(false), [errs, setErrs] = useState<{ name?: string; intro?: string; agree?: string }>({}), [msg, setMsg] = useState<{ ok?: string; err?: string }>({}), [busy, start] = useTransition();
  const bind = (k: "name" | "intro") => ({ id: `maker-${k}`, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `maker-${k}-err`, onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrs({}); setMsg({}); } });
  return <form className="card form" noValidate onSubmit={(e) => {
    e.preventDefault();
    const bad = { ...makerErrors(v), ...(!maker && !agree ? { agree: "안내를 읽고 동의해 주세요" } : {}) };
    setErrs(bad); setMsg({});
    if (Object.keys(bad).length) return document.getElementById(`maker-${Object.keys(bad)[0]}`)?.focus();
    start(async () => { const r = await guard(() => saveMaker({ ...v, agree })); if (!r.ok) return setMsg({ err: r.message }); if (!maker) return window.location.assign("/admin/items"); setMsg({ ok: "저장했어요" }); });
  }}><h2>{maker ? "제작자 정보" : "제작자로 등록하기"}</h2>
    <Field id="maker-name" label="제작자 이름" hint="상점에서 상품 옆에 보여요." err={errs.name}><input placeholder="예: 들판 스튜디오" {...bind("name")} /></Field>
    <Field id="maker-intro" label="무엇을 만드는지 (관리자만 봐요)" err={errs.intro}><textarea rows={3} placeholder="예: 작은 가게 홈페이지를 주로 만들어요" {...bind("intro")} /></Field>
    {!maker && <div className="field"><label className="tick"><input id="maker-agree" type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErrs({}); }} aria-describedby="maker-agree-err" />아래 내용에 동의해요</label><p className="meta">제작자 이름은 손님에게, 로그인한 이메일은 관리자에게 보여요. 심사와 연락에만 쓰고, 설정의 &lsquo;데이터 지우기&rsquo;를 누르면 지워져요. 내가 만들었거나 팔 권리가 있는 것만 올려요.</p><p id="maker-agree-err" className="err" role="alert">{errs.agree}</p></div>}
    <p className="err" role="alert">{msg.err}</p><button className="btn" disabled={busy}>{busy ? "저장 중…" : maker ? "저장" : "등록하고 시작하기"}</button>{msg.ok && <p role="status" className="okmsg">{msg.ok}</p>}</form>;
}
