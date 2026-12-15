"use client";
import { useState, useTransition } from "react";
import { deleteAsset, importAssets, saveAsset, type AssetInput } from "@/app/actions";
import { ConfirmDelete, Field, guard, Picks } from "@/components/forms";
import { LightCell } from "@/components/ui";
import { recordAssetLicense, type Asset, type AssetKind } from "@/lib/core";
import { supabaseBrowser } from "@/lib/supabase/client";
import { assetErrors, fileError, FILE_TYPES, type AssetText } from "@/lib/validate";

const KINDS = ["글꼴", "이미지", "아이콘"] as const;
const BUCKET = "bench-evidence";
const LICENSES = [
  { value: "OFL", label: "OFL (무료 글꼴에 흔함)" }, { value: "CC0", label: "CC0 (조건 없이 사용)" }, { value: "CC BY 4.0", label: "CC BY 4.0 (출처 표시)" },
  { value: "MIT", label: "MIT (무료 아이콘에 흔함)" }, { value: "Apache 2.0", label: "Apache 2.0" },
  { value: "직접 제작", label: "직접 제작" }, { value: "직접 촬영", label: "직접 촬영" }, { value: "유료 구매", label: "유료 구매" }, { value: "기타", label: "기타 (출처 칸에 적기)" },
];

function AssetForm({ itemId, userId, asset, close }: { itemId: string; userId: string; asset?: Asset; close: (saved?: string) => void }) {
  const [t, setT] = useState<AssetText>({ name: asset?.name ?? "", qty: String(asset?.qty ?? 1), license: asset?.license ?? "", evidence: asset?.evidence ?? "", expiresAt: asset?.expiresAt ?? "" });
  const [kind, setKind] = useState<AssetKind>(asset?.kind ?? "글꼴");
  const [commercial, setC] = useState(asset?.commercial ?? false);
  const [redistribute, setR] = useState(asset?.redistribute ?? false);
  const [file, setFile] = useState<File | null>(null);
  const [drop, setDrop] = useState(false);
  const [errs, setErrs] = useState<ReturnType<typeof assetErrors> & { file?: string }>({});
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const bind = (k: keyof AssetText) => ({
    id: k, value: t[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`,
    onChange: (e: { target: { value: string } }) => { setT({ ...t, [k]: e.target.value }); setErrs({ ...errs, [k]: undefined }); setErr(""); },
  });
  const keeps = !!asset?.fileName && !drop && !file;
  const missing = recordAssetLicense({ id: "", name: t.name, kind, qty: 1, license: t.license, evidence: t.evidence, commercial, redistribute, fileName: file?.name ?? (keeps ? asset?.fileName : undefined) }, "");

  const submit = () => {
    const bad = assetErrors(t);
    setErrs({ ...bad, file: errs.file });
    const first = Object.keys(bad)[0];
    if (first) return document.getElementById(first)?.focus();
    if (errs.file) return;
    start(async () => {
      setErr("");
      let up: AssetInput["file"] = keeps ? "keep" : null;
      const box = supabaseBrowser().storage.from(BUCKET);
      if (file) {
        const path = `${userId}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
        const r = await box.upload(path, file, { contentType: file.type }).catch(() => ({ error: true }));
        if (r.error) return setErr("사본을 올리지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요");
        up = { path, name: file.name };
      }
      const r = await guard(() => saveAsset(itemId, asset?.id ?? null, { ...t, kind, commercial, redistribute, file: up }));
      if (r.ok) return close(`'${t.name.trim()}'을 저장했어요`);
      if (up && up !== "keep") box.remove([up.path]).catch(() => {});
      setErr(r.message);
    });
  };

  return (
    <form noValidate className="card form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h2>{asset ? "자산 고치기" : "자산 기록"}</h2>
      <Picks legend="종류" name="akind" options={KINDS} value={kind} onChange={setKind} />
      <Field id="name" label="자산 이름" err={errs.name}><input autoFocus placeholder="예: 본문 글꼴 Pretendard" {...bind("name")} /></Field>
      <div className="two">
      <Field id="qty" label="개수 (출처가 같으면 한 번에)" err={errs.qty}><input inputMode="numeric" {...bind("qty")} /></Field>
      <Field id="license" label="라이선스 종류" err={errs.license}><select {...bind("license")}>
        <option value="">골라 주세요</option>
        {LICENSES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        {t.license && !LICENSES.some((l) => l.value === t.license) && <option value={t.license}>{t.license}</option>}
      </select></Field>
      </div>
      <fieldset><legend>라이선스 원문을 읽고 확인한 것</legend>
        <label className="tick"><input type="checkbox" checked={commercial} onChange={(e) => setC(e.target.checked)} />상업용으로 써도 됨</label>
        <label className="tick"><input type="checkbox" checked={redistribute} onChange={(e) => setR(e.target.checked)} />템플릿에 넣어 재배포해도 됨</label>
      </fieldset>
      <Field id="evidence" label="출처" hint="내려받은 주소나 구매 내역을 적어 주세요. 사본 파일로 대신해도 돼요." err={errs.evidence}><textarea rows={2} {...bind("evidence")} /></Field>
      <Field id="file" label="사본 파일 (PDF·사진, 5MB까지)" err={errs.file}>
        {keeps && <p className="pair"><span>{asset?.fileName}</span><button type="button" className="link" onClick={() => setDrop(true)}>빼기</button></p>}
        <input id="file" type="file" accept={Object.keys(FILE_TYPES).join(",")} aria-describedby="file-err" onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          const bad = f ? fileError(f) : null;
          setFile(bad ? null : f); setErrs({ ...errs, file: bad ?? undefined });
        }} />
      </Field>
      <Field id="expiresAt" label="라이선스 기한 (없으면 비워 두기)" err={errs.expiresAt}><input type="date" {...bind("expiresAt")} /></Field>
      {missing.length > 0 && <p className="hintbox">이대로 저장하면 출시가 막혀요. 남은 것: {missing.join(", ")}</p>}
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
      <button type="button" className="btn quiet" disabled={busy} onClick={() => close()}>닫기</button>
    </form>
  );
}

