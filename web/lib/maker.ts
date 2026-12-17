import "server-only";
import { cache } from "react";
import type { Review } from "./core";
import { currentUser, supabaseServer } from "./supabase/server";

export type Maker = { name: string; intro: string; blocked: boolean };
/** 로그인한 사람이 상점 주인인지, 제작자 이름을 등록했는지 */
export const whoami = cache(async (): Promise<{ owner: boolean; maker: Maker | null }> => {
  if (!(await currentUser())) return { owner: false, maker: null };
  const sb = await supabaseServer();
  const [s, m] = await Promise.all([sb.from("bench_store").select("user_id").maybeSingle(), sb.from("bench_makers").select("name,intro,blocked").maybeSingle()]);
  if (s.error || m.error) throw new Error(`상점 정보를 불러오지 못했습니다: ${(s.error ?? m.error)!.message}`);
  return { owner: !!s.data, maker: m.data };
});
export type ReviewItem = {
  id: string; name: string; kind: "템플릿" | "플러그인"; paid: boolean; price_text: string; price_won: number | null; sell_site: boolean; copy_url: string; buy_url: string; demo_url: string; summary: string; detail: string;
  has: string[]; note: string; field: string; license_text: string; cover_path: string | null; review: Exclude<Review, "">; review_note: string; submitted_at: string; maker: string; email: string; blocked: boolean; on: boolean;
  assets: { id: string; name: string; kind: string; license: string; evidence: string; file_name: string | null; commercial: boolean; redistribute: boolean; expires_at: string | null }[];
};
export type Reviews = { items: ReviewItem[]; makers: { id: string; name: string; intro: string; email: string; blocked: boolean; at: string; on: number }[] };
/** 관리자만 읽힌다. 아니면 null. */
export const loadReviews = cache(async (): Promise<Reviews | null> => {
  const { data, error } = await (await supabaseServer()).rpc("bench_review_list");
  if (error) throw new Error(`제작자 상품을 불러오지 못했습니다: ${error.message}`);
  return data;
});
export const waiting = (r: Reviews | null) => r?.items.filter((i) => i.review === "심사 중").length;
export type SiteSale = { maker: string; name: string; test: boolean; n: number; sum: number };
/** 이 사이트에서 판 것. 관리자는 모두, 제작자는 자기 것만. month는 YYYY-MM */
export async function siteSales(from: string, to: string): Promise<SiteSale[]> {
  if (!(await currentUser())) return [];
  const { data, error } = await (await supabaseServer()).rpc("bench_site_sales", { p_from: from, p_to: to });
  if (error) throw new Error(`내 사이트 판매를 불러오지 못했습니다: ${error.message}`);
  return data;
}
