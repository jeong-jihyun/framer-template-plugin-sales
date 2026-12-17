import { StoreShell } from "@/components/StoreShell";
import { whoami } from "@/lib/maker";
/** 주인인지 확인하지 못해도 상점은 그대로 열린다. 관리 버튼만 빠진다. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const own = await whoami().then((w) => w.owner, () => false);
  return <StoreShell own={own}>{children}</StoreShell>;
}