export type Importable = { id: string; name: string; kind: string; license: string; from: string };
function ImportForm({ itemId, list, close }: { itemId: string; list: Importable[]; close: (saved?: string) => void }) {
  const [on, setOn] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await guard(() => importAssets(itemId, on)); if (r.ok) close(`자산 ${on.length}개를 가져왔어요`); else setErr(r.message); }); }}>
      <h2>다른 상품에서 가져오기</h2>
      <ul className="rows">
        {list.map((a) => (
          <li key={a.id}><label className="row check">
            <input type="checkbox" checked={on.includes(a.id)} onChange={(e) => setOn(e.target.checked ? [...on, a.id] : on.filter((x) => x !== a.id))} />
            <span className="row-body"><b>{a.name}</b><span className="meta">{[a.kind, a.license, a.from].filter(Boolean).join(" · ")}</span></span>
          </label></li>
        ))}
      </ul>
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy || !on.length}>{busy ? "가져오는 중…" : on.length ? `${on.length}개 가져오기` : "가져올 자산을 골라 주세요"}</button>
      <button type="button" className="btn quiet" disabled={busy} onClick={() => close()}>닫기</button>
    </form>
  );
}

export function AssetBook({ itemId, userId, assets, importable, today }: { itemId: string; userId: string | null; assets: Asset[]; importable: Importable[]; today: string }) {
  const [mode, setMode] = useState<"" | "new" | "import" | { edit: string }>("");
  const [ok, setOk] = useState("");
  const close = (saved?: string) => { setMode(""); setOk(saved ?? ""); };
  const sorted = [...assets].sort((a, b) => Number(!recordAssetLicense(a, today).length) - Number(!recordAssetLicense(b, today).length));
  return (
    <>
      <p role="status" className={ok ? "okmsg" : "sr"}>{ok}</p>
      {userId && mode !== "new" && mode !== "import" && (
        <div className="actions">
          <button className="btn" onClick={() => { setMode("new"); setOk(""); }}>자산 기록</button>
          {importable.length > 0 && <button className="btn quiet" onClick={() => { setMode("import"); setOk(""); }}>다른 상품에서 가져오기</button>}
        </div>
      )}
      {userId && mode === "new" && <AssetForm itemId={itemId} userId={userId} close={close} />}
      {userId && mode === "import" && <ImportForm itemId={itemId} list={importable} close={close} />}
      {!assets.length && !mode && <p className="after">이 상품에 쓴 글꼴·이미지·아이콘을 하나씩 적어 주세요. 근거가 없는 자산이 있으면 출시 준비가 되지 않아요.</p>}
      <ul className="item-grid">
        {sorted.map((a) => {
          const missing = recordAssetLicense(a, today);
          if (userId && typeof mode === "object" && mode.edit === a.id) return <li key={a.id}><AssetForm itemId={itemId} userId={userId} asset={a} close={close} /></li>;
          return (
            <li key={a.id} className="card">
              <div className="asset-head"><LightCell v={missing.length ? "bad" : "ok"} /><h2>{a.name}{a.qty > 1 && ` ${a.qty}개`}</h2></div>
              <p className="meta">{[a.kind, a.license].filter(Boolean).join(" · ")}</p>
              {a.evidence && <p className="evidence">{/^https?:\/\/\S+$/.test(a.evidence.trim()) ? <a href={a.evidence.trim()} target="_blank" rel="noopener noreferrer">{a.evidence.trim()}</a> : a.evidence}</p>}
              {a.fileName && userId && <p><a className="filelink" href={`/evidence/${a.id}`} target="_blank" rel="noopener">사본 보기: {a.fileName}</a></p>}
              {a.expiresAt && <p className="meta">기한 {a.expiresAt}</p>}
              {missing.length > 0 && <p className="left">남은 것: {missing.join(", ")}</p>}
              {userId && <div className="card-actions">
                <button className="link" aria-label={`${a.name} 고치기`} onClick={() => { setMode({ edit: a.id }); setOk(""); }}>고치기</button>
                <ConfirmDelete what={a.name} warn="이 자산 기록과 사본 파일이 지워져요." run={() => deleteAsset(a.id)} />
              </div>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
