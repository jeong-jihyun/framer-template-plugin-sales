import Link from "next/link";
import { redirect } from "next/navigation";
import { GoodsNav } from "@/components/GoodsNav";
import { PageHead, SampleNote } from "@/components/ui";
import { ownCatalog, ownShops, publicCatalog } from "@/lib/catalog";
import { FIELDS, won } from "@/lib/order";
import { loadReviews, waiting, whoami } from "@/lib/maker";
import { MODULES } from "@/lib/shop";
import { claim } from "@/lib/shopserver";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { PackBook, PluginBook, ShopBook } from "./Books";
export const metadata = { title: "플러그인" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const want = (await searchParams).tab, tab = want === "packs" || want === "shops" ? want : "list";
  if (!(await currentUser())) { const c = await publicCatalog(); return <><PageHead title="상품" note="예시 화면" /><GoodsNav on="list" n={{ list: c?.plugins.length, packs: c?.packages.length }} /><SampleNote next="/admin/plugins" />{c && <section className="card"><h2>등록된 플러그인 {c.plugins.length}개</h2><ul className="rows">{c.plugins.map((p) => <li key={p.slug}><Link className="row" href={`/plugins/${p.slug}`}><span className="row-body"><b>{p.name}</b><span className="meta">{p.summary}</span></span><span>{p.price ? won(p.price) : "무료"}</span></Link></li>)}</ul></section>}</>; }
  if (!(await whoami()).owner) redirect("/admin/items");
  const [c, shops, key, items, reviews] = await Promise.all([ownCatalog(), ownShops(), claim(), (await supabaseServer()).from("bench_items").select("id", { count: "exact", head: true }), loadReviews()]), site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`, fields = [...FIELDS, "꽃배달"];
  return <><PageHead title="상품" note={{ list: `플러그인 ${c.plugins.length}개`, packs: `추천 묶음 ${c.packages.length}개`, shops: `가맹점 ${shops.length}곳` }[tab]} />
    <GoodsNav on={tab} n={{ items: items.count ?? undefined, list: c.plugins.length, packs: c.packages.length, shops: shops.length, makers: waiting(reviews) }} />
    {tab === "list" ? <PluginBook rows={[...c.plugins].sort((a, b) => Number(b.slug.startsWith("p-")) - Number(a.slug.startsWith("p-")))} fields={fields} modules={MODULES.map((m) => m.slug)} /> : tab === "packs" ? <PackBook packs={c.packages} plugins={c.plugins} fields={fields} /> : <>{key !== "ok" && <p className="hintbox gap-b" role="alert">{key === "none" ? "Vercel에 서버 열쇠(SHOP_KEY)를 넣고 다시 배포하면 가맹점 설정 화면이 열려요. 가맹점은 지금 미리 만들어 둘 수 있어요." : key === "changed" ? "서버 열쇠(SHOP_KEY)가 처음과 달라 가맹점 설정이 열리지 않아요. 처음 열쇠로 되돌려 주세요." : "서버 열쇠를 확인하지 못했어요. 잠시 후 다시 열어 주세요."}</p>}<ShopBook shops={shops} site={site} packs={c.packages} /></>}</>;
}
