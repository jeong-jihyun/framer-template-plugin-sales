import Link from "next/link";
import { notFound } from "next/navigation";
import { LightCell, PageHead, Progress, SampleNote } from "@/components/ui";
import { judgeReleaseReady, shelfState } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { EditItem } from "./EditItem";
import { ShelfForm } from "./ShelfForm";
import { coverUrl } from "@/lib/store";
import { currentUser } from "@/lib/supabase/server";

export const metadata = { title: "상품 상세" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await loadWorkspace();
  const item = ws.items.find((i) => i.id === id);
  if (!item) notFound();
  const j = judgeReleaseReady(item, ws.today);
  const of = (areas: string[]) => j.reasons.filter((r) => areas.includes(r.area));
  const rows = [
    { name: "권리", v: j.lights.rights, reasons: of(["권리"]), ok: `자산 ${j.assetCount}개 모두 확인했어요` },
    { name: "점검", v: j.lights.check, reasons: of(["점검", "데모"]), ok: "화면·대비·링크·데모를 모두 통과했어요" },
    { name: "버전", v: j.lights.version, reasons: [], ok: item.versions.length ? `최근 버전 ${item.versions[0].number}` : "기록한 버전이 없어요" },
  ];
  return (
    <>
      <PageHead title={item.name} note={j.ready ? "준비 완료" : "출시 준비 안 됨"} back={{ href: "/admin/items", label: "상품 목록" }} />
      {ws.sample && <SampleNote next="/admin/items" />}
      <Progress label="통과한 항목" done={rows.filter((r) => r.v === "ok").length} total={rows.length} />
      <div className="cols">
        <section className="card">
          <h2>출시 상태</h2>
          <ul className="rows">
            {rows.map((r) => (
              <li key={r.name} className="row top">
                <LightCell v={r.v} />
                <div className="row-body"><b>{r.name}</b>{r.reasons.length ? r.reasons.map((x) => <span key={x.text} className="meta">{x.text}</span>) : <span className="meta">{r.ok}</span>}</div>
              </li>
            ))}
          </ul>
          <Link className="btn" href={`/admin/items/${item.id}/assets`}>자산 권리 {j.assetCount ? "보기" : "기록하기"}</Link>
          <Link className="btn gap" href={`/admin/items/${item.id}/check`}>출시 점검 {j.lights.check === "ok" ? "보기" : "하기"}</Link>
          <Link className="btn gap" href={`/admin/items/${item.id}/versions`}>업데이트 {item.versions.length ? "기록 보기" : "기록하기"}</Link>
        </section>
        {ws.sample ? (
          <section className="card">
            <h2>상품 정보</h2>
            <dl>
              <dt>종류</dt><dd>{item.kind}{item.pages ? ` · ${item.pages}페이지` : ""}</dd>
              <dt>가격</dt><dd>{item.paid ? "유료 (마켓플레이스 표시가)" : "무료"}</dd>
              <dt>라이선스</dt><dd>{item.licenseText}</dd>
            </dl>
          </section>
        ) : <EditItem key={item.id} item={item} />}
        {ws.owner && <ShelfForm id={item.id} userId={(await currentUser())!.id} shelf={item.shelf} cover={coverUrl(item.shelf.coverPath)} state={shelfState(item, ws.today)} left={j.reasons.map((r) => r.text)} />}
      </div>
    </>
  );
}
