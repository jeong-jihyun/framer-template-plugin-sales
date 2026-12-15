import "server-only";
import type { Check, Needs, Status } from "./order";
import { currentUser, supabaseServer } from "./supabase/server";
export type Order = { id: string; token: string; status: Status; email: string; title: string; needs: Needs; amount: number | null; deposit: number | null; dueOn: string; revisions: number; payNote: string; checks: Check[]; quoteNo: number; round: number; brief: string; aiState: string; demoUrl: string; deliverUrl: string; createdAt: string; acceptedAt: string | null };
export async function loadOrders(id?: string): Promise<Order[]> {
  if (!(await currentUser())) return [];
  let q = (await supabaseServer()).from("bench_orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (id) q = q.eq("id", id);
  const { data, error } = await q;
  if (error) throw new Error(`의뢰를 불러오지 못했습니다: ${error.message}`);
  return data.map((r) => ({ id: r.id, token: r.token, status: r.status, email: r.email, title: r.title, needs: r.needs, amount: r.amount, deposit: r.deposit, dueOn: r.due_on ?? "", revisions: r.revisions, payNote: r.pay_note, checks: r.checks, quoteNo: r.quote_no, round: r.round, brief: r.brief, aiState: r.ai_state, demoUrl: r.demo_url, deliverUrl: r.deliver_url, createdAt: r.created_at, acceptedAt: r.accepted_at }));
}
