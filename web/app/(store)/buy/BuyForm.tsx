"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Field } from "@/components/forms";
import { PluginIcon } from "@/components/PluginIcon";
import { won } from "@/lib/order";
import { billOf, type Catalog } from "@/lib/plugins";
import { openToss } from "@/lib/toss";
import { pretendPay, startBuy } from "./actions";

type Item = { id: string; name: string; price: number; maker: string };
export function BuyForm({ item, shelf, catalog, first, modules, test, start: note }: { item: Item | null; shelf: string[]; catalog: Catalog; first: string[]; modules: string[]; test: boolean; start: string }) {
  const [on, setOn] = useState(first), [more, setMore] = useState(!item && !first.length), [v, setV] = useState({ email: "", shop: "", agree: false, website: "" }), [errs, setErrs] = useState<Record<string, string>>({}), [err, setErr] = useState(note), [trial, setTrial] = useState(""), [busy, start] = useTransition();
  const bill = billOf(on, catalog), total = (item?.price ?? 0) + bill.total, saved = bill.sum - bill.total, needShop = on.some((s) => modules.includes(s)), list = catalog.plugins.filter((p) => shelf.includes(p.slug)), rest = list.filter((p) => !on.includes(p.slug));
  const set = (x: Partial<typeof v>) => { setV({ ...v, ...x }); setErrs({}); setErr(""); };
  const flip = (s: string) => { setOn(on.includes(s) ? on.filter((x) => x !== s) : [...on, s]); setErr(""); setTrial(""); };
  const lost = "연결이 끊겼어요. 적은 내용은 그대로 있으니 다시 눌러 주세요";
  const row = (slug: string, act: string) => { const p = list.find((x) => x.slug === slug)!; return <li key={slug}><PluginIcon slug={slug} size={44} /><span className="buy-text"><b>{p.name}</b><span className="meta">{p.summary}</span><span>{p.price ? won(p.price) : "무료"}</span></span><button type="button" className="link" aria-label={`${p.name} ${act}`} onClick={() => flip(slug)}>{act}</button></li>; };
  return <form className="product even" noValidate onSubmit={(e) => {
    e.preventDefault(); setErr(""); setErrs({});
    start(async () => {
      try {
        const r = await startBuy({ t: item?.id ?? "", plugins: on, ...v, total });
        if (!r.ok) { setErrs(r.errors ?? {}); setErr(r.message); const at = r.errors && Object.keys(r.errors)[0]; if (at) document.getElementById(at)?.focus(); return; }
        if (r.pay === "free") return window.location.assign(`/bought/${r.code}`);
        if (r.pay === "pretend") return setTrial(r.code);
        await openToss(r.pay, r.code, v.email.trim());
      } catch (x) { setErr((x as { code?: string } | undefined)?.code === "USER_CANCEL" ? "결제를 그만뒀어요. 적은 내용은 그대로 있어요" : lost); }
    });
  }}>
    <div className="stack">
      <section className="card form"><h2>살 것</h2>
        {item && <div className="pair"><span><b>{item.name}</b><br /><span className="meta">만든 이: {item.maker || "판짜기공방"}</span></span><b>{item.price ? won(item.price) : "무료"}</b></div>}
        {on.length > 0 && <ul className="buy-list">{on.map((s) => row(s, "빼기"))}</ul>}
        {!item && !on.length && <p className="meta">아래에서 플러그인을 골라 주세요.</p>}</section>
      {rest.length > 0 && (more ? <section className="card form"><h2>함께 사면 좋은 플러그인</h2><ul className="buy-list">{rest.map((p) => row(p.slug, "담기"))}</ul></section> : <button type="button" className="btn quiet" onClick={() => setMore(true)}>플러그인도 함께 담기 ({rest.length}개)</button>)}
    </div>
    <section className="card form">
      <h2>결제</h2>
      {saved > 0 && <p className="pair"><span>{bill.pack} 묶음으로 깎아 드려요</span><b>−{won(saved)}</b></p>}
      <p className="price"><span>낼 금액</span><b>{won(total)}</b></p>
      {bill.monthly > 0 && <p className="meta">서버 관리비(달마다 {won(bill.monthly)})는 이 금액에 들어 있지 않아요.</p>}
      <Field id="email" label="이메일" hint="산 것을 다시 찾거나 문의할 때 써요." err={errs.email}><input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={v.email} onChange={(e) => set({ email: e.target.value })} aria-invalid={!!errs.email} aria-describedby="email-err" /></Field>
      {needShop && <Field id="shop" label="가게 이름" hint="플러그인 설정 화면과 손님 주문서에 보여요." err={errs.shop}><input id="shop" value={v.shop} onChange={(e) => set({ shop: e.target.value })} aria-invalid={!!errs.shop} aria-describedby="shop-err" /></Field>}
      <p className="trap" aria-hidden="true"><label>비워 두세요<input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} /></label></p>
      <div className="field"><label className="tick"><input id="agree" type="checkbox" checked={v.agree} onChange={(e) => set({ agree: e.target.checked })} aria-describedby="agree-err" />산 것과 개인정보 안내를 확인했고 동의해요</label>
        <p className="meta">모으는 것: 이메일{needShop && ", 가게 이름"}, 산 것. 쓰는 곳: 상품 전달과 문의 답변. 보관: {total && test ? "시험 결제 기록이라 30일 뒤 지워요" : "거래 기록으로 5년 뒤 지워요"}. 환불이 필요하면 <Link className="text-link" href="/ask?topic=%ED%99%98%EB%B6%88" target="_blank">문의</Link>로 알려 주세요.</p><p id="agree-err" className="err" role="alert">{errs.agree}</p></div>
      {total > 0 && test && <p className="hintbox">지금은 시험 결제예요. 돈이 나가지 않고, 실제 복사 링크 대신 받는 화면만 보여 드려요.</p>}
      <p className="err" role="alert">{err}</p>
      {trial ? <div className="confirm trial" role="group" aria-label="시험 결제"><p><b>시험 결제창</b></p><p>실제로는 여기에서 카드 결제창이 열려요. 아래를 누르면 {won(total)}을 낸 것으로 치고 다음 화면으로 가요.</p><button type="button" className="btn" autoFocus disabled={busy} onClick={() => start(async () => { const r = await pretendPay(trial).catch(() => ({ ok: false })); if (r.ok) window.location.assign(`/bought/${trial}`); else setErr(lost); })}>{busy ? "처리하는 중…" : "낸 것으로 치고 계속하기"}</button><button type="button" className="btn quiet" onClick={() => setTrial("")}>그만두기</button></div>
        : <button className="btn" disabled={busy || (!item && !on.length)}>{busy ? "준비하는 중…" : total ? `${won(total)} 결제하기` : "무료로 받기"}</button>}
    </section>
  </form>;
}
