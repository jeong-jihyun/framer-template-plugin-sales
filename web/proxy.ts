import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SB_KEY, SB_URL } from "@/lib/supabase/env";

/** 로그인 시간이 지나면 새 쿠키로 갈아 준다. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const signed = request.cookies.getAll().some((c) => c.name.startsWith("sb-")), inside = /^\/(admin|evidence)(\/|$)/.test(request.nextUrl.pathname);
  // 관리 화면은 진짜로 로그인한 사람이 아니면 없는 쪽으로 답한다. 있다는 것도 알리지 않는다. 주인과 제작자는 /login으로 들어온다.
  const hide = () => NextResponse.rewrite(new URL("/no-such-page", request.url));
  if (!signed && inside) return hide();
  if (!signed) return response;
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
  const { data } = await sb.auth.getClaims();
  if (inside && !data?.claims) return hide();
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg|.*\\.(?:png|webp|woff2)$).*)"] };
