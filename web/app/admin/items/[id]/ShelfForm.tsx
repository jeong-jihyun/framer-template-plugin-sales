"use client";
import { useState, useTransition } from "react";
import { saveShelf } from "@/app/actions";
import { Field, guard } from "@/components/forms";
import { LightCell } from "@/components/ui";
import type { Shelf } from "@/lib/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { FILE_TYPES, shelfErrors, type ShelfText } from "@/lib/validate";

const PICS = Object.entries(FILE_TYPES).filter(([, ext]) => ext !== "pdf");
const SAY = { off: ["todo", "아직 상점에 없어요"], on: ["ok", "상점에 걸려 있어요"], hidden: ["bad", "손님에게 안 보여요"] } as const;
export function ShelfForm({ id, userId, shelf, cover, state, left }: { id: string; userId: string; shelf: Shelf; cover: string | null; state: "off" | "on" | "hidden"; left: string[] }) {
  const [v, setV] = useState<ShelfText>({ summary: shelf.summary, detail: shelf.detail, buyUrl: shelf.buyUrl });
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
      const r = await guard(() => saveShelf(id, { ...v, publish, cover: path }));
      if (r.ok) { setFile(null); setMsg({ ok }); }
      else { setMsg({ err: r.message }); if (path !== "keep") await supabaseBrowser().storage.from("bench-covers").remove([path]).catch(() => {}); }
    });
  };
  const [light, word] = SAY[state];
  return (
    <section className="card form">
      <h2>상점에 걸기</h2>
      <p className="shelf-state"><LightCell v={light} /><b>{word}</b>{state === "on" && <a className="text-link" href={`/t/${id}`} target="_blank" rel="noopener">손님 화면 보기</a>}</p>
      {left.length > 0 && <div className="hintbox"><p>{state === "off" ? "아래를 마치면 걸 수 있어요. 설명은 미리 적어 저장해 두어도 돼요." : "아래를 고쳐 주세요. 권리나 개인정보 문제는 고칠 때까지 상점에서 자동으로 내려가요."}</p><p className="meta">{left.join(" · ")}</p></div>}
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(shelf.published, "저장했어요"); }}>
        <Field id="summary" label="한 줄 소개" err={errs.summary}><input placeholder="예: 메뉴판이 주인공인 카페 홈페이지" {...bind("summary")} /></Field>
        <Field id="detail" label="설명" err={errs.detail}><textarea rows={4} placeholder="누구에게 맞는지, 무엇이 들어 있는지 적어 주세요" {...bind("detail")} /></Field>
        <Field id="buyUrl" label="구매 주소" hint="Framer 마켓플레이스, Lemon Squeezy, Gumroad, Polar, Contra 주소를 넣어요. 비우면 문의 버튼만 보여요." err={errs.buyUrl}><input inputMode="url" autoCapitalize="none" placeholder="https://www.framer.com/marketplace/…" {...bind("buyUrl")} /></Field>
        <Field id="cover" label="대표 그림 (가로 16:10이 좋아요, 3MB까지)" err={errs.cover}>
          {cover && !file && <img className="cover" src={cover} alt="지금 대표 그림" />}
          <input id="cover" type="file" accept={PICS.map(([t]) => t).join(",")} aria-describedby="cover-err" onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            const bad = !f ? undefined : !PICS.some(([t]) => t === f.type) ? "사진(PNG·JPG·WebP) 파일을 골라 주세요" : f.size > 3145728 ? "3MB보다 작은 파일을 골라 주세요" : undefined;
            setFile(bad ? null : f); setErrs({ ...errs, cover: bad }); setMsg({});
          }} />
        </Field>
        <p className="err" role="alert">{msg.err}</p>
        {!shelf.published && left.length === 0 && <button type="button" className="btn" disabled={busy} onClick={() => save(true, "상점에 걸었어요")}>{busy ? "저장 중…" : "저장하고 상점에 걸기"}</button>}
        <button className={`btn${shelf.published || left.length ? "" : " quiet"}`} disabled={busy}>{busy ? "저장 중…" : shelf.published ? "저장" : "설명만 저장"}</button>
        {shelf.published && <button type="button" className="btn quiet" disabled={busy} onClick={() => save(false, "상점에서 내렸어요")}>상점에서 내리기</button>}
        <p role="status" className="meta">{msg.ok}</p>
      </form>
    </section>
  );
}
