import { redirect } from "next/navigation";
import { PageHead } from "@/components/ui";
import { loadWorkspace } from "@/lib/data";
import { ImportForm } from "./ImportForm";

export const metadata = { title: "판매 내역 올리기" };
export default async function Page() {
  const ws = await loadWorkspace();
  if (ws.sample) redirect("/login?next=/admin/sales/import");
  return (
    <>
      <PageHead title="판매 내역 올리기" back={{ href: "/admin/sales", label: "수익" }} />
      <ImportForm items={ws.items.map((i) => ({ id: i.id, name: i.name }))} />
    </>
  );
}
