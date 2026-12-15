import Link from "next/link";
import { PageHead } from "@/components/ui";
export default function NotFound() {
  return (
    <>
      <PageHead title="찾는 화면이 없어요" />
      <section className="card form narrow"><p>지워졌거나 주소가 바뀌었을 수 있어요.</p><Link className="btn" href="/items">상품 목록 보기</Link></section>
    </>
  );
}
