import { NextResponse } from "next/server";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

/** 사본 파일은 비공개다. 본인 자산인지 DB가 확인한 뒤 1분짜리 주소로 보낸다. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await currentUser())) return NextResponse.redirect(new URL("/login", request.url));
  const sb = await supabaseServer();
  const { data } = await sb.from("bench_assets").select("file_path").eq("id", id).maybeSingle();
  const signed = data?.file_path ? await sb.storage.from("bench-evidence").createSignedUrl(data.file_path, 60) : null;
  if (!signed?.data) return new NextResponse("사본 파일을 찾지 못했어요.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return NextResponse.redirect(signed.data.signedUrl, { headers: { "cache-control": "no-store" } });
}
