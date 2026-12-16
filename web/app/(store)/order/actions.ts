"use server";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/actions";
import { FIELDS, KINDS, lines, MOODS, needsErrors, PAGES, type Check, type Needs, type NeedsText } from "@/lib/order";
import { publicCatalog } from "@/lib/catalog";
import { billOf } from "@/lib/plugins";
import { anon, storeSamples } from "@/lib/store";

const FAIL = { ok: false as const, message: "보내지 못했어요. 잠시 후 다시 눌러 주세요" };
const MOVED = { ok: false as const, message: "그 사이 내용이 바뀌었어요. 화면을 새로 열어 확인해 주세요" };
const TOKEN = /^[0-9a-f]{32}$/;

export async function sendOrder(i: NeedsText & { kind: string; field: string; like: string; pages: string[]; mood: string; due: string; website: string; plugins: string[] }): Promise<{ ok: true; token: string } | { ok: false; message: string }> {
  if (i.website) return FAIL;
  const t: NeedsText = { title: String(i.title), goal: String(i.goal), must: String(i.must), email: String(i.email), agree: !!i.agree };
  const bad = Object.values(needsErrors(t))[0];
  if (bad) return { ok: false, message: bad };
  const pick = <T extends string>(list: readonly T[], v: unknown) => list.find((x) => x === v) ?? list[0];
  const needs: Needs = {
    kind: pick(KINDS, i.kind), field: pick(FIELDS, i.field), mood: pick(MOODS, i.mood), like: i.like ? ((await storeSamples())?.find((s) => s.name === i.like)?.name ?? "") : "",
    goal: t.goal.trim(), must: lines(t.must), pages: Array.isArray(i.pages) ? PAGES.filter((p) => i.pages.includes(p)) : [], due: /^\d{4}-\d{2}-\d{2}$/.test(String(i.due)) ? String(i.due) : "",
  };
  // 금액은 화면이 보낸 것을 쓰지 않고 지금 등록된 값으로 다시 계산해 사본을 남긴다.
  if (Array.isArray(i.plugins) && i.plugins.length) { const c = await publicCatalog(); if (!c) return FAIL; const b = billOf(i.plugins.map(String), c); if (b.picked.length) needs.plugins = { picked: b.picked, total: b.total, monthly: b.monthly, pack: b.total < b.sum ? b.pack : "" }; }
  const { data, error } = await anon().rpc("bench_order_new", { p_title: t.title, p_email: t.email, p_needs: needs });
  if (error) { console.error("bench_order_new", error.message); return FAIL; }
  const r = data as { say: string; token?: string };
  if (r.say === "ok" && r.token) return { ok: true, token: r.token };
  return { ok: false, message: r.say === "busy" ? "오늘은 의뢰가 많이 들어왔어요. 내일 다시 보내 주세요" : "적은 내용을 다시 확인해 주세요" };
}

export async function agreeQuote(token: string, quoteNo: number): Promise<Result> {
  if (!TOKEN.test(String(token))) return MOVED;
  const { data, error } = await anon().rpc("bench_order_agree", { p_token: token, p_quote: Number(quoteNo) });
  if (error) { console.error("bench_order_agree", error.message); return FAIL; }
  revalidatePath("/", "layout");
  return data === "ok" ? { ok: true } : MOVED;
}

export async function sendTest(token: string, round: number, marks: Check[]): Promise<Result> {
  if (!TOKEN.test(String(token)) || !Array.isArray(marks)) return MOVED;
  const { data, error } = await anon().rpc("bench_order_test", { p_token: token, p_round: Number(round), p_marks: marks.map((m) => ({ state: String(m.state), note: String(m.note) })) });
  if (error) { console.error("bench_order_test", error.message); return FAIL; }
  revalidatePath("/", "layout");
  return data === "fix" || data === "accepted" ? { ok: true } : data === "bad" ? { ok: false, message: "모든 항목을 고르고, 고칠 것은 이유를 적어 주세요" } : MOVED;
}
