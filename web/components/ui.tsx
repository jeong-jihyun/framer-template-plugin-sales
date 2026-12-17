import Link from "next/link";
import type { Light } from "@/lib/core";
import { Icon } from "./icons";

const WORD: Record<Light, string> = { ok: "통과", bad: "막힘", todo: "할 일" };
/** 신호등 한 칸. 색·모양·읽어 주는 글자로 함께 구분한다. */
export function LightCell({ v }: { v: Light }) {
  return <span className={`light ${v}`} title={WORD[v]}><Icon name={v} size={16} /><span className="sr">{WORD[v]}</span></span>;
}

/** 모든 화면이 함께 쓰는 짙은 머리 영역 */
export function PageHead({ title, note, back, children }: { title: string; note?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <header className="head">
      {back && <Link className="back" href={back.href}><Icon name="back" size={18} /><span>{back.label}</span></Link>}
      <div className="head-row"><h1>{title}</h1>{note && <p>{note}</p>}</div>
      {children}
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
