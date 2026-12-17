"use client";
import Link from "next/link";
import { useState } from "react";
import { PluginIcon } from "@/components/PluginIcon";
import { FIELDS, won } from "@/lib/order";
import { findPlugins, type Plugin } from "@/lib/plugins";
/** 플러그인 카드 목록. 상점 첫 화면과 플러그인 화면이 함께 쓴다. */
export const PlugList = ({ list }: { list: Plugin[] }) => <ul className="plug-list">{list.map((p) => <li key={p.slug}><Link className="card plug" href={`/plugins/${p.slug}`}><PluginIcon slug={p.slug} /><span className="plug-text"><b>{p.name}</b><span>{p.summary}</span><span className="meta">{p.fields.slice(0, 4).join(", ")}{p.fields.length > 4 ? ` 외\u00a0${p.fields.length - 4}` : ""}</span></span><b className={p.price ? "plug-price" : "plug-price free"}>{p.price ? won(p.price) : "무료"}</b></Link></li>)}</ul>;
const STEP = 12;
/** 찾기와 업종 고르기가 있는 목록. 많아도 처음에는 12개만 보인다. */
export function PlugShelf({ plugins }: { plugins: Plugin[] }) {
  const [q, setQ] = useState(""), [field, setField] = useState(""), [pay, setPay] = useState<"전체" | "무료" | "유료">("전체"), [n, setN] = useState(STEP);
  const all = findPlugins(plugins, q, field), list = all.filter((p) => pay === "전체" || (pay === "무료") === !p.price), reset = () => { setQ(""); setField(""); setPay("전체"); setN(STEP); };
  return <section className="shelf"><div className="form plug-find">
      <div className="field"><label htmlFor="plug-q">플러그인 찾기</label><input id="plug-q" type="search" value={q} placeholder="예: 영업시간, 예약, 쿠폰" onChange={(e) => { setQ(e.target.value); setN(STEP); }} /></div>
      <div className="field"><label htmlFor="plug-f">업종</label><select id="plug-f" value={field} onChange={(e) => { setField(e.target.value); setN(STEP); }}><option value="">모든 업종</option>{[...FIELDS, "꽃배달"].map((f) => <option key={f}>{f}</option>)}</select></div></div>
    <div className="filters" role="group" aria-label="값으로 고르기">{(["전체", "무료", "유료"] as const).map((k) => <button key={k} type="button" aria-pressed={pay === k} onClick={() => { setPay(k); setN(STEP); }}>{k} {all.filter((p) => k === "전체" || (k === "무료") === !p.price).length}</button>)}</div>
    <p className="sr" role="status">{list.length}개를 찾았어요</p>
    {list.length ? <PlugList list={list.slice(0, n)} /> : <p className="hintbox">맞는 플러그인이 없어요. <button type="button" className="text-link" onClick={reset}>처음부터 다시 보기</button></p>}
    {list.length > n && <button type="button" className="btn quiet more" onClick={() => setN(n + 24)}>더 보기 ({list.length - n}개 남음)</button>}</section>;
}
