"use client";
import Link from "next/link";
import { useState } from "react";
import { LightCell } from "@/components/ui";
import type { Light } from "@/lib/core";

export type Row = { id: string; name: string; about: string; cover: string | null; place: "판매 중" | "견본으로 보임" | "상점에 안 보임" | "심사 중" | "돌려받음"; ready: boolean; assets: number; lights: { rights: Light; check: Light; version: Light } };
const FILTERS: [string, (r: Row) => boolean][] = [["전체", () => true], ["상점에 보임", (r) => r.place === "판매 중" || r.place === "견본으로 보임"], ["준비 안 됨", (r) => !r.ready]];

export function ItemList({ rows, word }: { rows: Row[]; word: string }) {
  const [f, setF] = useState(0);
  const shown = rows.filter(FILTERS[f][1]);
  return (
    <>
      <div className="filters" role="group" aria-label={`${word} 골라 보기`}>
        {FILTERS.map(([name, fn], i) => <button key={name} aria-pressed={f === i} onClick={() => setF(i)}>{name} {rows.filter(fn).length}</button>)}
      </div>
      {!shown.length && <p className="meta">여기에 해당하는 {word}이 없어요.</p>}
      <ul className="item-grid">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/items/${r.id}`} className="card item-card">
              {r.cover && <img className="item-cover" src={r.cover} alt="" width={1280} height={800} loading="lazy" />}
              <b>{r.name}</b>
              <span className="meta">{r.about}</span>
              <span><em className={`chip ${r.place === "판매 중" ? "done" : r.place === "견본으로 보임" || r.place === "심사 중" ? "info" : r.place === "돌려받음" ? "bad" : ""}`}>{r.place}</em></span>
              <span className="lights"><span><LightCell v={r.lights.rights} />권리</span><span><LightCell v={r.lights.check} />점검</span><span><LightCell v={r.lights.version} />버전</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
