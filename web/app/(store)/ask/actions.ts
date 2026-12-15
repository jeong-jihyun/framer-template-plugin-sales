"use server";
import { SHOWCASE, TOPICS } from "@/lib/showcase";
import { anon } from "@/lib/store";
import { askErrors } from "@/lib/validate";
import type { Result } from "@/app/actions";

const SAY: Record<string, string> = {
  bad: "적은 내용을 다시 확인해 주세요", gone: "이 상품은 지금 판매하지 않아요. 상품을 다시 골라 주세요",
  busy: "짧은 시간에 문의가 많이 들어왔어요. 한 시간 뒤에 다시 보내 주세요",
};
export async function sendAsk(input: { t: string; topic: string; email: string; body: string; agree: boolean; website: string }): Promise<Result> {
  if (input.website) return { ok: true }; // 사람에게 보이지 않는 칸을 채운 자동 프로그램
  const bad = Object.values(askErrors({ email: String(input.email), body: String(input.body), agree: !!input.agree }))[0];
  if (bad) return { ok: false, message: bad };
  if (!TOPICS.includes(input.topic as never)) return { ok: false, message: SAY.bad };
  const sample = SHOWCASE.find((s) => s.slug === input.t);
  const item = !sample && /^[0-9a-f-]{36}$/.test(String(input.t)) ? input.t : null;
  const { data, error } = await anon().rpc("bench_inquire", { p_item: item, p_about: sample ? `${sample.name} (견본)` : "", p_topic: input.topic, p_email: String(input.email), p_body: String(input.body) });
  if (error) { console.error("bench_inquire", error.message); return { ok: false, message: "보내지 못했어요. 잠시 후 다시 눌러 주세요" }; }
  return data === "ok" ? { ok: true } : { ok: false, message: SAY[String(data)] ?? SAY.bad };
}
