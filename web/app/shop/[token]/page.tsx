import { notFound } from "next/navigation";
import { PageHead, Progress } from "@/components/ui";
import { BASIC, inputErrors, MODULES } from "@/lib/shop";
import { ordersOf, shopByToken, site } from "@/lib/shopserver";
import { Basic, ModuleCard } from "./Setup";
import { Orders } from "./Orders";
// 가맹점 전용 주소. 로그인 대신 긴 주소로 들어온다.
export const metadata = { title: "가게 관리", robots: { index: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ tab?: string }> }) {
  const s = await shopByToken((await params).token), tab = (await searchParams).tab;
  if (!s) notFound();
  const mods = MODULES.filter((m) => s.allowed.includes(m.slug)), sells = mods.some((m) => m.needsOrder), basic = !Object.keys(inputErrors(BASIC, s.settings)).length;
  const list = sells ? await ordersOf(s.token) : [], todo = list.filter((o) => o.status === "접수" || o.status === "준비").length, orders = sells && tab === "orders";
  return <div className="store"><main id="main" className="main"><PageHead title={s.name} note={`가게 번호 ${s.pub}`}><p className="store-lead">{orders ? "들어온 주문을 보고 상태를 바꿔요. 바꾸면 손님에게 알림이 가요." : "빈칸을 채우고 켜면 홈페이지에 바로 보여요. 바꾼 것도 바로 반영돼요."}</p></PageHead>
    {sells && <nav className="filters" aria-label="가게 관리"><a className={orders ? "" : "on"} href="?tab=set">설정</a><a className={orders ? "on" : ""} href="?tab=orders">주문{todo ? ` ${todo}` : ""}</a></nav>}
    {!s.open && <p className="hintbox gap-b" role="alert">판짜기공방에서 잠시 멈춘 가게예요. 홈페이지에는 보이지 않아요.</p>}
    {orders ? <Orders token={s.token} list={list} talk={s.live.includes("alimtalk")} fax={s.live.includes("fax-order")} /> : <>
      <Progress label="켜진 플러그인" done={s.live.filter((x) => s.allowed.includes(x)).length} total={mods.length} />
      <div className="cols after">{sells && <Basic token={s.token} first={s.settings} done={basic} page={`${site()}/s/${s.pub}`} />}{mods.map((m) => <ModuleCard key={m.slug} token={s.token} pub={s.pub} site={site()} slug={m.slug} first={Object.fromEntries(m.inputs.filter((i) => !i.secret).map((i) => [i.k, s.settings[i.k] ?? ""]))} kept={m.inputs.filter((i) => i.secret && s.secrets[i.k]).map((i) => i.k)} on={s.live.includes(m.slug)} />)}</div></>}
  </main></div>;
}
