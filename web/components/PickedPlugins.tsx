import Link from "next/link";
import { publicCatalog } from "@/lib/catalog";
import { won, type Needs } from "@/lib/order";
/** 의뢰 진행 화면에 들어가는 플러그인 목록. 값은 의뢰할 때의 것이고, 할 일은 지금 설명을 읽어 온다. */
export async function PickedPlugins({ p, seller }: { p: NonNullable<Needs["plugins"]>; seller?: boolean }) {
  const c = await publicCatalog();
  return <section className="card pack"><h2>고른 플러그인 {p.picked.length}개</h2><p className="price"><span>예정가{p.pack && ` · ${p.pack} 묶음`}</span><b>{won(p.total)}</b></p>{p.monthly > 0 && <p className="meta">서버 관리비는 달마다 {won(p.monthly)}이에요.</p>}
    {p.picked.map((x) => { const now = c?.plugins.find((y) => y.slug === x.slug); return <details key={x.slug} className="trade"><summary>{x.name} · {x.price ? won(x.price) : "무료"}</summary>{now ? <><p><b>가게에서 할 일</b></p><ol className="num">{now.todo.map((t) => <li key={t}>{t}</li>)}</ol><p className="gap">업체에 내는 돈: {now.vendor_cost}</p><Link className="filelink" href={`/plugins/${x.slug}`} target="_blank">자세한 설명과 견본 보기</Link></> : <p>지금은 설명을 볼 수 없어요.</p>}</details>; })}
    {seller && <Link className="btn quiet" href="/admin/plugins?tab=shops">가맹점 만들고 설정 주소 보내기</Link>}</section>;
}
