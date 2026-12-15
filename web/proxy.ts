import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SB_KEY, SB_URL } from "@/lib/supabase/env";

/** 로그인 시간이 지나면 새 쿠키로 갈아 준다. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  const sb = createServerClient(SB_URL, SB_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await sb.auth.getClaims();
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg|.*\\.(?:png|webp|woff2)$).*)"] };
