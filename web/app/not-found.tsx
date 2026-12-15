import Link from "next/link";
import { StoreShell } from "@/components/StoreShell";
import { PageHead } from "@/components/ui";
export default function NotFound() {
  return <StoreShell><PageHead title="찾는 화면이 없어요" /><section className="card form"><p>판매가 끝났거나 주소가 바뀌었을 수 있어요.</p><Link className="btn" href="/">상품 보러 가기</Link></section></StoreShell>;
}
