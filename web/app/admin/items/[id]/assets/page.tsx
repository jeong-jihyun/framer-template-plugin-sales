import { notFound } from "next/navigation";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { judgeReleaseReady } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { currentUser } from "@/lib/supabase/server";
import { AssetBook, type Importable } from "./AssetBook";

export const metadata = { title: "자산 권리" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await loadWorkspace();
  const item = ws.items.find((i) => i.id === id);
  if (!item) notFound();
  const user = await currentUser();
  const j = judgeReleaseReady(item, ws.today);
  // 같은 종류·이름은 한 번만, 이미 이 상품에 있는 것은 빼고 보여 준다.
  const seen = new Set(item.assets.map((a) => `${a.kind}|${a.name}`));
  const importable: Importable[] = [];
  for (const other of ws.items) for (const a of other.assets) {
    const key = `${a.kind}|${a.name}`;
    if (other.id === id || seen.has(key)) continue;
    seen.add(key);
    importable.push({ id: a.id, name: a.name, kind: a.kind, license: a.license, from: other.name });
  }
  return (
    <>
      <PageHead title="자산 권리" note={j.unlicensed ? `${j.assetCount}개 중 ${j.unlicensed}개 미확인` : `${j.assetCount}개`} back={{ href: `/admin/items/${id}`, label: item.name }} />
      {ws.sample && <SampleNote next="/admin/items" />}
      {j.assetCount > 0 && <Progress label="권리를 확인한 자산" done={j.assetCount - j.unlicensed} total={j.assetCount} />}
      <AssetBook itemId={id} userId={user?.id ?? null} assets={item.assets} importable={importable} today={ws.today} />
    </>
  );
}
