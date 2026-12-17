"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/actions";
import { FIELDS } from "@/lib/order";
import { cleanCopyUrl, pluginErrors, rowsOf, toWon, type PluginText } from "@/lib/plugins";
import { MODULES } from "@/lib/shop";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

const no = (message: string): Result => ({ ok: false, message });
const LOGIN = no("로그인 시간이 지났어요. 다시 로그인해 주세요."), FAIL = no("저장하지 못했어요. 잠시 후 다시 눌러 주세요.");
const ID = /^[0-9a-f-]{36}$/;
const done = (error: { message: string } | null, what: string): Result => { if (error) { console.error(what, error.message); return FAIL; } revalidatePath("/", "layout"); return { ok: true }; };
export async function savePlugin(id: string | null, raw: PluginText, fields: string[], shown: boolean): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const t = Object.fromEntries((["name", "price", "monthly", "summary", "detail", "does", "todo", "vendor_cost", "note", "src_url", "basis", "copy_url"] as const).map((k) => [k, String(raw?.[k] ?? "").trim()])) as PluginText;
  const bad = Object.values(pluginErrors(t))[0];
  if (bad) return no(bad);
  const row = { ...t, copy_url: cleanCopyUrl(t.copy_url) ?? "", price: toWon(t.price), monthly: toWon(t.monthly), does: rowsOf(t.does), todo: rowsOf(t.todo), shown: !!shown, fields: [...FIELDS, "꽃배달"].filter((f) => Array.isArray(fields) && fields.includes(f)) };
  const sb = await supabaseServer();
  if (id === null) return done((await sb.from("bench_plugins").insert({ ...row, slug: `p-${randomBytes(4).toString("hex")}`, state: "주문 제작" })).error, "savePlugin new");
  return ID.test(id) ? done((await sb.from("bench_plugins").update(row).eq("id", id)).error, "savePlugin") : FAIL;
}
export async function deletePlugin(id: string): Promise<Result> { return !(await currentUser()) ? LOGIN : ID.test(id) ? done((await (await supabaseServer()).from("bench_plugins").delete().eq("id", id)).error, "deletePlugin") : FAIL; }
export async function savePack(field: string, plugins: string[], price: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const f = [...FIELDS, "꽃배달"].find((x) => x === field), n = toWon(String(price)), list = Array.isArray(plugins) ? plugins.filter((x) => /^[a-z0-9-]{3,40}$/.test(String(x))).slice(0, 30) : [];
  if (!f || !list.length) return no("묶음에 넣을 플러그인을 하나 이상 골라 주세요");
  if (!(n <= 100_000_000)) return no("묶음 값을 숫자로 적어 주세요");
  return done((await (await supabaseServer()).from("bench_packages").upsert({ field: f, plugins: list, price: n }, { onConflict: "user_id,field" })).error, "savePack");
}
export async function deletePack(field: string): Promise<Result> { return !(await currentUser()) ? LOGIN : done((await (await supabaseServer()).from("bench_packages").delete().eq("field", String(field))).error, "deletePack"); }
export async function saveShop(id: string | null, name: string, allowed: string[], open: boolean): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const n = String(name).trim(), a = MODULES.map((m) => m.slug).filter((s) => Array.isArray(allowed) && allowed.includes(s));
  if (!n || [...n].length > 40) return no("가게 이름을 40자 안으로 적어 주세요");
  if (!a.length) return no("쓸 플러그인을 하나 이상 골라 주세요");
  const sb = await supabaseServer();
  if (id === null) return done((await sb.from("bench_shops").insert({ name: n, allowed: a })).error, "saveShop new");
  return ID.test(id) ? done((await sb.from("bench_shops").update({ name: n, allowed: a, open: !!open }).eq("id", id)).error, "saveShop") : FAIL;
}
export async function deleteShop(id: string): Promise<Result> { return !(await currentUser()) ? LOGIN : ID.test(id) ? done((await (await supabaseServer()).from("bench_shops").delete().eq("id", id)).error, "deleteShop") : FAIL; }
