import Link from "next/link";
import type { Light } from "@/lib/core";
import { Icon } from "./icons";

const WORD: Record<Light, string> = { ok: "통과", bad: "막힘", todo: "할 일" };
/** 신호등 한 칸. 색·모양·읽어 주는 글자로 함께 구분한다. */
export function LightCell({ v }: { v: Light }) {
  return <span className={`light ${v}`} title={WORD[v]}><Icon name={v} size={16} /><span className="sr">{WORD[v]}</span></span>;
}

/** 모든 화면이 함께 쓰는 노란 머리 영역 */
export function PageHead({ title, note, back, children }: { title: string; note?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <header className="head">
      {back && <Link className="back" href={back.href}><Icon name="back" size={18} /><span>{back.label}</span></Link>}
      <div className="head-row"><h1>{title}</h1>{note && <p>{note}</p>}</div>
      {children}
      <svg className="wave" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true">
        <path className="wave-back" d="M-180 0V60C-49 60 49 38 180 38C311 38 409 60 540 60C671 60 769 38 900 38C1031 38 1129 60 1260 60C1391 60 1489 38 1620 38V0Z" />
        <path d="M0 0V6C131 6 229 28 360 28C491 28 589 6 720 6C851 6 949 28 1080 28C1211 28 1309 6 1440 6V0Z" />
      </svg>
    </header>
  );
}

/** 화면마다 하나씩 두는 연두 요약: 몇 개 중 몇 개가 끝났는지 */
export function Progress({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <section className="card lime">
      <p className="goal"><b>{label}</b><strong>{done}<small>/{total}</small></strong></p>
      <div className="bar" role="img" aria-label={`${total}개 중 ${done}개`}><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
    </section>
  );
}

export function SampleNote({ next }: { next: string }) {
  return (
    <section className="card sample">
      <p>지금은 예시 화면이에요. 로그인하면 내 상품을 기록하고 폰과 PC에서 함께 볼 수 있어요.</p>
      <Link className="btn" href={`/login?next=${encodeURIComponent(next)}`}>로그인</Link>
    </section>
  );
}

export function ComingSoon({ title, stage, points }: { title: string; stage: number; points: string[] }) {
  return (
    <>
      <PageHead title={title} note={`${stage}단계에서 열려요`} />
      <section className="card soon">
        <h2>이 화면에서 할 일</h2>
        <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </>
  );
}
