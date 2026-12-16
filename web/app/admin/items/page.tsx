import Link from "next/link";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { judgeReleaseReady } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { AddItem } from "./ItemForms";
import { ItemList } from "./ItemList";

export const metadata = { title: "상품" };
export default async function Page() {
  const ws = await loadWorkspace();
  const rows = ws.items.map((i) => {
    const j = judgeReleaseReady(i, ws.today);
    return { id: i.id, name: i.name, kind: i.kind, paid: i.paid, ready: j.ready, assets: j.assetCount, lights: j.lights };
  });
  return (
    <>
      <PageHead title="상품" note={ws.sample ? "예시 데이터" : `${rows.length}개`} />
      <nav className="filters" aria-label="상품과 플러그인"><Link className="on" href="/admin/items" aria-current="page">판매 상품</Link><Link href="/admin/plugins">플러그인·가맹점</Link></nav>
      {ws.sample ? <SampleNote next="/admin/items" /> : <AddItem first={!rows.length} />}
      {rows.length > 0 && <Progress label="출시 준비를 마친 상품" done={rows.filter((r) => r.ready).length} total={rows.length} />}
      {rows.length > 0 && <ItemList rows={rows} />}
    </>
  );
}
