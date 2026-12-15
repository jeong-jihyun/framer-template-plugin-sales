"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { importSales, type ImportResult } from "@/app/actions";
import { Field, Picks } from "@/components/forms";
import { decodeFile, guessColumns, guessDateOrder, importSalesExport, parseCsv, type Columns, type DateOrder } from "@/lib/salesfile";

const MARKETS = ["Framer", "Gumroad", "Lemon Squeezy", "기타"];
const same = (a: string, b: string) => a.replace(/\s/g, "").toLowerCase() === b.replace(/\s/g, "").toLowerCase();
type Sheet = { name: string; headers: string[]; rows: string[][] };

export function ImportForm({ items }: { items: { id: string; name: string }[] }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [market, setMarket] = useState("Framer");
  const [col, setCol] = useState<Columns>({ order: -1, item: -1, date: -1, refund: -1 });
  const [match, setMatch] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<DateOrder>("mdy");
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Extract<ImportResult, { ok: true }> | null>(null);
  const [busy, start] = useTransition();

  const names = useMemo(() => (sheet && col.item >= 0 ? [...new Set(sheet.rows.map((r) => r[col.item] ?? "").filter(Boolean))] : []), [sheet, col.item]);
  const dates = useMemo(() => (sheet && col.date >= 0 ? guessDateOrder(sheet.rows.map((r) => r[col.date] ?? "")) : null), [sheet, col.date]);
  const picked = useMemo(() => Object.fromEntries(names.map((n) => [n, match[n] ?? items.find((i) => same(i.name, n))?.id ?? ""])), [names, match, items]);
  const built = useMemo(() => (sheet && col.item >= 0 && col.date >= 0 ? importSalesExport(sheet.rows, col, picked, dates?.unsure ? order : dates?.order ?? "mdy") : null), [sheet, col, picked, dates, order]);

  async function open(f: File | undefined) {
    setErr(""); setDone(null); setSheet(null); setMatch({});
    if (!f) return;
    if (/\.(xlsx?|numbers)$/i.test(f.name)) return setErr("엑셀 파일은 바로 읽을 수 없어요. 엑셀에서 '다른 이름으로 저장'을 눌러 CSV로 바꿔 올려 주세요");
    if (f.size > 5 * 1024 * 1024) return setErr("5MB보다 작은 파일을 올려 주세요");
    try {
      const { headers, rows } = parseCsv(decodeFile(await f.arrayBuffer()));
      if (headers.length < 2 || !rows.length) return setErr("마켓플레이스에서 내려받은 CSV 파일을 올려 주세요");
      setCol(guessColumns(headers)); setSheet({ name: f.name, headers, rows });
    } catch { setErr("파일을 읽지 못했어요. 다시 골라 주세요"); }
  }
  const pick = (k: keyof Columns, label: string, none: string, hint?: string) => (
    <Field id={k} label={label} hint={hint}>
      <select id={k} value={col[k]} onChange={(e) => setCol({ ...col, [k]: Number(e.target.value) })}>
        <option value={-1}>{none}</option>
        {sheet!.headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
      </select>
    </Field>
  );

  if (!items.length) return <section className="card form"><p>먼저 상품을 등록해 주세요. 판매 내역을 상품과 이어야 해요.</p><Link className="btn" href="/admin/items">상품 등록하러 가기</Link></section>;
  if (done) return (
    <section className="card form" role="status">
      <h2>{done.added || done.changed ? "판매 내역을 합쳤어요" : "새로 합칠 내역이 없었어요"}</h2>
      <p>새로 추가 {done.added}건 · 환불 반영 {done.changed}건 · 이미 있던 것 {done.same}건</p>
      <Link className="btn" href="/admin/sales">수익 보기</Link>
      <button className="btn quiet" onClick={() => { setDone(null); setSheet(null); }}>다른 파일 올리기</button>
    </section>
  );
  return (
    <form className="form" onSubmit={(e) => {
      e.preventDefault(); setErr("");
      if (!built?.rows.length || !sheet) return;
      start(async () => {
        try { const r = await importSales({ market, fileName: sheet.name, hasRefund: col.refund >= 0, rows: built.rows }); if (r.ok) { setDone(r); window.scrollTo(0, 0); } else setErr(r.message); }
        catch { setErr("인터넷 연결이 끊겼어요. 고른 내용은 그대로 있으니 연결되면 다시 눌러 주세요"); }
      });
    }}>
      <section className="card form">
        <h2>1. 파일 고르기</h2>
        <Field id="csv" label="CSV 파일" hint="파일은 이 기기 안에서만 읽어요. 주문 번호·상품·날짜·환불 여부만 저장하고 구매자 이름과 메일은 저장하지 않아요.">
          <input id="csv" type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => open(e.target.files?.[0])} />
        </Field>
        <Picks legend="판 곳" name="market" options={MARKETS} value={market} onChange={setMarket} />
        {!sheet && <p className="err" role="alert">{err}</p>}
      </section>
      {sheet && <section className="card form">
        <h2>2. 칸 맞추기</h2>
        <p className="meta">{sheet.rows.length}줄을 읽었어요. 제목을 보고 미리 골라 두었으니 맞는지 봐 주세요.</p>
        <div className="two">
          {pick("item", "상품 이름 칸", "골라 주세요")}
          {pick("date", "날짜 칸", "골라 주세요")}
          {pick("order", "주문 번호 칸", "없어요")}
          {pick("refund", "환불 표시 칸", "없어요")}
        </div>
        {dates?.unsure && <Picks legend={`날짜 순서 (예: ${sheet.rows[0][col.date]})`} name="dorder" options={["월/일/년", "일/월/년"] as const} value={order === "mdy" ? "월/일/년" : "일/월/년"} onChange={(v) => setOrder(v === "월/일/년" ? "mdy" : "dmy")} />}
      </section>}
      {sheet && names.length > 0 && <section className="card form">
        <h2>3. 상품 잇기</h2>
        {names.length > 100 ? <p className="left">상품 이름이 {names.length}가지나 돼요. 상품 이름 칸을 다시 골라 주세요.</p> : names.map((n, i) => (
          <Field key={n} id={`m${i}`} label={n}>
            <select id={`m${i}`} value={picked[n]} onChange={(e) => setMatch({ ...match, [n]: e.target.value })}>
              <option value="">세지 않기</option>
              {items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
            </select>
          </Field>
        ))}
      </section>}
      {built && names.length <= 100 && <section className="card lime">
        <h2>합칠 내역</h2>
        <p className="goal"><strong>{built.rows.length}건</strong><span>환불 {built.refunded}건</span></p>
        {built.repeated > 0 && <p>같은 주문 번호 {built.repeated}줄은 한 번만 세요.</p>}
        {built.skipped > 0 && <p>이어진 상품이 없는 {built.skipped}줄은 세지 않아요.</p>}
        {built.badDates > 0 && <p className="left">날짜를 읽지 못한 {built.badDates}줄은 빠져요. 날짜 칸을 확인해 주세요.</p>}
      </section>}
      {sheet && <>
        <p className="err" role="alert">{err}</p>
        {!built ? <p className="hintbox">상품 이름 칸과 날짜 칸을 골라 주면 합칠 수 있어요.</p> : !built.rows.length && <p className="hintbox">3번에서 상품을 하나 이상 이어 주면 합칠 수 있어요.</p>}
        <button className="btn" disabled={busy || !built?.rows.length || names.length > 100}>{busy ? "합치는 중…" : "합치기"}</button>
      </>}
    </form>
  );
}
