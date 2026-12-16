import { PageHead } from "@/components/ui";
import { TOPICS, type Topic } from "@/lib/showcase";
import { publicCatalog } from "@/lib/catalog";
import { keyOf, retention, storeItems, storeSamples } from "@/lib/store";
import { AskForm } from "./AskForm";

export const metadata = { title: "문의" };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[]; topic?: string | string[] }> }) {
  const q = await searchParams;
  const [items, samples, c, days] = await Promise.all([storeItems(), storeSamples(), publicCatalog(), retention()]);
  const list = [...(items ?? []).map((i) => ({ id: i.id, name: i.name })), ...(samples ?? []).map((s) => ({ id: keyOf(s), name: `${s.name} (견본)` })), ...(c?.plugins ?? []).map((p) => ({ id: p.slug, name: `${p.name} (플러그인)` }))];
  const t = one(q.t), topic = one(q.topic) as Topic;
  return (
    <>
      <PageHead title="문의"><p className="store-lead">적어 주신 메일로 답해 드려요.</p></PageHead>
      <AskForm list={list} days={days} first={{ t: list.some((l) => l.id === t) ? t : "", topic: TOPICS.includes(topic) ? topic : "구매 전 질문" }} />
    </>
  );
}
