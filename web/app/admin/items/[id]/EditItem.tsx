"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteItem, saveItem } from "@/app/actions";
import { ConfirmDelete, Field, guard, Picks } from "@/components/forms";
import type { Item } from "@/lib/core";
import { itemErrors, type ItemText } from "@/lib/validate";

const LICENSE = "구매자 1인 · 사이트 무제한 · 템플릿 재판매 금지";

export function EditItem({ item }: { item: Pick<Item, "id" | "name" | "kind" | "paid" | "priceText" | "pages" | "compat" | "licenseText"> }) {
  const router = useRouter();
  const [t, setT] = useState<ItemText>({ name: item.name, priceText: item.priceText, pages: item.pages ? String(item.pages) : "", compat: item.compat, licenseText: item.licenseText });
  const [kind, setKind] = useState<Item["kind"]>(item.kind);
  const [paid, setPaid] = useState(item.paid);
  const [errs, setErrs] = useState<ReturnType<typeof itemErrors>>({});
  const [msg, setMsg] = useState<{ err?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  const set = (k: keyof ItemText) => (e: { target: { value: string } }) => { setT({ ...t, [k]: e.target.value }); setErrs({ ...errs, [k]: undefined }); setMsg({}); };
  const bind = (k: keyof ItemText) => ({ id: k, value: t[k], onChange: set(k), "aria-invalid": !!errs[k], "aria-describedby": `${k}-err` });

  return (
    <section className="card form">
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const bad = itemErrors(t);
        setErrs(bad);
        if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
        start(async () => { const r = await guard(() => saveItem(item.id, { ...t, kind, paid })); setMsg(r.ok ? { ok: "저장했어요" } : { err: r.message }); });
      }}>
        <h2>상품 정보</h2>
        <Field id="name" label="상품 이름" err={errs.name}><input {...bind("name")} /></Field>
        <div className="two">
        <Picks legend="종류" name="kind" options={["템플릿", "플러그인"] as const} value={kind} onChange={(v) => { setKind(v); setMsg({}); }} />
        <Picks legend="가격" name="paid" options={["유료", "무료"] as const} value={paid ? "유료" : "무료"} onChange={(v) => { setPaid(v === "유료"); setMsg({}); }} />
        </div>
        <div className="two">
        {kind === "템플릿"
          ? <Field id="pages" label="페이지 수" err={errs.pages}><input inputMode="numeric" placeholder="예: 6" {...bind("pages")} /></Field>
          : <Field id="compat" label="호환 버전" hint="시험해 본 Framer 버전이나 날짜를 적어 두세요." err={errs.compat}><input placeholder="예: 2026년 12월 Framer에서 확인" {...bind("compat")} /></Field>}
        {paid && <Field id="priceText" label="마켓플레이스 표시 가격" err={errs.priceText}><input placeholder="예: $49" {...bind("priceText")} /></Field>}
        </div>
        <Field id="licenseText" label="구매자 라이선스 문구" hint="구매자가 몇 명, 몇 개 사이트에 쓸 수 있는지 적어 주세요." err={errs.licenseText}>
          <textarea rows={3} {...bind("licenseText")} />
        </Field>
        {!t.licenseText.trim() && <button type="button" className="link" onClick={() => setT({ ...t, licenseText: LICENSE })}>기본 문구 넣기</button>}
        <p className="err" role="alert">{msg.err}</p>
        <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        <p role="status" className="meta">{msg.ok}</p>
      </form>
      <ConfirmDelete what={item.name} warn="자산·사본 파일·버전·판매 기록·이 상품의 문의까지 함께 지워지고 되돌릴 수 없어요." run={() => deleteItem(item.id)} done={() => router.replace("/admin/items")} />
    </section>
  );
}
