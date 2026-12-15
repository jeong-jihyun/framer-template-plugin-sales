import type { Light } from "@/lib/core";
import { Icon } from "./icons";

const WORD: Record<Light, string> = { ok: "통과", bad: "막힘", todo: "할 일" };
/** 권리 → 점검 → 버전 세 칸 신호등. 색과 함께 글자·모양으로도 구분한다. */
export function Lights({ lights }: { lights: { rights: Light; check: Light; version: Light } }) {
  const cells = [["권리", lights.rights], ["점검", lights.check], ["버전", lights.version]] as const;
  return (
    <ul className="lights">
      {cells.map(([name, v]) => (
        <li key={name} className={`light ${v}`}><Icon name={v} size={16} /><span>{name}</span><span className="sr">{WORD[v]}</span></li>
      ))}
    </ul>
  );
}

export function ComingSoon({ title, stage, points }: { title: string; stage: number; points: string[] }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <section className="card soon">
        <p className="chip">{stage}단계에서 열려요</p>
        <h2>이 화면에서 할 일</h2>
        <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </>
  );
}
