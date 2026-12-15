import { PageHead } from "@/components/ui";
import { Steps } from "@/components/Steps";
import { SHOWCASE } from "@/lib/showcase";
import { retention } from "@/lib/store";
import { OrderForm } from "./OrderForm";

export const metadata = { title: "제작 의뢰" };
export default async function Page({ searchParams }: { searchParams: Promise<{ like?: string | string[] }> }) {
  const { like } = await searchParams;
  const s = SHOWCASE.find((x) => x.slug === like);
  return (
    <>
      <PageHead title="이런 홈페이지를 만들어 주세요"><p className="store-lead">필요한 것을 적어 주시면 견적을 보내 드려요. 동의하시기 전에는 돈이 들지 않아요.</p></PageHead>
      <Steps status="의뢰" />
      <OrderForm likes={SHOWCASE.map((x) => x.name)} days={await retention()} first={{ like: s?.name ?? "", kind: s?.kind === "플러그인" ? "기능 하나" : "홈페이지", field: s?.slug === "cafe" ? "카페·음식점" : s?.slug === "portfolio" ? "포트폴리오" : s?.slug === "saas" ? "SaaS·앱 소개" : "" }} />
    </>
  );
}
