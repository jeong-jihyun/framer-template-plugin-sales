"use client";
import { useState, useTransition } from "react";
import { CopyButton } from "@/components/CopyButton";
import { PluginIcon } from "@/components/PluginIcon";
import { ConfirmDelete, Field, guard } from "@/components/forms";
import type { Result } from "@/app/actions";
import type { OwnPlugin, OwnShop } from "@/lib/catalog";
import { won } from "@/lib/order";
import { findPlugins, pluginErrors, toWon, type Pack, type PluginText } from "@/lib/plugins";
import { MODULES } from "@/lib/shop";
import { deletePack, deletePlugin, deleteShop, savePack, savePlugin, saveShop } from "./actions";

const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
function useSave(done?: () => void) {
  const [say, setSay] = useState<{ ok?: string; err?: string }>({}), [busy, start] = useTransition();
  return { busy, run: (f: () => Promise<Result>) => start(async () => { setSay({}); const r = await guard(f); setSay(r.ok ? { ok: "저장했어요" } : { err: r.message }); if (r.ok) done?.(); }), note: <><p className="err" role="alert">{say.err}</p>{say.ok && <p role="status" className="okmsg">{say.ok}</p>}</> };
}
const Ticks = ({ legend, all, on, set }: { legend: string; all: { k: string; name: string }[]; on: string[]; set: (v: string[]) => void }) => <fieldset><legend>{legend}</legend>{all.map((x) => <label key={x.k} className="tick"><input type="checkbox" checked={on.includes(x.k)} onChange={() => set(flip(on, x.k))} />{x.name}</label>)}</fieldset>;

export function ShopBook({ shops, site, packs }: { shops: OwnShop[]; site: string; packs: Pack[] }) {
  const [add, setAdd] = useState(!shops.length);
  return <><section className="card form gap-b">{add ? <ShopForm shop={null} packs={packs} done={() => setAdd(false)} /> : <button type="button" className="btn" onClick={() => setAdd(true)}>가맹점 새로 만들기</button>}</section>
    <div className="cols">{shops.map((s) => <section key={s.id} className="card form"><div className="pair"><h2>{s.name}</h2><em className={`chip ${!s.open ? "bad" : s.live.length ? "done" : ""}`}>{s.open ? `${s.live.length}/${s.allowed.length} 켜짐` : "멈춤"}</em></div>
      <p className="meta">가게 번호 {s.pub}</p><p>아래 주소를 가맹점에 보내면 직접 설정하고 켤 수 있어요. 주소를 아는 사람은 누구나 설정을 바꿀 수 있으니 주인에게만 보내세요.</p>
      <CopyButton text={`${site}/shop/${s.token}`} label="가맹점 설정 주소 복사" /><a className="btn quiet" href={`/shop/${s.token}`} target="_blank" rel="noopener">설정 화면 열기</a>
      <details className="trade"><summary>이름과 플러그인 바꾸기</summary><ShopForm shop={s} packs={packs} /></details>
      <ConfirmDelete what={s.name} warn="가게 설정과 주문이 모두 지워지고 홈페이지의 플러그인도 바로 꺼져요." run={() => deleteShop(s.id)} /></section>)}</div></>;
}
function ShopForm({ shop, packs, done }: { shop: OwnShop | null; packs: Pack[]; done?: () => void }) {
  const [name, setName] = useState(shop?.name ?? ""), [on, setOn] = useState(shop?.allowed ?? []), [open, setOpen] = useState(shop?.open ?? true), s = useSave(done), id = `shop-${shop?.id ?? "new"}`;
  return <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); s.run(() => saveShop(shop?.id ?? null, name, on, open)); }}>
    {!shop && <h2>가맹점 새로 만들기</h2>}<Field id={id} label="가게 이름"><input id={id} value={name} onChange={(e) => setName(e.target.value)} /></Field>
    <div className="field"><label htmlFor={`${id}-p`}>추천 묶음으로 채우기</label><select id={`${id}-p`} value="" onChange={(e) => { const k = packs.find((x) => x.field === e.target.value); if (k) setOn(k.plugins.filter((x) => MODULES.some((m) => m.slug === x))); }}><option value="">업종 고르기</option>{packs.map((k) => <option key={k.field}>{k.field}</option>)}</select></div>
    <Ticks legend="쓸 플러그인" all={MODULES.map((m) => ({ k: m.slug, name: m.name }))} on={on} set={setOn} />
    {shop && <label className="tick wide"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />홈페이지에서 쓸 수 있게 열어 두기</label>}
    {s.note}<button className="btn" disabled={s.busy}>{s.busy ? "저장 중…" : shop ? "저장" : "만들기"}</button></form>;
}

