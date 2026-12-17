import { redirect } from "next/navigation";
import { GoodsNav } from "@/components/GoodsNav";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { ownCatalog, ownShops } from "@/lib/catalog";
import { seoulDate } from "@/lib/data";
import { loadReviews, waiting, whoami } from "@/lib/maker";
import { coverUrl } from "@/lib/store";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { MakerRow, ReviewCard } from "./ReviewCard";
export const metadata = { title: "제작자" };
export const maxDuration = 60;
export default async function Page() {
  if (!(await currentUser())) return <><PageHead title="상품" note="예시 화면" /><GoodsNav on="makers" n={{}} /><SampleNote next="/admin/review" /><section className="card"><h2>제작자 상품은 이렇게 들어와요</h2><ol className="num"><li>제작자가 이름을 정하고 템플릿이나 플러그인을 등록해요.</li><li>권리와 데모 점검을 마치고 심사를 요청해요.</li><li>관리자가 승인하면 상점에 나가고, 돌려보내면 까닭이 제작자에게 보여요.</li></ol></section></>;
  if (!(await whoami()).owner) redirect("/admin/items");
  const [all, c, shops, items] = await Promise.all([loadReviews(), ownCatalog(), ownShops(), (await supabaseServer()).from("bench_items").select("id", { count: "exact", head: true })]);
  const r = all!, of = (x: string) => r.items.filter((i) => i.review === x), wait = of("심사 중"), on = of("승인"), back = of("돌려보냄");
  const card = (i: (typeof r.items)[number]) => <ReviewCard key={`${i.id}${i.submitted_at}${i.review}`} i={i} cover={coverUrl(i.cover_path)} day={seoulDate(i.submitted_at)} />;
  return <><PageHead title="상품" note={`심사할 것 ${wait.length}개`} /><GoodsNav on="makers" n={{ items: items.count ?? undefined, list: c.plugins.length, packs: c.packages.length, shops: shops.length, makers: waiting(r) }} />
    {r.items.length > 0 && <Progress label="상점에 나간 제작자 상품" done={on.length} total={r.items.length} />}
    <section className="review"><h2>심사할 상품 {wait.length}</h2>{wait.length ? <div className="cols">{wait.map(card)}</div> : <p className="hintbox">지금 심사할 상품이 없어요. 제작자는 상점 맨 아래 &lsquo;제작자로 함께 팔기&rsquo;에서 들어와요.</p>}</section>
    {on.length > 0 && <section className="review"><h2>승인한 상품 {on.length}</h2><div className="cols">{on.map(card)}</div></section>}
    {back.length > 0 && <section className="review"><h2>돌려보낸 상품 {back.length}</h2><div className="cols">{back.map(card)}</div></section>}
    <section className="review"><h2>제작자 {r.makers.length}명</h2>{r.makers.length ? <div className="card"><ul className="rows">{r.makers.map((m) => <MakerRow key={m.id} m={m} />)}</ul></div> : <p className="meta">아직 등록한 제작자가 없어요.</p>}</section></>;
}
