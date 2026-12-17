"use server";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/actions";
import { judgeReleaseReady } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { loadReviews, whoami } from "@/lib/maker";
import { cleanDemoUrl, scanDemo } from "@/lib/scan";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { makerErrors } from "@/lib/validate";

const no = (message: string): Result => ({ ok: false, message });
const LOGIN = no("로그인 시간이 지났어요. 다시 로그인해 주세요."), FAIL = no("저장하지 못했어요. 잠시 후 다시 눌러 주세요.");
const CHANGED = no("그사이 제작자가 상품을 고치거나 거뒀어요. 화면을 새로 열어 주세요.");
const ID = /^[0-9a-f-]{36}$/;
const done = (): Result => { revalidatePath("/", "layout"); return { ok: true }; };

/** 제작자 이름을 정하거나 고친다. */
export async function saveMaker(raw: { name: string; intro: string; agree: boolean }): Promise<Result> {
  const user = await currentUser();
  if (!user) return LOGIN;
  const m = { name: String(raw.name).replace(/\s+/g, " ").trim(), intro: String(raw.intro).trim() }, bad = Object.values(makerErrors(m))[0], me = await whoami();
  if (bad) return no(bad);
  if (me.owner) return no("상점 주인은 제작자로 등록하지 않아도 상품을 팔 수 있어요");
  if (!me.maker && !raw.agree) return no("안내를 읽고 동의해 주세요");
  const t = (await supabaseServer()).from("bench_makers");
  const { error } = me.maker ? await t.update(m).eq("user_id", user.id) : await t.insert(m);
  if (error?.code === "23505") return no("다른 제작자가 쓰는 이름이에요. 다른 이름을 적어 주세요");
  if (error) { console.error("saveMaker", error.message); return FAIL; }
  return done();
}
const SAY: Record<string, string> = { gone: "이 상품은 이미 지워졌어요", maker: "제작자 이름을 먼저 정해 주세요", bad: "소개, 그림, 권리, 파는 곳을 모두 채운 뒤 저장해 주세요", busy: "심사 중인 상품이 10개예요. 결과를 받은 뒤 다시 요청해 주세요" };
/** 심사 요청(on)과 거두기 */
export async function submitItem(id: string, on: boolean): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  if (!ID.test(id)) return FAIL;
  if (on) {
    const ws = await loadWorkspace(), item = ws.items.find((i) => i.id === id);
    if (!item) return no(SAY.gone);
    const j = judgeReleaseReady(item, ws.today);
    if (!j.ready) return no(`판매 전 점검을 마쳐 주세요: ${j.reasons[0].text}`);
  }
  const { data, error } = await (await supabaseServer()).rpc("bench_item_submit", { p_item: id, p_on: !!on });
  if (error) { console.error("submitItem", error.message); return FAIL; }
  return data === "ok" ? done() : no(SAY[String(data)] ?? SAY.bad);
}
/** 관리자 심사. 승인할 때는 데모를 지금 다시 읽어, 개인정보가 있으면 예외 없이 막는다. */
export async function reviewItem(id: string, ok: boolean, note: string, seen: string): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const why = String(note).trim();
  if (!ok && (!why || [...why].length > 500)) return no("제작자가 무엇을 고치면 되는지 500자 안으로 적어 주세요");
  const r = await loadReviews(), item = r?.items.find((i) => i.id === id);
  if (!r) return no("관리자만 할 수 있어요");
  if (!item) return CHANGED;
  if (ok) {
    const url = item.demo_url ? cleanDemoUrl(item.demo_url) : "";
    if (url === null || (!url && item.kind === "템플릿")) return no("데모 주소가 없어 승인할 수 없어요. 돌려보내 주세요");
    if (url) {
      const s = await scanDemo(url, fetch);
      if (!s.ok) return no(`데모를 읽지 못해 승인하지 않았어요: ${s.message}`);
      if (s.scan.personal.length) return no(`데모에 개인정보로 보이는 글이 ${s.scan.personal.length}곳 있어 승인할 수 없어요. 돌려보내 주세요`);
      if (s.scan.broken.length + s.scan.empty.length) return no(`데모에 깨진 링크나 빈 버튼이 ${s.scan.broken.length + s.scan.empty.length}개 있어 승인할 수 없어요. 돌려보내 주세요`);
      if (s.scan.unknown.length) return no("데모에 읽지 못한 쪽이 있어 승인하지 않았어요. 잠시 후 다시 눌러 주세요");
    }
  }
  const { data, error } = await (await supabaseServer()).rpc("bench_review_set", { p_item: id, p_ok: ok, p_note: why, p_seen: String(seen) });
  if (error) { console.error("reviewItem", error.message); return FAIL; }
  return data === "ok" ? done() : CHANGED;
}
export async function blockMaker(id: string, on: boolean): Promise<Result> {
  if (!(await currentUser())) return LOGIN;
  const { data, error } = ID.test(id) ? await (await supabaseServer()).rpc("bench_maker_block", { p_user: id, p_on: !!on }) : { data: false, error: null };
  if (error || !data) { if (error) console.error("blockMaker", error.message); return FAIL; }
  return done();
}
