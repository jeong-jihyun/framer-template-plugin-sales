import Link from "next/link";
import { PageHead } from "@/components/ui";
import { paint } from "@/components/Sketch";
import { PLAYBOOK } from "@/lib/playbook";
export const metadata = { title: "업종별 제작 기준" };
export default function Page() {
  return (
    <>
      <PageHead title="업종별 제작 기준" back={{ href: "/admin/orders", label: "의뢰 목록" }} note={`${PLAYBOOK.length}개 업종`} />
      <p className="gap">손님이 업종을 고르면 이 기준이 시험표와 AI 요청서에 저절로 들어가요.</p>
      <div className="plays after">{PLAYBOOK.map((p) => <Link key={p.slug} className="card play" href={`/admin/playbook/${p.slug}`}>
        <span className="look-face" style={paint(p.looks[0])}><b>{p.looks[0].name}</b><span>{p.screens[0].blocks.find((b) => b.startsWith("bar:"))?.slice(4) ?? "둘러보기"}</span></span>
        <h2>{p.field}</h2><p>{p.goal}</p></Link>)}</div>
    </>
  );
}
