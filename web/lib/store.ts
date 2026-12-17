import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { SB_KEY, SB_URL } from "./supabase/env";

/** 손님 화면 전용. 로그인 정보를 쓰지 않으므로 DB가 공개한 칸만 읽을 수 있다. */
export const anon = () => createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
export const coverUrl = (path: string | null) => (path ? `${SB_URL}/storage/v1/object/public/bench-covers/${path}` : null);
export type StoreItem = {
  id: string; name: string; kind: "템플릿" | "플러그인"; paid: boolean; price_text: string; pages: number | null; compat: string; license_text: string;
  summary: string; detail: string; buy_url: string; demo_url: string; cover_path: string | null; version: string | null;
  field: string; has: string[]; note: string; maker: string;
  /** 이 사이트에서 바로 살 수 있는 값(원). 살 수 없으면 null */
  site_price: number | null;
};
/** 읽지 못하면 null. 빈 상점과 구분해서 보여 준다. */
export const storeItems = cache(async (): Promise<StoreItem[] | null> => {
  const { data, error } = await anon().rpc("bench_store_items");
  if (error) { console.error("bench_store_items", error.message); return null; }
  return data as StoreItem[];
});
/** 견본 템플릿. 팔기 전에 구경만 시키는 것으로, 관리 화면의 상품에서 켜고 끈다. */
export type Sample = { id: string; slug: string | null; name: string; paid: boolean; price_text: string; field: string; summary: string; detail: string; has: string[]; note: string; demo_url: string; cover_path: string | null };
export const storeSamples = cache(async (): Promise<Sample[] | null> => {
  const { data, error } = await anon().rpc("bench_sample_list");
  if (error) { console.error("bench_sample_list", error.message); return null; }
  return data as Sample[];
});
export const keyOf = (s: Sample) => s.slug ?? s.id;
/** 올린 대표 그림이 먼저, 없으면 처음부터 있던 견본 그림 */
export const shelfCover = (slug: string | null, path: string | null) => coverUrl(path) ?? (slug ? `/covers/${slug}.webp` : null);
export const samplePrice = (s: Sample) => (!s.paid ? "무료" : s.price_text || "정하는 중");
export async function retention(): Promise<number> {
  const { data, error } = await anon().rpc("bench_store_retention");
  if (error) { console.error("bench_store_retention", error.message); return 180; }
  return Number(data);
}
export const priceOf = (i: StoreItem) => (!i.paid ? "무료" : i.site_price !== null ? `${i.site_price.toLocaleString("ko-KR")}원` : i.price_text || "구매 화면에서 확인");
