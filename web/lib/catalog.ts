import "server-only";
import { cache } from "react";
import free from "@/supabase/free.seed.json";
import paid from "@/supabase/plugins.seed.json";
import type { Catalog, Pack, Plugin } from "./plugins";
import { anon } from "./store";
import { supabaseServer } from "./supabase/server";

const seed = { plugins: [...paid.plugins, ...free], packages: paid.packages };

/** 손님용. 읽지 못하면 null. */
export const publicCatalog = cache(async (): Promise<Catalog | null> => {
  const { data, error } = await anon().rpc("bench_plugin_list");
  if (error) { console.error("bench_plugin_list", error.message); return null; }
  const { parts, ...c } = data as Catalog & { parts?: number };
  // 아직 주인이 관리 화면을 연 적이 없으면 처음 자료를 그대로 보여 준다.
  // 무료 부품도 아직 DB에 없으면(parts 0) 파일의 것을 이어 붙인다. 숨긴 것은 개수에 들어가므로 다시 나타나지 않는다.
  if (c.plugins.length || c.packages.length) return parts === 0 ? { ...c, plugins: [...c.plugins, ...(free as unknown as Plugin[])] } : c;
  return { plugins: seed.plugins.map(({ basis: _, ...x }) => x) as unknown as Plugin[], packages: seed.packages };
});
export type OwnPlugin = Plugin & { id: string; shown: boolean; basis: string; copy_url: string };
/** 판매자용. 본인 줄만 읽힌다. */
/** 표가 비어 있으면 처음 자료를 넣는다. 화면을 동시에 두 번 열어도 한 번만 들어간다. */
export async function ownCatalog(again = false): Promise<{ plugins: OwnPlugin[]; packages: Pack[] }> {
  // 같은 요청은 화면 한 번에 한 번만 나가므로, 채운 뒤에는 개수를 달리해 새로 읽는다.
  const sb = await supabaseServer(), n = again ? 499 : 500;
  const [p, k] = await Promise.all([sb.from("bench_plugins").select("*").order("sort").order("created_at").limit(n), sb.from("bench_packages").select("*").order("sort").order("field").limit(n)]);
  if (p.error || k.error) throw new Error(`플러그인을 불러오지 못했습니다: ${(p.error ?? k.error)!.message}`);
  if (!again && !p.data.length && !k.data.length) {
    const a = await sb.from("bench_plugins").upsert(seed.plugins.map((x, sort) => ({ ...x, sort })), { onConflict: "user_id,slug", ignoreDuplicates: true });
    const b = await sb.from("bench_packages").upsert(seed.packages.map((x, sort) => ({ ...x, sort })), { onConflict: "user_id,field", ignoreDuplicates: true });
    if (a.error || b.error) console.error("seed plugins", (a.error ?? b.error)!.message);
    return ownCatalog(true);
  }
  // 무료 부품이 하나도 없으면 60개를 한 번 넣는다.
  if (!again && !p.data.some((x) => x.demo.startsWith("/parts/"))) {
    const { error } = await sb.from("bench_plugins").upsert(free.map(({ basis: _, ...x }, i) => ({ ...x, sort: 10 + i })), { onConflict: "user_id,slug", ignoreDuplicates: true });
    if (error) console.error("seed free", error.message); else return ownCatalog(true);
  }
  return { plugins: p.data as OwnPlugin[], packages: k.data as Pack[] };
}
export type OwnShop = { id: string; token: string; pub: string; name: string; allowed: string[]; live: string[]; open: boolean };
export async function ownShops(): Promise<OwnShop[]> {
  const { data, error } = await (await supabaseServer()).from("bench_shops").select("id,token,pub,name,allowed,live,open").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(`가맹점을 불러오지 못했습니다: ${error.message}`);
  return data;
}
