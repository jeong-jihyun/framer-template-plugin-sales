"use client";
import { PageHead } from "@/components/ui";
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  return (
    <>
      <PageHead title="불러오지 못했어요" />
      <section className="card form narrow">
        <p>저장된 내용은 그대로 있어요. 인터넷 연결을 확인하고 다시 불러와 주세요.</p>
        <button className="btn" onClick={() => window.location.reload()}>다시 불러오기</button>
        {error.digest && <p className="meta">오류 번호 {error.digest}</p>}
      </section>
    </>
  );
}
