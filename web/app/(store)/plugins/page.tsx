import Link from "next/link";
import { PackCard, PlugList } from "@/components/PluginPack";
import { PageHead } from "@/components/ui";
import { publicCatalog } from "@/lib/catalog";
export const metadata = { title: "플러그인", description: "설정만 하면 홈페이지에서 바로 쓰는 결제, 알림톡, 지도, 예약 플러그인" };
export const dynamic = "force-dynamic";
export default async function Page() {
  const c = await publicCatalog();
  return <><PageHead title="홈페이지에 기능을 더하는 플러그인"><p className="store-lead">결제, 알림톡, 지도는 가게가 받은 열쇠나 주소만 빈칸에 넣으면 바로 켜져요. 아래 값은 예정가예요.</p></PageHead>
    {!c ? <p className="hintbox" role="alert">플러그인을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p> : <>
      {([["무료로 달아 드려요", c.plugins.filter((p) => !p.price)], ["돈을 내고 다는 플러그인", c.plugins.filter((p) => p.price)]] as const).map(([t, list]) => list.length > 0 && <section key={t} className="shelf"><h2>{t}</h2><PlugList list={list} /></section>)}
      {c.packages.length > 0 && <section className="shelf"><h2>업종별 추천 묶음</h2><div className="packs">{c.packages.map((k) => <PackCard key={k.field} pack={k} plugins={c.plugins} title={k.field} />)}</div></section>}
    </>}</>;
}
