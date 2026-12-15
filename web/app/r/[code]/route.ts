import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { referralUrl } from "@/lib/referral";
import { SB_KEY, SB_URL } from "@/lib/supabase/env";

// 글을 공유할 때 미리보기를 만드는 프로그램은 사람이 누른 것이 아니므로 세지 않는다.
const BOT = /bot|crawl|spider|preview|facebookexternalhit|kakaotalk-scrap|slurp|embedly|curl|wget|headless|monitor/i;

/** 짧은 추천 주소. 횟수만 더하고 바로 Framer로 보낸다. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const gone = () => new NextResponse("지워졌거나 없는 링크예요.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (!/^[0-9a-f]{10}$/.test(code)) return gone();
  const ua = request.headers.get("user-agent") ?? "";
  const prefetch = /prefetch/i.test(request.headers.get("sec-purpose") ?? request.headers.get("purpose") ?? "");
  const { data, error } = await createClient(SB_URL, SB_KEY, { auth: { persistSession: false } }).rpc("bench_click", { p_code: code, p_count: !!ua && !BOT.test(ua) && !prefetch });
  if (error) { console.error("bench_click", error.message); return new NextResponse("잠시 후 다시 눌러 주세요.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } }); }
  const to = data ? referralUrl(String(data)) : null;
  return to ? NextResponse.redirect(to, { status: 302, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } }) : gone();
}
export const HEAD = () => new NextResponse(null, { status: 204 });
