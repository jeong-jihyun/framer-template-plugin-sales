"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { dropDemo, runScan, saveConfirm, saveContrast, saveScreens } from "@/app/actions";
import { Field, guard } from "@/components/forms";
import { Icon } from "@/components/icons";
import { LightCell } from "@/components/ui";
import { measureTextContrast, type ContrastSample, type DemoConfirm, type Light, type ScreenKey, type ScreenState } from "@/lib/core";
import type { Scan } from "@/lib/scan";
import { cleanHex, contrastErrors, HEX, type ContrastText } from "@/lib/validate";

const Head = ({ light, children }: { light: Light; children: React.ReactNode }) => <div className="check-head"><LightCell v={light} /><h2>{children}</h2></div>;
const at = (p: string) => (p === "/" ? "첫 페이지" : `${p} 쪽`);
const when = (iso: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function LinkCheck({ id, url, scan, confirm, plugin, light }: { id: string; url: string; scan: Scan | null; confirm: DemoConfirm; plugin: boolean; light: Light | null }) {
  const [v, setV] = useState(url);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <section className="card form">
      <form noValidate onSubmit={(e) => { e.preventDefault(); setErr(""); start(async () => { const r = await guard(() => runScan(id, v)); if (!r.ok) setErr(r.message); }); }}>
        {light ? <Head light={light}>데모 자동 검사</Head> : <><h2>데모 자동 검사</h2><p className="meta">플러그인은 구경용 페이지가 없으면 건너뛰어도 돼요. 있으면 주소를 넣어 검사해 주세요.</p></>}
        <Field id="demo" label="데모 주소" hint="Framer에 게시한 구경용 페이지 주소예요. 깨진 링크, 빈 버튼, 개인정보를 찾아요." err={err}>
          <input id="demo" type="url" inputMode="url" autoCapitalize="none" placeholder="my-shop.framer.website" value={v} onChange={(e) => { setV(e.target.value); setErr(""); }} aria-invalid={!!err} aria-describedby="demo-err" />
        </Field>
        <button className="btn" disabled={busy}>{busy ? "페이지를 읽는 중… (최대 40초)" : scan ? "다시 검사" : "검사하기"}</button>
        {plugin && url && <button type="button" className="btn quiet" disabled={busy} onClick={() => start(async () => { const r = await guard(() => dropDemo(id)); if (!r.ok) setErr(r.message); })}>데모 없이 진행</button>}
      </form>
      {scan && <div>
        <p className="meta" role="status">{when(scan.at)}에 {scan.pages.length}쪽을 읽었어요.{scan.more && " 30쪽이 넘는 부분은 읽지 않았어요."}</p>
        <ul className="found">
          {scan.broken.map((b) => <li key={`b${b.page}${b.to}`}><LightCell v="bad" /><span>{at(b.page)}의 링크가 없는 페이지로 가요: {b.to}</span></li>)}
          {scan.empty.map((b) => <li key={`e${b.page}${b.text}`}><LightCell v="bad" /><span>{at(b.page)}의 &lsquo;{b.text}&rsquo;에 연결된 곳이 없어요</span></li>)}
          {scan.unknown.map((u) => <li key={`u${u}`}><LightCell v="todo" /><span>{at(u)}을(를) 읽지 못했어요. 잠시 후 다시 검사해 주세요</span></li>)}
          {!scan.broken.length && !scan.empty.length && !scan.unknown.length && !scan.plain.length && <li><LightCell v="ok" /><span>깨진 링크와 빈 버튼이 없어요</span></li>}
        </ul>
        {scan.plain.length > 0 && <div className="found gap">
          <p>연결된 곳이 없는 항목이에요. 눌러야 하는 버튼이 섞여 있으면 Framer에서 링크를 걸고 다시 검사해 주세요.</p>
          <p className="meta">{scan.plain.map((p) => p.text).join(" · ")}</p>
          <label className="tick"><input type="checkbox" disabled={busy} checked={!!confirm.plain} onChange={(e) => { const on = e.target.checked; setErr(""); start(async () => { const r = await guard(() => saveConfirm(id, { ...confirm, plain: on })); if (!r.ok) setErr(r.message); }); }} />모두 보기용 글자이고 버튼이 아니에요</label>
        </div>}
        {scan.external > 0 && <p className="meta gap">다른 사이트로 가는 링크 {scan.external}개는 직접 눌러 확인해 주세요.</p>}
      </div>}
    </section>
  );
}

