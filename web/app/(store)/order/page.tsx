import { PageHead } from "@/components/ui";
import { Steps } from "@/components/Steps";
import { publicCatalog } from "@/lib/catalog";
import { FIELDS } from "@/lib/order";
import { keyOf, retention, storeSamples } from "@/lib/store";
import { OrderForm } from "./OrderForm";

export const metadata = { title: "제작 의뢰" };
export default async function Page({ searchParams }: { searchParams: Promise<{ like?: string | string[]; plugins?: string | string[]; pack?: string | string[] }> }) {
  const { like, plugins, pack } = await searchParams, c = (await publicCatalog()) ?? { plugins: [], packages: [] };
  const k = c.packages.find((x) => x.field === pack), picked = k?.plugins ?? (typeof plugins === "string" ? plugins.split(",").filter((x) => c.plugins.some((p) => p.slug === x)) : []);
  const samples = (await storeSamples()) ?? [], s = samples.find((x) => keyOf(x) === like);
  return (
    <>
      <PageHead title="이런 홈페이지를 만들어 주세요"><p className="store-lead">필요한 것을 적어 주시면 견적을 보내 드려요. 동의하시기 전에는 돈이 들지 않아요.</p></PageHead>
      <Steps status="의뢰" />
      <OrderForm catalog={c} picked={picked} likes={samples.map((x) => x.name)} days={await retention()} first={{ like: s?.name ?? "", kind: "홈페이지", field: k ? (FIELDS.find((f) => f === k.field) ?? "쇼핑몰") : (FIELDS.find((f) => f === s?.field) ?? "") }} />
    </>
  );
}
