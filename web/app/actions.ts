"use server";
import { revalidatePath } from "next/cache";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { goalError, itemNameError } from "@/lib/validate";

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
  const { error } = await (await supabaseServer()).from("bench_items").delete().eq("id", String(id));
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