const ASK: [keyof DemoConfirm, string][] = [["name", "사람 이름은 모두 지어낸 것이에요"], ["photo", "얼굴 사진이 없거나 사용 허락을 받았어요"], ["brand", "실제 회사 이름이나 상표가 없어요"]];
export function DemoCheck({ id, scan, confirm, light }: { id: string; scan: Scan | null; confirm: DemoConfirm; light: Light }) {
  const [c, setC] = useState(confirm);
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  const set = (k: keyof DemoConfirm, on: boolean) => {
    const next = { ...c, plain: confirm.plain, [k]: on };
    setC(next); setErr("");
    start(async () => { const r = await guard(() => saveConfirm(id, next)); if (!r.ok) { setC((now) => ({ ...now, [k]: !on })); setErr(r.message); } });
  };
  return (
    <section className="card form">
      <Head light={light}>데모 내용</Head>
      {!scan ? <p className="hintbox">아래 세 가지는 지금 체크해도 저장돼요. 다만 위의 데모 자동 검사까지 마쳐야 이 점검이 통과돼요.</p> : scan.personal.length > 0 ? (
        <div>
          <p className="hintbox">템플릿에는 개인정보를 넣을 수 없어요. Framer에서 아래 내용을 지우고 다시 게시한 뒤, 다시 검사해 주세요.</p>
          <ul className="found gap">{scan.personal.map((p) => <li key={p.page + p.kind + p.masked}><LightCell v="bad" /><span>{at(p.page)}에 {p.kind}: {p.masked}</span></li>)}</ul>
        </div>
      ) : <ul className="found"><li><LightCell v={scan.unknown.length ? "todo" : "ok"} /><span>읽은 페이지에서 전화번호·이메일·주민등록번호를 찾지 못했어요</span></li></ul>}
      <fieldset><legend>자동으로 알 수 없어 직접 확인하는 것</legend>
        {ASK.map(([k, text]) => <label key={k} className="tick wide"><input type="checkbox" checked={!!c[k]} onChange={(e) => set(k, e.target.checked)} />{text}</label>)}
      </fieldset>
      <p className="err" role="alert">{err}</p>
      <p className="meta">연락처 예시가 필요하면 010-0000-0000과 hello@example.com을 써 주세요.</p>
    </section>
  );
}

const SIZE: Record<ScreenKey, { name: string; w: number; h: number }> = { desktop: { name: "데스크톱", w: 1200, h: 800 }, tablet: { name: "태블릿", w: 810, h: 1000 }, mobile: { name: "모바일", w: 390, h: 760 } };
const KEYS = Object.keys(SIZE) as ScreenKey[];
export function ScreenCheck({ id, url, embeddable, screens, light }: { id: string; url: string; embeddable: boolean; screens: Record<ScreenKey, ScreenState>; light: Light }) {
  const [s, setS] = useState(screens);
  const [view, setView] = useState<ScreenKey>(KEYS.find((k) => screens[k] !== "ok") ?? "desktop");
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setRoom(e.contentRect.width));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const { w, h, name } = SIZE[view];
  const scale = Math.min(1, room / w);
  const mark = (v: ScreenState) => {
    const before = s, next = { ...s, [view]: v };
    setS(next); setErr("");
    start(async () => {
      const r = await guard(() => saveScreens(id, next));
      if (!r.ok) { setS(before); return setErr(r.message); }
      const rest = KEYS.find((k) => next[k] === "unchecked");
      if (v === "ok" && rest) setView(rest);
    });
  };
  return (
    <section className="card form">
      <Head light={light}>세 화면 확인</Head>
      {!url ? <p className="meta">데모 자동 검사를 하면 여기서 세 가지 폭으로 볼 수 있어요.</p> : <>
        <div className="seg" role="group" aria-label="볼 화면">
          {KEYS.map((k) => <button type="button" key={k} aria-pressed={view === k} onClick={() => setView(k)}><LightCell v={s[k] === "ok" ? "ok" : s[k] === "broken" ? "bad" : "todo"} />{SIZE[k].name}</button>)}
        </div>
        <div ref={box}>
          {!embeddable ? <p className="meta">이 데모는 여기에 띄울 수 없어요. 새 창에서 확인해 주세요.</p> : room > 0 && (
            <div className="frame" style={{ width: w * scale, height: h * scale }}>
              <iframe key={view} src={url} title={`${name} 미리보기`} loading="lazy" sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" style={{ width: w, height: h, transform: `scale(${scale})` }} />
            </div>
          )}
        </div>
        <a className="btn quiet" href={url} target="_blank" rel="noopener noreferrer">새 창에서 열기<Icon name="out" size={18} /></a>
        <p>{name} 화면({w}px)에서 글자나 그림이 잘리거나 겹치지 않나요?</p>
        <div className="pairs">
          <button type="button" className={`btn quiet${s[view] === "ok" ? " on" : ""}`} aria-pressed={s[view] === "ok"} disabled={busy} onClick={() => mark("ok")}>괜찮아요</button>
          <button type="button" className={`btn quiet${s[view] === "broken" ? " on no" : ""}`} aria-pressed={s[view] === "broken"} disabled={busy} onClick={() => mark("broken")}>깨져 보여요</button>
        </div>
        <p className="err" role="alert">{err}</p>
      </>}
    </section>
  );
}

