import { NextResponse } from "next/server";
import { anon } from "@/lib/store";
export const dynamic = "force-dynamic";
/** 매일 새벽 Vercel이 부른다. 보관 기한이 지난 문의·의뢰·가맹점 주문만 지우므로 누가 불러도 해가 없다. */
export async function GET() {
  const [a, b] = await Promise.all([anon().rpc("bench_purge"), anon().rpc("bench_shop_purge")]), error = a.error ?? b.error;
  if (error) { console.error("bench_purge", error.message); return NextResponse.json({ ok: false }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