/** 누를 때 비로소 그린다. 목록이 길어도 화면이 무거워지지 않는다. */
function Later({ label, children }: { label: string; children: () => React.ReactNode }) { const [open, setOpen] = useState(false); return <details className="trade" onToggle={(e) => { if (e.currentTarget.open) setOpen(true); }}><summary>{label}</summary>{open && children()}</details>; }
export function PluginBook({ rows, fields, modules }: { rows: OwnPlugin[]; fields: string[]; modules: string[] }) {
  const [add, setAdd] = useState(false), [q, setQ] = useState(""), [n, setN] = useState(12), list = findPlugins(rows, q, "");
  return <><section className="card form gap-b">{add ? <PluginForm p={null} fields={fields} modules={modules} done={() => setAdd(false)} /> : <button type="button" className="btn" onClick={() => setAdd(true)}>플러그인 새로 등록하기</button>}<div className="field"><label htmlFor="book-q">등록한 플러그인 찾기</label><input id="book-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(12); }} /></div></section>
    {!list.length && <p className="meta">맞는 플러그인이 없어요.</p>}<div className="cols">{list.slice(0, n).map((p) => <section key={p.id} className="card form"><div className="pair"><h2 className="with-icon"><PluginIcon slug={p.slug} size={44} />{p.name}</h2><b>{p.price ? won(p.price) : "무료"}</b></div><p>{p.summary}</p>
      <p className="meta">{p.shown ? "상점에 보여요" : "상점에서 숨겼어요"} · {modules.includes(p.slug) ? "설정만 하면 열려요" : p.demo ? "Framer에 놓는 부품이에요" : "설명만 있어요. 기능은 따로 만들어야 해요"}</p>{p.basis && <p className="hintbox">값의 근거: {p.basis}</p>}
      <a className="filelink" href={`/plugins/${p.slug}`} target="_blank" rel="noopener">손님 화면 보기</a><Later label="고치기">{() => <PluginForm p={p} fields={fields} modules={modules} />}</Later>
      <ConfirmDelete what={p.name} warn="이 플러그인이 든 추천 묶음도 상점에서 보이지 않게 돼요." run={() => deletePlugin(p.id)} /></section>)}</div>{list.length > n && <button type="button" className="btn quiet more" onClick={() => setN(n + 24)}>더 보기 ({list.length - n}개 남음)</button>}</>;
}
function PluginForm({ p, fields, modules, done }: { p: OwnPlugin | null; fields: string[]; modules: string[]; done?: () => void }) {
  const [v, setV] = useState<PluginText>({ name: p?.name ?? "", price: String(p?.price ?? 0), monthly: String(p?.monthly ?? 0), summary: p?.summary ?? "", detail: p?.detail ?? "", does: p?.does.join("\n") ?? "", todo: p?.todo.join("\n") ?? "", vendor_cost: p?.vendor_cost ?? "", note: p?.note ?? "", src_url: p?.src_url ?? "", basis: p?.basis ?? "", copy_url: p?.copy_url ?? "" });
  const [on, setOn] = useState(p?.fields ?? []), [shown, setShown] = useState(p?.shown ?? true), [errs, setErrs] = useState<Partial<Record<keyof PluginText, string>>>({}), s = useSave(done), at = p?.slug ?? "new";
  const bind = (k: keyof PluginText) => ({ id: `${at}-${k}`, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `${at}-${k}-err`, onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrs({}); } });
  const F = (k: keyof PluginText, label: string, rows = 0, hint?: string) => <Field key={k} id={`${at}-${k}`} label={label} hint={hint} err={errs[k]}>{rows ? <textarea rows={rows} {...bind(k)} /> : <input {...bind(k)} inputMode={k === "price" || k === "monthly" ? "numeric" : undefined} />}</Field>;
  return <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); const bad = pluginErrors(v); setErrs(bad); const k = Object.keys(bad)[0]; if (k) return document.getElementById(`${at}-${k}`)?.focus(); s.run(() => savePlugin(p?.id ?? null, v, on, shown)); }}>
    {!p && <h2>플러그인 새로 등록하기</h2>}{F("name", "이름")}<div className="two">{F("price", "값 (원, 무료는 0)")}{F("monthly", "달마다 드는 관리비 (원)")}</div>{F("summary", "한 줄 소개")}{F("detail", "설명", 3)}{F("does", "홈페이지에서 하는 일", 4, "한 줄에 하나씩 적어요.")}{F("todo", "가게에서 할 일", 4, "하는 순서대로 한 줄에 하나씩 적어요.")}{F("vendor_cost", "가게가 업체에 직접 내는 돈")}{F("src_url", "업체 요금 주소")}{F("note", "알아 둘 점", 2)}{!(p && modules.includes(p.slug)) && F("copy_url", "Framer 복사 링크 (산 사람만 봐요)", 0, "넣으면 손님이 이 사이트에서 바로 살 수 있어요. 비우면 의뢰만 받아요.")}{F("basis", "값의 근거 (나만 봐요)", 2)}
    <Ticks legend="맞는 업종" all={fields.map((f) => ({ k: f, name: f }))} on={on} set={setOn} /><label className="tick wide"><input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} />상점에 보이기</label>{s.note}<button className="btn" disabled={s.busy}>{s.busy ? "저장 중…" : p ? "저장" : "등록"}</button></form>;
}

