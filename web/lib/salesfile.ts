// 판매 내역 파일 읽기. 이 기기 안에서만 돌고, 파일 자체는 어디로도 보내지 않는다.

/** 엑셀이 저장한 한글 CSV(CP949)도 읽는다. */
export function decodeFile(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b).replace(/^﻿/, "");
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b).replace(/^﻿/, ""); }
  catch { return new TextDecoder("euc-kr").decode(b); }
}

export function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const head = text.slice(0, text.search(/\r|\n/) < 0 ? undefined : text.search(/\r|\n/));
  const sep = [",", "\t", ";"].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const out: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); out.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const full = out.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
  return { headers: (full[0] ?? []).map((h, i) => h || `${i + 1}번째 칸`), rows: full.slice(1) };
}

export type Columns = { order: number; item: number; date: number; refund: number };
/** 제목을 보고 어느 칸인지 짐작한다. 못 찾으면 -1. */
export function guessColumns(headers: string[]): Columns {
  const used = new Set<number>();
  const find = (...res: RegExp[]) => {
    for (const re of res) {
      const i = headers.findIndex((h, n) => !used.has(n) && re.test(h));
      if (i >= 0) { used.add(i); return i; }
    }
    return -1;
  };
  const refund = find(/refund|환불/i, /^(order |payment )?status$|상태/i);
  const order = find(/(order|transaction|sale|payment|purchase|invoice).*(id|no|number|#)|주문.?번호|거래.?번호|결제.?번호/i, /^(id|order|번호)$/i);
  const date = find(/date|날짜|일자|일시|created|purchased/i, /time|시간/i);
  const item = find(/(product|item|template|plugin).*(name|title)|상품.?(명|이름)/i, /product|item|template|plugin|상품|템플릿/i, /name|title|이름/i);
  return { order, item, date, refund };
}

export type DateOrder = "mdy" | "dmy";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ymd = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return y >= 2000 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
};
export function readDate(raw: string, order: DateOrder = "mdy"): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}T?\s?\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const t = new Date(s.replace(" ", "T"));
    return isNaN(+t) ? null : new Date(+t + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜로
  }
  let m = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/.exec(s);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/.exec(s);
  if (m) return order === "mdy" ? ymd(+m[3], +m[1], +m[2]) : ymd(+m[3], +m[2], +m[1]);
  m = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(s);
  if (m) return ymd(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
  m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/.exec(s);
  if (m) return ymd(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  return null;
}
/** 12/03/2026처럼 월·일 순서를 알 수 없는 파일인지 본다. 13 이상이 하나라도 있으면 스스로 안다. */
export function guessDateOrder(values: string[]): { order: DateOrder; unsure: boolean } {
  const pairs = values.map((v) => /^(\d{1,2})[-./](\d{1,2})[-./]\d{4}/.exec(v.trim())).filter((m) => m !== null);
  if (pairs.some((m) => +m[1] > 12)) return { order: "dmy", unsure: false };
  return { order: "mdy", unsure: pairs.length > 0 && !pairs.some((m) => +m[2] > 12) };
}

export function isRefund(v: string): boolean {
  const s = v.trim().toLowerCase();
  if (!s || /\b(not?|non|un)\b|non-|^un|미환불|없음|아니/.test(s)) return false;
  if (/refund|환불|cancel|취소|charge ?back/.test(s) || /^(true|yes|y|o)$/.test(s)) return true;
  const n = Number(s.replace(/[^0-9.-]/g, ""));
  return /\d/.test(s) && /^[-₩$€£\s\d.,a-z]+$/.test(s) && Math.abs(n) > 0;
}

export type SaleRow = { o: string; i: string; d: string; r: boolean };
export type Built = { rows: SaleRow[]; repeated: number; refunded: number; skipped: number; badDates: number };
/** 같은 주문 번호는 하나로 합친다. 번호 칸이 없으면 날짜·상품·순서로 늘 같은 번호를 만든다. */
export function importSalesExport(rows: string[][], col: Columns, match: Record<string, string>, order: DateOrder): Built {
  const by = new Map<string, SaleRow>();
  const nth = new Map<string, number>();
  let repeated = 0, skipped = 0, badDates = 0;
  for (const r of rows) {
    const name = r[col.item] ?? "", item = match[name];
    if (!item) { skipped++; continue; }
    const d = readDate(r[col.date] ?? "", order);
    if (!d) { badDates++; continue; }
    let o = col.order >= 0 ? (r[col.order] ?? "").slice(0, 100) : "";
    if (!o) {
      const k = `${d}|${name}`.slice(0, 80), n = (nth.get(k) ?? 0) + 1;
      nth.set(k, n);
      o = `auto|${k}|${n}`;
    }
    const back = col.refund >= 0 && isRefund(r[col.refund] ?? "");
    const had = by.get(o);
    if (had) { repeated++; had.r ||= back; } else by.set(o, { o, i: item, d, r: back });
  }
  const list = [...by.values()];
  return { rows: list, repeated, refunded: list.filter((x) => x.r).length, skipped, badDates };
}
