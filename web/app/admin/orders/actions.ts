"use server";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/actions";
import { seoulDate } from "@/lib/data";
import { buildBrief, cleanDeliverUrl, cleanTestUrl, lines, quoteErrors, type QuoteText, type Status } from "@/lib/order";
import { loadOrders, type Order } from "@/lib/orders";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

const no = (message: string): Result => ({ ok: false, message });
/** 정해진 상태에서만 바꾼다. 그 사이 손님이 눌러 상태가 바뀌었으면 덮어쓰지 않는다. */
async function move(id: string, from: Status[], make: (o: Order) => Record<string, unknown> | string): Promise<Result> {
  if (!(await currentUser())) return no("로그인 시간이 지났어요. 다시 로그인해 주세요.");
  const [o] = await loadOrders(String(id));
  if (!o) return no("이 의뢰는 이미 지워졌어요");
  const row = from.includes(o.status) ? make(o) : "그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요";
  if (typeof row === "string") return no(row);
  const { data, error } = await (await supabaseServer()).from("bench_orders").update(row).eq("id", o.id).eq("status", o.status).eq("round", o.round).select("id");
  if (error) { console.error("order move", error.message); return no("저장하지 못했어요. 잠시 후 다시 눌러 주세요."); }
  revalidatePath("/", "layout");
  return data.length ? { ok: true } : no("그 사이 상태가 바뀌었어요. 화면을 새로 열어 주세요");
}
const briefOf = (o: Order) => buildBrief({ title: o.title, needs: o.needs, checks: o.checks, due: o.dueOn, round: o.round });

export async function sendQuote(id: string, q: QuoteText): Promise<Result> {
  const bad = Object.values(quoteErrors(q, seoulDate(new Date())))[0];
  if (bad) return no(bad);
  const n = (s: string) => Number(s.replace(/,/g, ""));
  return move(id, ["의뢰", "견적"], (o) => ({ status: "견적", amount: n(q.amount), deposit: n(q.deposit), due_on: q.due, revisions: n(q.revisions), pay_note: q.payNote.trim(), checks: [...new Set(lines(q.checks))].map((text) => ({ text, state: "", note: "" })), quote_no: o.quoteNo + 1 }));
}
/** 착수금을 확인하면 AI 제작 요청이 자동으로 걸린다. */
export async function confirmDeposit(id: string) { return move(id, ["입금대기"], (o) => ({ status: "제작", deposit_at: new Date().toISOString(), brief: briefOf(o), ai_state: "요청" })); }
export async function askAiAgain(id: string) { return move(id, ["제작"], (o) => ({ brief: briefOf(o), ai_state: "요청" })); }
export async function saveBuilt(id: string, raw: string): Promise<Result> {
  const url = cleanTestUrl(String(raw));
  return url ? move(id, ["제작"], () => ({ demo_url: url, ai_state: "끝남" })) : no("Framer나 Vercel에 게시한 시험 주소를 적어 주세요");
}
export async function sendToTest(id: string) { return move(id, ["제작"], (o) => (o.demoUrl && o.aiState === "끝남" ? { status: "시험" } : "시험 주소를 먼저 저장해 주세요")); }
export async function finish(id: string, raw: string): Promise<Result> {
  const url = cleanDeliverUrl(String(raw));
  const at = new Date().toISOString();
  return url ? move(id, ["인수"], () => ({ status: "완료", deliver_url: url, balance_at: at, done_at: at })) : no("Framer의 복사용 링크(Remix Link)를 넣어 주세요");
}
export async function cancelOrder(id: string) { return move(id, ["의뢰", "견적", "입금대기", "제작", "시험"], () => ({ status: "취소", ai_state: "" })); }
