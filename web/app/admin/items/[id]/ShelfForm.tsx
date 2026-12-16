"use client";
import { useState, useTransition } from "react";
import { saveShelf } from "@/app/actions";
import { Field, guard } from "@/components/forms";
import { LightCell } from "@/components/ui";
import type { Item, Shelf } from "@/lib/core";
import { FIELDS } from "@/lib/order";
import { supabaseBrowser } from "@/lib/supabase/client";
import { FILE_TYPES, shelfErrors, type ShelfText } from "@/lib/validate";

const PICS = Object.entries(FILE_TYPES).filter(([, ext]) => ext !== "pdf");
const SAY = { off: ["todo", "아직 상점에 없어요"], sample: ["ok", "견본으로 보이고 있어요. 아직 팔지는 않아요"], on: ["ok", "판매 중이에요"], hidden: ["bad", "손님에게 안 보여요"] } as const;
export function ShelfForm({ id, kind, userId, shelf, cover, state, left }: { id: string; kind: Item["kind"]; userId: string; shelf: Shelf; cover: string | null; state: "off" | "on" | "hidden"; left: string[] }) {
  const [v, setV] = useState<ShelfText>({ summary: shelf.summary, detail: shelf.detail, has: shelf.has.join("\n"), note: shelf.note, buyUrl: shelf.buyUrl });
  const [field, setField] = useState(shelf.field), [sample, setSample] = useState(shelf.sample);
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<Partial<Record<keyof ShelfText | "cover", string>>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, start] = useTransition();
  const bind = (k: keyof ShelfText) => ({ id: k, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrs({}); setMsg({}); } });
  const save = (publish: boolean, ok: string) => {
    const bad = shelfErrors(v);
    setErrs(bad); setMsg({});
    if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
    start(async () => {
      let path: string | "keep" = "keep";
      if (file) {
        path = `${userId}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
        const { error } = await supabaseBrowser().storage.from("bench-covers").upload(path, file, { contentType: file.type }).catch(() => ({ error: true }));
        if (error) return setMsg({ err: "그림을 올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요" });
      }
      const r = await guard(() => saveShelf(id, { ...v, field, sample, publish, cover: path }));
      if (r.ok) { setFile(null); setMsg({ ok }); }
      else { setMsg({ err: r.message }); if (path !== "keep") await supabaseBrowser().storage.from("bench-covers").remove([path]).catch(() => {}); }
    });
  };
  const [light, word] = SAY[state === "off" && shelf.sample ? "sample" : state], seen = state === "on" || (state === "off" && shelf.sample);
  return (
    <section className="card form">
      <h2>상점에 보이기</h2>
      <p className="shelf-state"><LightCell v={light} /><b>{word}</b>{seen && <a className="text-link" href={`/t/${shelf.slug ?? id}`} target="_blank" rel="noopener">손님 화면 보기</a>}</p>
      {left.length > 0 && <div className="hintbox"><p>{state === "off" ? "팔기 시작하려면 아래를 마쳐야 해요. 견본으로 보여 주는 것은 지금도 돼요." : "아래를 고쳐 주세요. 권리나 개인정보 문제는 고칠 때까지 상점에서 자동으로 내려가요."}</p><p className="meta">{left.join(" · ")}</p></div>}
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(shelf.published, "저장했어요"); }}>
        <Field id="summary" label="한 줄 소개" err={errs.summary}><input placeholder="예: 메뉴판이 주인공인 카페 홈페이지" {...bind("summary")} /></Field>
        <Field id="detail" label="설명" err={errs.detail}><textarea rows={4} placeholder="누구에게 맞는지, 무엇이 들어 있는지 적어 주세요" {...bind("detail")} /></Field>
        {kind === "템플릿" && <><div className="field"><label htmlFor="field">업종</label><select id="field" value={field} onChange={(e) => { setField(e.target.value); setMsg({}); }}><option value="">안 정함</option>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select><p className="meta">업종이 같은 추천 묶음이 손님 화면에 함께 나와요.</p></div>
        <Field id="has" label="들어 있는 것" hint="한 줄에 하나씩 적어요." err={errs.has}><textarea rows={5} placeholder={"첫 화면과 가게 그림\n여는 시간표"} {...bind("has")} /></Field>
        <Field id="note" label="알아 둘 점" err={errs.note}><textarea rows={2} {...bind("note")} /></Field></>}
        <Field id="buyUrl" label="구매 주소" hint="Framer 마켓플레이스, Lemon Squeezy, Gumroad, Polar, Contra 주소를 넣어요. 비우면 문의 버튼만 보여요." err={errs.buyUrl}><input inputMode="url" autoCapitalize="none" placeholder="https://www.framer.com/marketplace/…" {...bind("buyUrl")} /></Field>
        <Field id="cover" label="대표 그림 (가로 16:10이 좋아요, 3MB까지)" err={errs.cover}>
          {cover && !file && <img className="cover" src={cover} alt="지금 대표 그림" />}
          <input id="cover" type="file" accept={PICS.map(([t]) => t).join(",")} aria-describedby="cover-err" onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            const bad = !f ? undefined : !PICS.some(([t]) => t === f.type) ? "사진(PNG·JPG·WebP) 파일을 골라 주세요" : f.size > 3145728 ? "3MB보다 작은 파일을 골라 주세요" : undefined;
            setFile(bad ? null : f); setErrs({ ...errs, cover: bad }); setMsg({});
          }} />
        </Field>
        {kind === "템플릿" && !shelf.published && <label className="tick wide"><input type="checkbox" checked={sample} onChange={(e) => { setSample(e.target.checked); setMsg({}); }} />견본으로 상점에 보이기</label>}
        <p className="err" role="alert">{msg.err}</p>
        {!shelf.published && left.length === 0 && <button type="button" className="btn" disabled={busy} onClick={() => save(true, "판매를 시작했어요")}>{busy ? "저장 중…" : "저장하고 판매 시작하기"}</button>}
        <button className={`btn${shelf.published || left.length ? "" : " quiet"}`} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        {shelf.published && <button type="button" className="btn quiet" disabled={busy} onClick={() => save(false, "판매를 멈췄어요")}>판매 멈추기</button>}
        <p role="status" className="meta">{msg.ok}</p>
      </form>
    </section>
  );
}