function ColorField({ id, label, value, err, set }: { id: string; label: string; value: string; err?: string; set: (v: string) => void }) {
  const hex = cleanHex(value);
  return (
    <Field id={id} label={label} err={err}>
      <div className="color">
        <input type="color" aria-label={`${label} 고르기`} value={HEX.test(hex) ? hex.toLowerCase() : "#ffffff"} onChange={(e) => set(e.target.value.toUpperCase())} />
        <input id={id} autoCapitalize="characters" value={value} onChange={(e) => set(e.target.value)} aria-invalid={!!err} aria-describedby={`${id}-err`} />
      </div>
    </Field>
  );
}

export function ContrastCheck({ id, list, light }: { id: string; list: ContrastSample[]; light: Light }) {
  const empty: ContrastText = { name: "", fg: "#24281C", bg: "#FFFFFF" };
  const [t, setT] = useState(empty);
  const [large, setLarge] = useState(false);
  const [errs, setErrs] = useState<ReturnType<typeof contrastErrors>>({});
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const save = (next: ContrastSample[], done?: () => void) => start(async () => { setErr(""); const r = await guard(() => saveContrast(id, next)); if (r.ok) done?.(); else setErr(r.message); });
  const set = (k: keyof ContrastText) => (v: string) => { setT({ ...t, [k]: v }); setErrs({ ...errs, [k]: undefined }); };
  const colors = { fg: cleanHex(t.fg), bg: cleanHex(t.bg) };
  const now = HEX.test(colors.fg) && HEX.test(colors.bg) ? measureTextContrast([{ name: "", ...colors, large }])[0] : null;
  return (
    <section className="card form">
      <Head light={light}>글자 대비</Head>
      <p className="meta">글자색과 바탕색이 비슷하면 읽기 어려워요. Framer에서 쓴 색을 적으면 바로 계산해요.</p>
      {list.length > 0 && <ul className="rows">
        {measureTextContrast(list).map((c, i) => (
          <li key={i} className="row">
            <span className="swatch" style={{ color: c.fg, background: c.bg }} aria-hidden="true">가나</span>
            <span className="row-body"><b>{c.name}</b><span className={c.pass ? "meta" : "left"}>{c.ratio.toFixed(1)} · {c.pass ? "통과" : `${c.need.toFixed(1)} 이상으로 맞춰 주세요`}</span></span>
            <button type="button" className="link" disabled={busy} aria-label={`${c.name} 빼기`} onClick={() => save(list.filter((_, n) => n !== i))}>빼기</button>
          </li>
        ))}
      </ul>}
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const bad = contrastErrors(t);
        setErrs(bad);
        if (!Object.keys(bad).length) save([...list, { name: t.name.trim(), ...colors, large }], () => { setT(empty); setLarge(false); });
      }}>
        <Field id="cname" label="어떤 글자인가요" err={errs.name}><input id="cname" placeholder="예: 구매 버튼" value={t.name} onChange={(e) => set("name")(e.target.value)} aria-invalid={!!errs.name} aria-describedby="cname-err" /></Field>
        <div className="two"><ColorField id="fg" label="글자색" value={t.fg} err={errs.fg} set={set("fg")} /><ColorField id="bg" label="바탕색" value={t.bg} err={errs.bg} set={set("bg")} /></div>
        <label className="tick"><input type="checkbox" checked={large} onChange={(e) => setLarge(e.target.checked)} />큰 글자예요 (24px 이상, 굵으면 19px 이상)</label>
        {now && <div className="check-head" aria-live="polite"><span className="swatch" style={{ color: now.fg, background: now.bg }} aria-hidden="true">가나</span><span className={now.pass ? "" : "left"}>대비 {now.ratio.toFixed(1)} · {now.pass ? "통과" : `${now.need.toFixed(1)} 이상이어야 해요`}</span></div>}
        <p className="err" role="alert">{err}</p>
        <button className="btn" disabled={busy}>{busy ? "저장 중…" : "추가"}</button>
      </form>
    </section>
  );
}
