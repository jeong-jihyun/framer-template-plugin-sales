import "server-only";
import { publicCatalog } from "./catalog";
import { billOf, canBuy, type Bill, type Catalog, type Plugin } from "./plugins";
import { keys } from "./pay";
import { moduleOf } from "./shop";
import { call, HEX32 } from "./shopserver";
import { storeItems, type StoreItem } from "./store";
import { whoami } from "./maker";

// 내 사이트에서 사기. 값은 서버가 정하고 DB가 한 번 더 맞춰 본다. 복사 링크는 돈을 낸 뒤(또는 무료일 때)에만 나간다.
export type Cart = { item: StoreItem | null; shelf: Plugin[]; bill: Bill; catalog: Catalog; total: number };
/** t: 상품 번호, want: 함께 살 플러그인. 읽지 못하면 null */
export async function cartOf(t: string, want: string[]): Promise<Cart | null> {
  const [items, catalog] = await Promise.all([storeItems(), publicCatalog()]);
  if (!items || !catalog) return null;
  const item = items.find((i) => i.id === t && i.site_price !== null) ?? null, shelf = catalog.plugins.filter(canBuy);
  const bill = billOf(want.filter((s) => shelf.some((p) => p.slug === s)), catalog);
  return { item, shelf, bill, catalog, total: (item?.site_price ?? 0) + bill.total };
}
export type Line = { item_id: string | null; slug: string; name: string; maker_name: string; price: number; copy_url: string };
export type Buy = { code: string; email: string; shop_name: string; amount: number; monthly: number; pack: string; test: boolean; status: "결제 중" | "완료"; receipt: string; shop_token: string; created_at: string; paid_at: string | null; lines: Line[] };
export const buyByCode = (c: string) => (HEX32.test(c) ? call<Buy | null>("bench_buy_read", { p_code: c }) : Promise.resolve(null));
export const newBuy = (b: object) => call<{ say: string; code?: string } | null>("bench_buy_new", { p_buy: b });
export const payBuy = (b: Buy, payment: string, receipt: string) => call<boolean>("bench_buy_paid", { p_code: b.code, p_payment: payment, p_receipt: receipt, p_modules: b.lines.map((l) => l.slug).filter((s) => moduleOf(s)) });
/** 실제 열쇠(PAY_LIVE=1)가 아니면 모두 시험 결제다. 돈이 안 들어오므로 진짜 링크를 주지 않는다. */
export const testMode = () => keys()?.test !== false;
/** 시험 결제로 산 것은 상점 주인이 볼 때만 링크를 연다. */
export const opened = async (b: Buy) => b.status === "완료" && (!b.test || (await whoami()).owner);
