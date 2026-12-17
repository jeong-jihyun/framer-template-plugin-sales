"use client";
import { useState, useTransition } from "react";
import { saveShelf } from "@/app/actions";
import { submitItem } from "@/app/market";
import { Field, guard, Picks } from "@/components/forms";
import { LightCell } from "@/components/ui";
import type { Item, Shelf } from "@/lib/core";
import { FIELDS } from "@/lib/order";
import { supabaseBrowser } from "@/lib/supabase/client";
import { FILE_TYPES, SELL_AT, sellErrors, type SellAt, type SellText, shelfErrors, type ShelfText } from "@/lib/validate";

const PICS = Object.entries(FILE_TYPES).filter(([, ext]) => ext !== "pdf");
const SAY = { off: ["todo", "아직 상점에 없어요"], sample: ["ok", "견본으로 보이고 있어요. 아직 팔지는 않아요"], on: ["ok", "판매 중이에요"], hidden: ["bad", "손님에게 안 보여요"] } as const;
const MINE = { "심사 중": ["todo", "관리자가 살펴보고 있어요"], 돌려보냄: ["bad", "고칠 것이 있어 돌려받았어요"], "작성 중": ["todo", "아직 심사를 요청하지 않았어요"] } as const;
export function ShelfForm({ id, kind, userId, shelf, cover, state, left, owner, paid }: { owner: boolean; paid: boolean; id: string; kind: Item["kind"]; userId: string; shelf: Shelf; cover: string | null; state: "off" | "on" | "hidden"; left: string[] }) {
  const [v, setV] = useState<ShelfText>({ summary: shelf.summary, detail: shelf.detail, has: shelf.has.join("\n"), note: shelf.note, buyUrl: shelf.buyUrl });
  const [field, setField] = useState(shelf.field), [sample, setSample] = useState(shelf.sample);
  const [at, setAt] = useState<SellAt>(shelf.sellSite ? (shelf.buyUrl ? "둘 다" : "내 사이트") : "Framer"), [sell, setSell] = useState<SellText>({ priceWon: shelf.priceWon ? String(shelf.priceWon) : "", copyUrl: shelf.copyUrl });
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<Partial<Record<keyof ShelfText | keyof SellText | "cover", string>>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, start] = useTransition();
  const bind = (k: keyof ShelfText) => ({ id: k, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrs({}); setMsg({}); } });
  const bindSell = (k: keyof SellText) => ({ id: k, value: sell[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setSell({ ...sell, [k]: e.target.value }); setErrs({}); setMsg({}); } });
  const save = (publish: boolean, ok: string, submit = false) => {
    const bad = { ...shelfErrors(v), ...sellErrors(at, paid, sell), ...(submit && at !== "내 사이트" && !v.buyUrl.trim() ? { buyUrl: "Framer에서 파는 주소를 적어 주세요" } : {}) };
    setErrs(bad); setMsg({});
    if (Object.keys(bad).length) return document.getElementById(Object.keys(bad)[0])?.focus();
    start(async () => {
      let path: string | "keep" = "keep";
      if (file) {
        path = `${userId}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
        const { error } = await supabaseBrowser().storage.from("bench-covers").upload(path, file, { contentType: file.type }).catch(() => ({ error: true }));
        if (error) return setMsg({ err: "그림을 올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요" });
      }
      const r = await guard(() => saveShelf(id, { ...v, ...sell, at, field, sample, publish, cover: path }));
      if (r.ok) { setFile(null); const s = submit ? await guard(() => submitItem(id, true)) : r; setMsg(s.ok ? { ok } : { err: s.message }); }
      else { setMsg({ err: r.message }); if (path !== "keep") await supabaseBrowser().storage.from("bench-covers").remove([path]).catch(() => {}); }
    });
  };
  const [light, word] = owner || state !== "off" ? SAY[state === "off" && shelf.sample ? "sample" : state] : MINE[shelf.review === "심사 중" || shelf.review === "돌려보냄" ? shelf.review : "작성 중"], seen = state === "on" || (state === "off" && shelf.sample);
  const sent = shelf.review === "심사 중" || shelf.review === "승인";
  const pullBack = () => { setMsg({}); start(async () => { const r = await guard(() => submitItem(id, false)); setMsg(r.ok ? { ok: "거뒀어요" } : { err: r.message }); }); };
  return (
    <section className="card form">
      <h2>상점에 보이기</h2>
      <p className="shelf-state"><LightCell v={light} /><b>{word}</b>{seen && <a className="text-link" href={`/t/${shelf.slug ?? id}`} target="_blank" rel="noopener">손님 화면 보기</a>}</p>
      {shelf.review === "돌려보냄" && shelf.reviewNote && <p className="hintbox pre" role="alert">관리자가 적은 까닭: {shelf.reviewNote}</p>}
      {sent && <p className="hintbox">{shelf.review === "승인" ? "이름, 값, 소개, 그림, 주소를 고쳐 저장하면 상점에서 내려가고 다시 심사를 받아야 해요." : "지금 고쳐 저장하면 심사 요청이 풀려요. 다시 요청해 주세요."}</p>}
      {left.length > 0 && <div className="hintbox"><p>{!owner ? "심사를 요청하려면 아래를 마쳐야 해요. 적은 것은 지금도 저장돼요." : state === "off" ? "팔기 시작하려면 아래를 마쳐야 해요. 견본으로 보여 주는 것은 지금도 돼요." : "아래를 고쳐 주세요. 권리나 개인정보 문제는 고칠 때까지 상점에서 자동으로 내려가요."}</p><p className="meta">{left.join(" · ")}</p></div>}
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(shelf.published, "저장했어요"); }}>
        <Field id="summary" label="한 줄 소개" err={errs.summary}><input placeholder="예: 메뉴판이 주인공인 카페 홈페이지" {...bind("summary")} /></Field>
        <Field id="detail" label="설명" err={errs.detail}><textarea rows={4} placeholder="누구에게 맞는지, 무엇이 들어 있는지 적어 주세요" {...bind("detail")} /></Field>
        {kind === "템플릿" && <><div className="field"><label htmlFor="field">업종</label><select id="field" value={field} onChange={(e) => { setField(e.target.value); setMsg({}); }}><option value="">안 정함</option>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select><p className="meta">업종이 같은 추천 묶음이 손님 화면에 함께 나와요.</p></div>
        <Field id="has" label="들어 있는 것" hint="한 줄에 하나씩 적어요." err={errs.has}><textarea rows={5} placeholder={"첫 화면과 가게 그림\n여는 시간표"} {...bind("has")} /></Field>
        <Field id="note" label="알아 둘 점" err={errs.note}><textarea rows={2} {...bind("note")} /></Field></>}
        <Picks legend="파는 곳" name="at" options={SELL_AT} value={at} onChange={(x) => { setAt(x); setErrs({}); setMsg({}); }} />
        {at !== "Framer" && <>{paid ? <Field id="priceWon" label="이 사이트에서 파는 값 (원)" err={errs.priceWon}><input inputMode="numeric" placeholder="예: 39000" {...bindSell("priceWon")} /></Field> : <p className="meta">기본 정보에서 무료로 골라 0원이에요.</p>}
        <Field id="copyUrl" label="산 사람에게 줄 Framer 복사 링크" hint={kind === "템플릿" ? "Framer 프로젝트 왼쪽 위 메뉴에서 File → Copy Remix Link를 눌러 복사해요. 사기 전에는 아무에게도 보이지 않아요." : "Framer의 Assets에서 부품을 오른쪽 클릭하고 Copy URL을 눌러 복사해요. 사기 전에는 아무에게도 보이지 않아요."} err={errs.copyUrl}><input inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="https://framer.com/…" {...bindSell("copyUrl")} /></Field></>}
        {at !== "내 사이트" && <Field id="buyUrl" label="Framer 구매 주소" hint={`Framer 마켓플레이스, Lemon Squeezy, Gumroad, Polar, Contra 주소를 넣어요. ${owner ? "비우면 문의 버튼만 보여요." : "내 Framer 계정으로 먼저 올린 뒤 그 주소를 적어요."}`} err={errs.buyUrl}><input inputMode="url" autoCapitalize="none" placeholder="https://www.framer.com/marketplace/…" {...bind("buyUrl")} /></Field>}
        <Field id="cover" label="대표 그림 (가로 16:10이 좋아요, 3MB까지)" err={errs.cover}>
          {cover && !file && <img className="cover" src={cover} alt="지금 대표 그림" />}
          <input id="cover" type="file" accept={PICS.map(([t]) => t).join(",")} aria-describedby="cover-err" onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            const bad = !f ? undefined : !PICS.some(([t]) => t === f.type) ? "사진(PNG·JPG·WebP) 파일을 골라 주세요" : f.size > 3145728 ? "3MB보다 작은 파일을 골라 주세요" : undefined;
            setFile(bad ? null : f); setErrs({ ...errs, cover: bad }); setMsg({});
          }} />
        </Field>
        {owner && kind === "템플릿" && !shelf.published && <label className="tick wide"><input type="checkbox" checked={sample} onChange={(e) => { setSample(e.target.checked); setMsg({}); }} />견본으로 상점에 보이기</label>}
        <p className="err" role="alert">{msg.err}</p>
        {!owner && !sent && left.length === 0 && <button type="button" className="btn" disabled={busy} onClick={() => save(false, "심사를 요청했어요", true)}>{busy ? "보내는 중…" : "저장하고 심사 요청하기"}</button>}
        {owner && !shelf.published && left.length === 0 && <button type="button" className="btn" disabled={busy} onClick={() => save(true, "판매를 시작했어요")}>{busy ? "저장 중…" : "저장하고 판매 시작하기"}</button>}
        <button className={`btn${shelf.published || left.length ? "" : " quiet"}`} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        {sent && <button type="button" className="btn quiet" disabled={busy} onClick={pullBack}>{shelf.review === "승인" ? "상점에서 내리기" : "심사 요청 거두기"}</button>}
        {shelf.published && <button type="button" className="btn quiet" disabled={busy} onClick={() => save(false, "판매를 멈췄어요")}>판매 멈추기</button>}
        <p role="status" className="meta">{msg.ok}</p>
      </form>
    </section>
  );
}
