"use client";
import Link from "next/link";
import { useState } from "react";
import { LightCell } from "@/components/ui";
import type { Light } from "@/lib/core";

export type Row = { id: string; name: string; kind: string; paid: boolean; ready: boolean; assets: number; lights: { rights: Light; check: Light; version: Light } };
const FILTERS: [string, (r: Row) => boolean][] = [
  ["전체", () => true], ["템플릿", (r) => r.kind === "템플릿"], ["플러그인", (r) => r.kind === "플러그인"], ["준비 안 됨", (r) => !r.ready],
];

export function ItemList({ rows }: { rows: Row[] }) {
  const [f, setF] = useState(0);
  const shown = rows.filter(FILTERS[f][1]);
  return (
    <>
      <div className="filters" role="group" aria-label="상품 골라 보기">
        {FILTERS.map(([name, fn], i) => <button key={name} aria-pressed={f === i} onClick={() => setF(i)}>{name} {rows.filter(fn).length}</button>)}
      </div>
      {!shown.length && <p className="meta">여기에 해당하는 상품이 없어요.</p>}
      <ul className="item-grid">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/items/${r.id}`} className="card item-card">
              <b>{r.name}</b>
              <span className="meta">{r.kind} · {r.paid ? "유료" : "무료"} · {r.ready ? "준비 완료" : "출시 준비 안 됨"}</span>
              <span className="lights"><span><LightCell v={r.lights.rights} />권리</span><span><LightCell v={r.lights.check} />점검</span><span><LightCell v={r.lights.version} />버전</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
