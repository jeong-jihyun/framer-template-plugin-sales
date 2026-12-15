import { notFound } from "next/navigation";
import { PageHead, Progress, SampleNote } from "@/components/ui";
import { loadWorkspace } from "@/lib/data";
import { VersionBook } from "./VersionBook";

export const metadata = { title: "업데이트 기록" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await loadWorkspace();
  const item = ws.items.find((i) => i.id === id);
  if (!item) notFound();
  const v = item.versions;
  return (
    <>
      <PageHead title="업데이트 기록" note={v.length ? `최근 ${v[0].number}` : "아직 없음"} back={{ href: `/admin/items/${id}`, label: item.name }} />
      {ws.sample && <SampleNote next="/admin/items" />}
      {v.length > 0 && <Progress label="구매자에게 알린 업데이트" done={v.filter((x) => x.noticed).length} total={v.length} />}
      <VersionBook itemId={id} itemName={item.name} versions={v} today={ws.today} editable={!ws.sample} />
    </>
  );
}
