"use server";
import { revalidatePath } from "next/cache";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { cleanDemoUrl, scanDemo } from "@/lib/scan";
import type { ContrastSample, DemoConfirm, ScreenKey, ScreenState } from "@/lib/core";
import { assetErrors, cleanHex, contrastErrors, goalError, itemErrors, itemNameError, type AssetText, type ItemText } from "@/lib/validate";

export type Result = { ok: true } | { ok: false; message: string };
const LOGIN: Result = { ok: false, message: "로그인 시간이 지났어요. 다시 로그인해 주세요." };
const FAIL: Result = { ok: false, message: "저장하지 못했어요. 잠시 후 다시 눌러 주세요." };

export async function addItem(input: { name: string; kind: string; paid: boolean }): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const bad = itemNameError(String(input.name));
  if (bad) return { ok: false, message: bad };
  if (input.kind !== "템플릿" && input.kind !== "플러그인") return { ok: false, message: "종류를 골라 주세요" };
  const { error } = await (await supabaseServer()).from("bench_items").insert({ name: String(input.name).trim(), kind: input.kind, paid: !!input.paid });
  if (error) { console.error("addItem", error.message); return FAIL; }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteItem(id: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const sb = await supabaseServer();
  const { data: files, error: readError } = await sb.from("bench_assets").select("file_path").eq("item_id", String(id)).not("file_path", "is", null);
  if (readError) { console.error("deleteItem read", readError.message); return { ok: false, message: "지우지 못했어요. 잠시 후 다시 눌러 주세요." }; }
  const { error } = await sb.from("bench_items").delete().eq("id", String(id));
  if (!error) await dropFiles((files ?? []).map((f) => f.file_path));
  if (error) { console.error("deleteItem", error.message); return { ok: false, message: "지우지 못했어요. 잠시 후 다시 눌러 주세요." }; }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveGoal(value: string): Promise<Result> {
  const user = await currentUser();
  if (!user) return LOGIN;
  const bad = goalError(String(value));
  if (bad) return { ok: false, message: bad };
  const { error } = await (await supabaseServer()).from("bench_profiles").upsert({ user_id: user.id, sales_goal: Number(value) });
  if (error) { console.error("saveGoal", error.message); return FAIL; }
  revalidatePath("/", "layout");
  return { ok: true };
}

const BUCKET = "bench-evidence";
/** 기록을 먼저 지우고 파일을 지운다. 파일 지우기에 실패해도 기록은 이미 맞으므로 남은 파일만 로그에 적는다. */
async function dropFiles(paths: (string | null)[]) {
  const list = paths.filter((p): p is string => !!p);
  if (!list.length) return;
  const { error } = await (await supabaseServer()).storage.from(BUCKET).remove(list);
  if (error) console.error("dropFiles", error.message, list.length);
}

export async function saveItem(id: string, input: ItemText & { kind: string; paid: boolean }): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const t: ItemText = { name: String(input.name), priceText: String(input.priceText), pages: String(input.pages), compat: String(input.compat), licenseText: String(input.licenseText) };
  const bad = Object.values(itemErrors(t))[0];
  if (bad) return { ok: false, message: bad };
  if (input.kind !== "템플릿" && input.kind !== "플러그인") return { ok: false, message: "종류를 골라 주세요" };
  const { data, error } = await (await supabaseServer()).from("bench_items").update({
    name: t.name.trim(), kind: input.kind, paid: !!input.paid, price_text: input.paid ? t.priceText.trim() : "",
    pages: input.kind === "템플릿" && t.pages.trim() ? Number(t.pages) : null, compat: input.kind === "플러그인" ? t.compat.trim() : "",
    license_text: t.licenseText.trim(), updated_at: new Date().toISOString(),
  }).eq("id", String(id)).select("id");
  if (error) { console.error("saveItem", error.message); return FAIL; }
  if (!data.length) return { ok: false, message: "이 상품은 이미 지워졌어요" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export type AssetInput = AssetText & { kind: string; commercial: boolean; redistribute: boolean; file: { path: string; name: string } | "keep" | null };
export async function saveAsset(itemId: string, assetId: string | null, input: AssetInput): Promise<Result> {
  const user = await currentUser();
  if (!user) return LOGIN;
  const t: AssetText = { name: String(input.name), qty: String(input.qty), license: String(input.license), evidence: String(input.evidence), expiresAt: String(input.expiresAt) };
  const bad = Object.values(assetErrors(t))[0];
  if (bad) return { ok: false, message: bad };
  if (!["글꼴", "이미지", "아이콘"].includes(input.kind)) return { ok: false, message: "종류를 골라 주세요" };
  const f = input.file;
  if (f && f !== "keep" && !new RegExp(`^${user.id}/[0-9a-f-]{36}\\.(pdf|png|jpg|webp)$`).test(String(f.path))) return FAIL;
  const row = {
    name: t.name.trim(), kind: input.kind, qty: Number(t.qty), license: t.license.trim(), evidence: t.evidence.trim(),
    commercial: !!input.commercial, redistribute: !!input.redistribute, expires_at: t.expiresAt || null,
    ...(f === "keep" ? {} : { file_path: f?.path ?? null, file_name: f ? String(f.name).slice(0, 200) : null }),
  };
  const sb = await supabaseServer();
  if (!assetId) {
    const { error } = await sb.from("bench_assets").insert({ ...row, item_id: String(itemId) });
    if (error) { console.error("saveAsset", error.message); return FAIL; }
  } else {
    const { data: old, error: readError } = await sb.from("bench_assets").select("file_path").eq("id", String(assetId)).maybeSingle();
    if (readError) { console.error("saveAsset read", readError.message); return FAIL; }
    const { data, error } = await sb.from("bench_assets").update(row).eq("id", String(assetId)).select("id");
    if (error) { console.error("saveAsset", error.message); return FAIL; }
    if (!data.length) return { ok: false, message: "이 자산은 이미 지워졌어요" };
    if (f !== "keep") await dropFiles([old?.file_path ?? null]);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteAsset(id: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const { data, error } = await (await supabaseServer()).from("bench_assets").delete().eq("id", String(id)).select("file_path");
  if (error) { console.error("deleteAsset", error.message); return { ok: false, message: "지우지 못했어요. 잠시 후 다시 눌러 주세요." }; }
  await dropFiles(data.map((d) => d.file_path));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 다른 상품에 적은 자산을 복사한다. 사본 파일도 따로 복사해, 원래 상품을 지워도 남는다. */
export async function importAssets(itemId: string, ids: string[]): Promise<Result> {
  const user = await currentUser();
  if (!user) return LOGIN;
  if (!Array.isArray(ids) || !ids.length || ids.length > 50) return { ok: false, message: "가져올 자산을 50개 안으로 골라 주세요" };
  const sb = await supabaseServer();
  const { data, error } = await sb.from("bench_assets").select("name,kind,qty,license,evidence,commercial,redistribute,expires_at,file_path,file_name").in("id", ids.map(String));
  if (error || !data.length) { if (error) console.error("importAssets", error.message); return { ok: false, message: "가져오지 못했어요. 잠시 후 다시 눌러 주세요." }; }
  const made: string[] = [];
  const rows = [];
  for (const a of data) {
    let file_path: string | null = null;
    if (a.file_path) {
      file_path = `${user.id}/${crypto.randomUUID()}.${a.file_path.split(".").pop()}`;
      const r = await sb.storage.from(BUCKET).copy(a.file_path, file_path);
      if (r.error) { console.error("importAssets copy", r.error.message); await dropFiles(made); return { ok: false, message: `'${a.name}'의 사본을 복사하지 못했어요. 다시 눌러 주세요.` }; }
      made.push(file_path);
    }
    rows.push({ ...a, file_path, item_id: String(itemId) });
  }
  const ins = await sb.from("bench_assets").insert(rows);
  if (ins.error) { console.error("importAssets insert", ins.error.message); await dropFiles(made); return FAIL; }
  revalidatePath("/", "layout");
  return { ok: true };
}

async function updateItem(id: string, row: Record<string, unknown>): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const { data, error } = await (await supabaseServer()).from("bench_items").update({ ...row, updated_at: new Date().toISOString() }).eq("id", String(id)).select("id");
  if (error) { console.error("updateItem", error.message); return FAIL; }
  if (!data.length) return { ok: false, message: "이 상품은 이미 지워졌어요" };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 데모를 읽어 검사하고 결과를 저장한다. 읽지 못하면 이전 결과를 그대로 둔다. */
export async function runScan(id: string, rawUrl: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const url = cleanDemoUrl(String(rawUrl));
  if (!url) return { ok: false, message: "Framer에 게시한 주소를 적어 주세요 (예: my-shop.framer.website)" };
  const { data: old, error } = await (await supabaseServer()).from("bench_items").select("demo_url,scan,demo_confirm").eq("id", String(id)).maybeSingle();
  if (error) { console.error("runScan read", error.message); return FAIL; }
  if (!old) return { ok: false, message: "이 상품은 이미 지워졌어요" };
  if (old.scan && Date.now() - Date.parse(old.scan.at) < 10_000) return { ok: false, message: "방금 검사했어요. 10초 뒤에 다시 눌러 주세요" };
  const r = await scanDemo(url, fetch);
  if (!r.ok) return r;
  // 다른 데모로 바꾸면 눈으로 확인한 것도 처음부터 다시 한다.
  const reset = old.demo_url !== url ? { screens: { desktop: "unchecked", tablet: "unchecked", mobile: "unchecked" }, demo_confirm: {} }
    : JSON.stringify(old.scan?.plain) !== JSON.stringify(r.scan.plain) ? { demo_confirm: { ...old.demo_confirm, plain: false } } : {};
  return updateItem(id, { demo_url: url, scan: r.scan, ...reset });
}

export async function saveScreens(id: string, s: Record<ScreenKey, ScreenState>): Promise<Result> {
  const ok = (v: unknown) => v === "ok" || v === "broken" || v === "unchecked";
  if (!ok(s?.desktop) || !ok(s?.tablet) || !ok(s?.mobile)) return FAIL;
  return updateItem(id, { screens: { desktop: s.desktop, tablet: s.tablet, mobile: s.mobile } });
}

export async function saveConfirm(id: string, c: DemoConfirm): Promise<Result> {
  return updateItem(id, { demo_confirm: { plain: !!c?.plain, name: !!c?.name, photo: !!c?.photo, brand: !!c?.brand } });
}

export async function saveContrast(id: string, list: ContrastSample[]): Promise<Result> {
  if (!Array.isArray(list) || list.length > 20) return { ok: false, message: "글자 색은 20개까지 적을 수 있어요" };
  const rows: ContrastSample[] = [];
  for (const c of list) {
    const t = { name: String(c?.name), fg: String(c?.fg), bg: String(c?.bg) };
    const bad = Object.values(contrastErrors(t))[0];
    if (bad) return { ok: false, message: bad };
    rows.push({ name: t.name.trim(), fg: cleanHex(t.fg), bg: cleanHex(t.bg), large: !!c.large });
  }
  return updateItem(id, { contrast: rows });
}

/** 플러그인만 데모를 뺄 수 있다. 템플릿은 데모 검사가 꼭 필요하다. */
export async function dropDemo(id: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const { data, error } = await (await supabaseServer()).from("bench_items").select("kind").eq("id", String(id)).maybeSingle();
  if (error) { console.error("dropDemo", error.message); return FAIL; }
  if (data?.kind !== "플러그인") return { ok: false, message: "템플릿은 데모를 검사해야 해요" };
  return updateItem(id, { demo_url: "", scan: null, demo_confirm: {}, screens: { desktop: "unchecked", tablet: "unchecked", mobile: "unchecked" } });
}
