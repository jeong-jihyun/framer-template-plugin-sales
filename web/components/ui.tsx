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
    </header>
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
