import { GoodsNav } from "@/components/GoodsNav";
import { MakerNote } from "@/components/MakerNote";
import { loadReviews, waiting } from "@/lib/maker";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { ownCatalog, ownShops, publicCatalog } from "@/lib/catalog";
import { judgeReleaseReady, shelfState } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { shelfCover } from "@/lib/store";
import { AddItem } from "./ItemForms";
import { ItemList, type Row } from "./ItemList";

export const metadata = { title: "상품" };
export default async function Page() {
  const ws = await loadWorkspace();
  const shop = ws.sample || ws.owner, word = shop ? "템플릿" : "상품";
  const [c, shops, reviews] = ws.sample ? [await publicCatalog(), null, null] : ws.owner ? await Promise.all([ownCatalog(), ownShops(), loadReviews()]) : [null, null, null];
  const rows = ws.items.filter((i) => !ws.sample || i.kind === "템플릿").map((i): Row => {
    const j = judgeReleaseReady(i, ws.today);
    return {
      id: i.id, name: i.name, about: [i.kind === "플러그인" ? "플러그인" : i.shelf.field || "업종 안 정함", i.paid ? i.priceText || "값 안 정함" : "무료"].join(" · "), cover: shelfCover(i.shelf.slug, i.shelf.coverPath),
      place: shelfState(i, ws.today) === "on" ? "판매 중" : i.shelf.review === "심사 중" ? "심사 중" : i.shelf.review === "돌려보냄" ? "돌려받음" : i.shelf.sample && !i.shelf.published && !i.scan?.personal.length ? "견본으로 보임" : "상점에 안 보임", ready: j.ready, assets: j.assetCount, lights: j.lights,
    };
  });
  return (
    <>
      <PageHead title="상품" note={ws.sample ? "예시 데이터" : `${word} ${rows.length}개`} />
      {shop ? <GoodsNav on="items" n={{ items: rows.length, list: c?.plugins.length, packs: c?.packages.length, shops: shops?.length, makers: waiting(reviews) }} /> : <MakerNote maker={ws.maker} />}
      {ws.sample ? <SampleNote next="/admin/items" /> : <AddItem first={!rows.length} maker={!ws.owner} />}
      {rows.length > 0 && <Progress label={`판매 준비를 마친 ${word}`} done={rows.filter((r) => r.ready).length} total={rows.length} />}
      {rows.length > 0 && <ItemList rows={rows} word={word} />}
    </>
  );
}