export function PackBook({ packs, plugins, fields }: { packs: Pack[]; plugins: OwnPlugin[]; fields: string[] }) {
  const left = fields.filter((f) => !packs.some((k) => k.field === f)), [add, setAdd] = useState("");
  return <>{left.length > 0 && <section className="card form gap-b"><div className="field"><label htmlFor="pack-new">업종 묶음 더하기</label><select id="pack-new" value={add} onChange={(e) => setAdd(e.target.value)}><option value="">업종 고르기</option>{left.map((f) => <option key={f}>{f}</option>)}</select></div>{add && <PackForm key={add} k={{ field: add, plugins: plugins.filter((p) => p.state === "바로 개통" && p.fields.includes(add)).map((p) => p.slug), price: 0 }} plugins={plugins} done={() => setAdd("")} />}</section>}
    <div className="cols">{packs.map((k) => <section key={k.field} className="card form"><h2>{k.field}</h2><PackForm k={k} plugins={plugins} /><ConfirmDelete what={`${k.field} 묶음`} warn="상점과 템플릿 화면에서 이 묶음이 사라져요." run={() => deletePack(k.field)} /></section>)}</div></>;
}
function PackForm({ k, plugins, done }: { k: Pack; plugins: OwnPlugin[]; done?: () => void }) {
  const [on, setOn] = useState(k.plugins), [price, setPrice] = useState(String(k.price)), s = useSave(done), apart = plugins.filter((p) => on.includes(p.slug)).reduce((n, p) => n + p.price, 0), id = `pack-${k.field}`, hidden = plugins.filter((p) => on.includes(p.slug) && !p.shown);
  const isNear = (p: OwnPlugin) => k.plugins.includes(p.slug) || p.price > 0 || p.state === "바로 개통", near = plugins.filter(isNear), far = plugins.filter((p) => !isNear(p)), row = (p: OwnPlugin) => ({ k: p.slug, name: `${p.name} · ${p.price ? won(p.price) : "무료"}` });
  return <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); s.run(() => savePack(k.field, on.filter((x) => plugins.some((p) => p.slug === x)), price)); }}><Ticks legend="묶을 플러그인" all={near.map(row)} on={on} set={setOn} />{far.length > 0 && <Later label={`다른 플러그인 ${far.length}개 더 보기`}>{() => <Ticks legend="다른 플러그인" all={far.map(row)} on={on} set={setOn} />}</Later>}
    <Field id={id} label="묶음 값 (원)" hint={`따로 달면 ${won(apart)}이에요. 더 크게 적으면 따로 값으로 보여요.`}><input id={id} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>{toWon(price) <= apart && apart > 0 && <p className="meta">{won(apart - toWon(price))} 깎아 줘요.</p>}{hidden.length > 0 && <p className="left">숨긴 플러그인({hidden.map((p) => p.name).join(", ")})이 있어 상점에 보이지 않아요.</p>}{s.note}<button className="btn" disabled={s.busy}>{s.busy ? "저장 중…" : "저장"}</button></form>;
}
