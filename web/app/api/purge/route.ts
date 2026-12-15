import { NextResponse } from "next/server";
import { anon } from "@/lib/store";
export const dynamic = "force-dynamic";
/** 매일 새벽 Vercel이 부른다. 보관 기한이 지난 문의만 지우므로 누가 불러도 해가 없다. */
export async function GET() {
  const { error } = await anon().rpc("bench_purge");
  if (error) { console.error("bench_purge", error.message); return NextResponse.json({ ok: false }, { status: 500 }); }
  return NextResponse.json({ ok: true });
}
