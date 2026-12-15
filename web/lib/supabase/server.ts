import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SB_KEY, SB_URL } from "./env";

export const supabaseServer = cache(async () => {
  const store = await cookies();
  return createServerClient(SB_URL, SB_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); }
        catch { /* 화면을 그리는 중에는 쿠키를 쓸 수 없다. 갱신은 proxy.ts가 맡는다. */ }
      },
    },
  });
});

/** 서명을 확인한 로그인 사용자. 없으면 null. */
export const currentUser = cache(async () => {
  const { data } = await (await supabaseServer()).auth.getClaims();
  return data ? { id: data.claims.sub, email: String(data.claims.email ?? "") } : null;
});
