// 플러그인과 추천 묶음 계산. 화면·서버가 함께 쓰는 순수 함수만 둔다. 자료는 DB(bench_plugins·bench_packages)에 있다.
export const STATES = ["바로 개통", "견본 있음", "주문 제작"] as const;
export type Plugin = {
  slug: string; name: string; price: number; monthly: number; state: (typeof STATES)[number]; demo: string; fields: string[]; summary: string; detail: string;
  does: string[]; todo: string[]; vendor_cost: string; note: string; src_name: string; src_url: string;
};
export type Pack = { field: string; plugins: string[]; price: number };
export type Catalog = { plugins: Plugin[]; packages: Pack[] };
/** 의뢰에 남기는 사본. 나중에 값이 바뀌어도 의뢰할 때 본 금액이 남는다. */
export type Picked = { slug: string; name: string; price: number };
export type Bill = { picked: Picked[]; sum: number; total: number; monthly: number; pack: string };

const add = (list: { price: number }[]) => list.reduce((n, x) => n + x.price, 0);
/** 묶음 하나의 플러그인과 따로 살 때 값. 감추거나 지운 플러그인이 끼어 있으면 null이라 손님에게 보이지 않는다. */
export function openPack(k: Pack, plugins: Plugin[]): { free: Plugin[]; paid: Plugin[]; apart: number; price: number; saved: number; monthly: number } | null {
  const all = k.plugins.map((s) => plugins.find((p) => p.slug === s));
  if (!all.length || all.some((p) => !p)) return null;
  const list = all as Plugin[], apart = add(list), price = Math.min(k.price, apart);
  return { free: list.filter((p) => !p.price), paid: list.filter((p) => p.price), apart, price, saved: apart - price, monthly: Math.max(0, ...list.map((p) => p.monthly)) };
}
/** 고른 것의 금액. 묶음의 유료 플러그인을 모두 골랐으면 가장 많이 깎이는 묶음 하나를 적용한다. 달마다 드는 돈은 가장 큰 것 하나만 받는다. */
export function billOf(slugs: string[], c: Catalog): Bill {
  const list = c.plugins.filter((p) => slugs.includes(p.slug)), sum = add(list);
  let pack = "", saved = 0;
  for (const k of c.packages) {
    const o = openPack(k, c.plugins);
    if (o && o.saved > saved && o.paid.every((p) => slugs.includes(p.slug))) { pack = k.field; saved = o.saved; }
  }
  return { picked: list.map(({ slug, name, price }) => ({ slug, name, price })), sum, total: sum - saved, monthly: Math.max(0, ...list.map((p) => p.monthly)), pack };
}

/** 이름, 소개, 하는 일에서 낱말을 모두 찾는다. 이름에 들어 있는 것이 먼저 나온다. */
export function findPlugins<T extends Plugin>(list: T[], q: string, field: string): T[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), flat = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const hit = list.filter((p) => (!field || p.fields.includes(field)) && words.every((w) => flat([p.name, p.summary, p.detail, ...p.does].join(" ")).includes(w)));
  const first = (p: T) => Number(words.length > 0 && words.every((w) => flat(p.name).includes(w)));
  return words.length ? [...hit].sort((a, b) => first(b) - first(a)) : hit;
}

export type PluginText = { name: string; price: string; monthly: string; summary: string; detail: string; does: string; todo: string; vendor_cost: string; note: string; src_url: string; basis: string };
const len = (s: string) => [...s.trim()].length;
export const toWon = (s: string) => (/^\d{1,9}$/.test(s.replace(/[,\s원]/g, "")) ? Number(s.replace(/[,\s원]/g, "")) : NaN);
export const rowsOf = (s: string) => s.split("\n").map((l) => l.replace(/^\s*(?:[-•·*]|\d+[.)])\s*/, "").trim()).filter(Boolean);
export function pluginErrors(t: PluginText): Partial<Record<keyof PluginText, string>> {
  const e: Partial<Record<keyof PluginText, string>> = {};
  if (!len(t.name) || len(t.name) > 30) e.name = "이름을 30자 안으로 적어 주세요";
  if (!(toWon(t.price) <= 100_000_000)) e.price = "금액을 숫자로 적어 주세요. 무료는 0이에요";
  if (!(toWon(t.monthly) <= 10_000_000)) e.monthly = "금액을 숫자로 적어 주세요. 없으면 0이에요";
  if (!len(t.summary) || len(t.summary) > 80) e.summary = "한 줄 소개를 80자 안으로 적어 주세요";
  if (len(t.detail) > 1000) e.detail = "1,000자 안으로 적어 주세요";
  for (const k of ["does", "todo"] as const) { const r = rowsOf(t[k]); if (!r.length) e[k] = "한 가지 이상 적어 주세요"; else if (r.length > 12 || r.some((x) => len(x) > 100)) e[k] = "12줄, 한 줄 100자 안으로 적어 주세요"; }
  if (len(t.vendor_cost) > 200) e.vendor_cost = "200자 안으로 적어 주세요";
  if (len(t.note) > 300) e.note = "300자 안으로 적어 주세요";
  if (len(t.basis) > 300) e.basis = "300자 안으로 적어 주세요";
  if (t.src_url.trim() && !/^https:\/\/[^\s]+\.[^\s]+$/.test(t.src_url.trim())) e.src_url = "https://로 시작하는 주소를 적어 주세요";
  return e;
}
