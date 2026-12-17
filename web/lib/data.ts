import "server-only";
import { currentUser, supabaseServer } from "./supabase/server";
import { whoami, type Maker } from "./maker";
import { compareVersions } from "./validate";
import { aggregateSalesByItem, judgeDemo, type Asset, type Inquiry, type Item, type Version } from "./core";
import * as sample from "./sample";

export type Sold = { total: number; byItem: Record<string, number> };
export type Workspace = {
  sample: boolean; today: string; goal: number; retention: number; owner: boolean; maker: Maker | null; items: Item[]; sold: Sold; inquiries: Inquiry[];
};

export const seoulDate = (d: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(d));

function must<T>(r: { data: T | null; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}을 불러오지 못했습니다: ${r.error.message}`);
  return r.data as T;
}

export const nextMonth = (m: string, by = 1) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + by, 1)).toISOString().slice(0, 7);

/** 한 달 판매 건수. DB가 세어 주므로 건수가 많아도 잘리지 않는다. */
export async function loadSold(month: string): Promise<Sold> {
  if (!(await currentUser())) return aggregateSalesByItem(sample.sales, month);
  const r = must(await (await supabaseServer()).rpc("bench_sales_count", { p_from: `${month}-01`, p_to: `${nextMonth(month)}-01` }), "판매 내역") as { item_id: string; n: number }[];
  return { total: r.reduce((a, x) => a + Number(x.n), 0), byItem: Object.fromEntries(r.map((x) => [x.item_id, Number(x.n)])) };
}

export type Import = { id: string; market: string; fileName: string; added: number; changed: number; firstOn: string; lastOn: string; at: string };
export async function loadImports(): Promise<Import[]> {
  if (!(await currentUser())) return [];
  const r = must(await (await supabaseServer()).from("bench_sales_imports").select("id,market,file_name,added,changed,first_on,last_on,created_at").order("created_at", { ascending: false }).limit(30), "올린 파일 목록");
  return r.map((i) => ({ id: i.id, market: i.market, fileName: i.file_name, added: i.added, changed: i.changed, firstOn: i.first_on, lastOn: i.last_on, at: seoulDate(i.created_at) }));
}

export type Referral = { id: string; code: string; name: string; place: string; url: string; disclosed: boolean; total: number; month: number };
export async function loadReferrals(): Promise<Referral[]> {
  if (!(await currentUser())) return sample.referrals;
  const month = seoulDate(new Date()).slice(0, 7);
  const r = must(await (await supabaseServer()).from("bench_referrals").select("id,code,name,place,url,disclosed,bench_clicks(day,n)").order("created_at", { ascending: false }), "추천 링크");
  return r.map((x) => ({
    id: x.id, code: x.code, name: x.name, place: x.place, url: x.url, disclosed: x.disclosed,
    total: x.bench_clicks.reduce((a: number, c) => a + c.n, 0), month: x.bench_clicks.filter((c) => c.day.startsWith(month)).reduce((a: number, c) => a + c.n, 0),
  }));
}

const INQ = "id,item_id,about,topic,email,summary,received_at,status,refund,delete_on";
type InqRow = { id: string; item_id: string | null; about: string; topic: string; email: string; summary: string; received_at: string; status: "대기" | "답변함"; refund: boolean; delete_on: string };
const toInquiry = (q: InqRow): Inquiry => ({ id: q.id, itemId: q.item_id ?? "", about: q.about, topic: q.topic, email: q.email, summary: q.summary, receivedAt: seoulDate(q.received_at), status: q.status, refund: q.refund, deleteOn: q.delete_on });
/** 문의 화면용. 답한 것까지 최근 200개 */
export async function loadInquiries(): Promise<Inquiry[]> {
  return must(await (await supabaseServer()).from("bench_inquiries").select(INQ).order("received_at", { ascending: false }).limit(200), "문의").map(toInquiry);
}

/** 로그인 전에는 예시, 로그인 뒤에는 내 데이터. 읽기에 실패하면 예시로 대신하지 않고 오류를 낸다. */
export async function loadWorkspace(): Promise<Workspace> {
  if (!(await currentUser())) {
    return { sample: true, today: sample.SAMPLE_TODAY, goal: sample.SALES_GOAL, retention: 180, owner: false, maker: null, items: sample.items, sold: await loadSold(sample.SAMPLE_TODAY.slice(0, 7)), inquiries: sample.inquiries };
  }
  const sb = await supabaseServer();
  const today = seoulDate(new Date());
  const [profile, items, sold, inquiries, me] = await Promise.all([
    sb.from("bench_profiles").select("sales_goal,retention_days").maybeSingle(),
    sb.from("bench_items").select("id,name,kind,paid,price_text,pages,compat,license_text,screens,contrast,demo_url,scan,demo_confirm,published,sample,slug,field,has,note,summary,detail,buy_url,cover_path,sell_site,price_won,copy_url,review,review_note,bench_assets(id,name,kind,qty,license,evidence,file_name,commercial,redistribute,expires_at,created_at),bench_versions(id,number,released_on,changes,notice,noticed)").order("created_at"),
    loadSold(today.slice(0, 7)),
    sb.from("bench_inquiries").select(INQ).eq("status", "대기"),
    whoami(),
  ]);
  if (profile.error) throw new Error(`설정을 불러오지 못했습니다: ${profile.error.message}`);
  return {
    sample: false, today, goal: profile.data?.sales_goal ?? 20, retention: profile.data?.retention_days ?? 180, owner: me.owner, maker: me.maker,
    items: must(items, "상품").map((r): Item => ({
      id: r.id, name: r.name, kind: r.kind, paid: r.paid, priceText: r.price_text, pages: r.pages ?? undefined, compat: r.compat, licenseText: r.license_text, screens: r.screens, contrast: r.contrast,
      ...judgeDemo(r.scan, r.demo_confirm), demoUrl: r.demo_url, shelf: { published: r.published, sample: r.sample, slug: r.slug, field: r.field, has: r.has, note: r.note, summary: r.summary, detail: r.detail, buyUrl: r.buy_url, coverPath: r.cover_path, sellSite: r.sell_site, priceWon: r.price_won, copyUrl: r.copy_url, review: r.review, reviewNote: r.review_note }, scan: r.scan, confirm: r.demo_confirm,
      assets: [...r.bench_assets].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map((a): Asset => ({
        id: a.id, name: a.name, kind: a.kind, qty: a.qty, license: a.license, evidence: a.evidence, fileName: a.file_name ?? undefined,
        commercial: a.commercial, redistribute: a.redistribute, expiresAt: a.expires_at ?? undefined,
      })),
      versions: [...r.bench_versions].sort((a, b) => compareVersions(b.number, a.number)).map((v): Version => ({ id: v.id, notice: v.notice, number: v.number, date: v.released_on, changes: v.changes, noticed: v.noticed })),
    })),
    sold,
    inquiries: must(inquiries, "문의").map(toInquiry),
  };
}
