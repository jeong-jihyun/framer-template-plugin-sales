import Link from "next/link";
import { PluginIcon } from "@/components/PluginIcon";
import { won } from "@/lib/order";
import { openPack, type Pack, type Plugin } from "@/lib/plugins";
/** 업종별 추천 묶음. 값, 유료와 무료 목록을 나눠 보여 준다. */
export function PackCard({ pack, plugins, title, after }: { pack: Pack; plugins: Plugin[]; title: string; after?: string }) {
  const o = openPack(pack, plugins);
  if (!o) return null;
  const row = (p: Plugin) => <li key={p.slug}><PluginIcon slug={p.slug} size={44} /><Link href={`/plugins/${p.slug}`}><b>{p.name}</b><span className="meta">{p.summary}</span></Link><span>{p.price ? won(p.price) : "무료"}</span></li>;
  return <section className="card pack"><h2>{title}</h2>
    <p className="price"><span>{o.paid.length ? "한꺼번에 달면" : "플러그인 값"}</span><b>{o.price ? won(o.price) : "0원"}</b></p>
    {o.saved > 0 && <p>따로 달면 {won(o.apart)}이에요. 함께 하면 <b>{won(o.saved)}</b> 덜 내요.</p>}
    {o.monthly > 0 && <p className="meta">서버 관리비는 달마다 {won(o.monthly)}이에요. 여러 개를 달아도 한 번만 내요.</p>}
    {o.paid.length > 0 && <><h3>돈을 내는 플러그인 {o.paid.length}개</h3><ul className="pack-list">{o.paid.map(row)}</ul></>}
    {o.free.length > 0 && <><h3>무료로 달아 드리는 플러그인 {o.free.length}개</h3><ul className="pack-list">{o.free.map(row)}</ul></>}
    {after && <p className="meta">{after}</p>}
    <Link className="btn" href={`/order?pack=${encodeURIComponent(pack.field)}`}>이대로 의뢰하기</Link></section>;
}
/** 플러그인 카드 목록. 상점 첫 화면과 플러그인 화면이 함께 쓴다. */
export const PlugList = ({ list }: { list: Plugin[] }) => <ul className="plug-list">{list.map((p) => <li key={p.slug}><Link className="card plug" href={`/plugins/${p.slug}`}><PluginIcon slug={p.slug} /><span className="plug-text"><b>{p.name}</b><span>{p.summary}</span><span className="meta">{p.fields.slice(0, 4).join(", ")}{p.fields.length > 4 ? ` 외\u00a0${p.fields.length - 4}` : ""}</span></span><b className={p.price ? "plug-price" : "plug-price free"}>{p.price ? won(p.price) : "무료"}</b></Link></li>)}</ul>;
