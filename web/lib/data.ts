import "server-only";
import { currentUser, supabaseServer } from "./supabase/server";
import { judgeDemo, type Asset, type Inquiry, type Item, type Sale, type Version } from "./core";
import * as sample from "./sample";

export type Workspace = {
  sample: boolean; today: string; goal: number; items: Item[]; sales: Sale[]; inquiries: Inquiry[];
};

export const seoulDate = (d: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(d));

function must<T>(r: { data: T | null; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}을 불러오지 못했습니다: ${r.error.message}`);
  return r.data as T;
}

/** 로그인 전에는 예시, 로그인 뒤에는 내 데이터. 읽기에 실패하면 예시로 대신하지 않고 오류를 낸다. */
export async function loadWorkspace(): Promise<Workspace> {
  if (!(await currentUser())) {
    return { sample: true, today: sample.SAMPLE_TODAY, goal: sample.SALES_GOAL, items: sample.items, sales: sample.sales, inquiries: sample.inquiries };
  }
  const sb = await supabaseServer();
  const today = seoulDate(new Date());
  const [profile, items, sales, inquiries] = await Promise.all([
    sb.from("bench_profiles").select("sales_goal").maybeSingle(),
    sb.from("bench_items").select("id,name,kind,paid,price_text,pages,compat,license_text,screens,contrast,demo_url,scan,demo_confirm,bench_assets(id,name,kind,qty,license,evidence,file_name,commercial,redistribute,expires_at,created_at),bench_versions(number,released_on,changes,noticed)").order("created_at"),
    sb.from("bench_sales").select("order_no,item_id,sold_on,refunded").gte("sold_on", `${today.slice(0, 7)}-01`),
    sb.from("bench_inquiries").select("id,item_id,summary,received_at,status,refund").eq("status", "대기"),
  ]);
  if (profile.error) throw new Error(`설정을 불러오지 못했습니다: ${profile.error.message}`);
  return {
    sample: false, today, goal: profile.data?.sales_goal ?? 20,
    items: must(items, "상품").map((r): Item => ({
      id: r.id, name: r.name, kind: r.kind, paid: r.paid, priceText: r.price_text, pages: r.pages ?? undefined, compat: r.compat, licenseText: r.license_text, screens: r.screens, contrast: r.contrast,
      ...judgeDemo(r.scan, r.demo_confirm), demoUrl: r.demo_url, scan: r.scan, confirm: r.demo_confirm,
      assets: [...r.bench_assets].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map((a): Asset => ({
        id: a.id, name: a.name, kind: a.kind, qty: a.qty, license: a.license, evidence: a.evidence, fileName: a.file_name ?? undefined,
        commercial: a.commercial, redistribute: a.redistribute, expiresAt: a.expires_at ?? undefined,
      })),
      versions: r.bench_versions.map((v): Version => ({ number: v.number, date: v.released_on, changes: v.changes, noticed: v.noticed })),
    })),
    sales: must(sales, "판매 내역").map((s) => ({ orderNo: s.order_no, itemId: s.item_id, date: s.sold_on, refunded: s.refunded })),
    inquiries: must(inquiries, "문의").map((q) => ({ id: q.id, itemId: q.item_id, summary: q.summary, receivedAt: seoulDate(q.received_at), status: q.status, refund: q.refund })),
  };
}
