"use client";
import { useState, useTransition } from "react";
import { deleteInquiry, setAnswered } from "@/app/actions";
import { ConfirmDelete, guard } from "@/components/forms";
import type { Inquiry } from "@/lib/core";
import { replyMail } from "@/lib/reply";

type Row = Inquiry & { days: number; due: boolean; title: string };
export function InquiryList({ rows, sample }: { rows: Row[]; sample: boolean }) {
  const [f, setF] = useState<"대기" | "답변함">(rows.some((r) => r.status === "대기") ? "대기" : "답변함");
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const shown = rows.filter((r) => r.status === f);
  return (
    <>
      <div className="filters" role="group" aria-label="문의 골라 보기">{(["대기", "답변함"] as const).map((k) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{k} {rows.filter((r) => r.status === k).length}</button>)}</div>
      <p className="err" role="alert">{err}</p>
      {!shown.length && <p className="meta">{f === "대기" ? "기다리는 문의가 없어요." : "답한 문의가 없어요."}</p>}
      <ul className="item-grid">
        {shown.map((q) => (
          <li key={q.id} className="card inq">
            <div className="asset-head"><h2>{q.title}</h2>{q.status === "대기" && <em className={`chip ${q.due ? "bad" : "info"}`}>{q.days ? `${q.days}일째 대기` : "오늘"}</em>}</div>
            <p className="meta">{[q.topic ?? (q.refund ? "환불" : ""), q.email, q.receivedAt].filter(Boolean).join(" · ")}</p>
            <p className="quote">{q.summary}</p>
            {!sample && <>
              <div className="card-actions">
                {q.status === "대기" && <a className="btn" href={replyMail(q, q.title)}>메일로 답하기</a>}
                <button className="link" disabled={busy} onClick={() => start(async () => { setErr(""); const r = await guard(() => setAnswered(q.id, q.status === "대기")); if (!r.ok) setErr(r.message); })}>{q.status === "대기" ? "답변함으로 표시" : "다시 대기로"}</button>
                <ConfirmDelete what={`${q.title} 문의`} warn="이 문의와 이메일 주소가 지워지고 되돌릴 수 없어요." run={() => deleteInquiry(q.id)} />
              </div>
              {q.deleteOn && <p className="meta gap">{q.deleteOn}에 자동으로 지워져요</p>}
            </>}
          </li>
        ))}
      </ul>
    </>
  );
}
