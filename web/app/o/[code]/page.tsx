import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { PageHead } from "@/components/ui";
import { won } from "@/lib/order";
import { CARRIERS, whenText } from "@/lib/shop";
import { orderByCode, shopByPub, site, trackOf } from "@/lib/shopserver";
// 이 주소를 아는 사람만 볼 수 있다. 검색에 나오지 않게 하고 바깥으로 주소가 새지 않게 한다.
export const metadata = { title: "내 주문", robots: { index: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string; wait?: string; paymentKey?: string; orderId?: string; amount?: string }> }) {
  const o = await orderByCode((await params).code), q = await searchParams;
  if (!o) notFound();
  const s = await shopByPub(o.pub), d = o.detail, track = s && o.status !== "접수" ? await trackOf(s, o.carrier, o.invoice) : null, demo = o.code === "demo";
  const say = { "결제 중": "결제를 확인하고 있어요", 접수: "주문을 받았어요", 준비: d.way === "찾아가기" ? "준비를 마쳤어요" : "상품을 보냈어요", 완료: "주문이 완료됐어요", 취소: "취소된 주문이에요" }[o.status];
  return <div className="store"><main id="main" className="main"><PageHead title={say}><p className="store-lead">{s?.name ?? ""} · 주문번호 {o.no}</p></PageHead>
    {demo && <p className="hintbox gap-b">견본 주문이에요. 실제로는 주문한 손님에게 이 화면 주소가 가요.</p>}
    {o.status === "결제 중" && <section className="card form gap-b"><h2>아직 결제가 확인되지 않았어요</h2><p>{q.wait ? "결제 회사와 연결이 늦어지고 있어요. 아래 버튼을 한 번 더 눌러 주세요. 돈은 한 번만 나가요." : "결제를 마치지 않았다면 다시 주문해 주세요."}</p><a className="btn" href={q.wait && q.paymentKey ? `/api/shop/confirm?${new URLSearchParams({ paymentKey: q.paymentKey, orderId: o.code, amount: q.amount ?? "" })}` : `/s/${o.pub}`}>{q.wait ? "결제 다시 확인하기" : "다시 주문하기"}</a></section>}
    <div className="cols">
      <div className="stack">
        {o.invoice && <section className="card"><h2>{CARRIERS[o.carrier] ?? "택배"} {demo ? "0000-0000-0000" : o.invoice}</h2>{track ? <ol className="trail">{track.steps.map((x, i) => <li key={i}><b>{x.what}</b><span>{x.where}</span><span className="meta">{x.at}</span></li>)}</ol> : <p className="gap">{s?.live.includes("tracking") ? "택배 회사가 물건을 받으면 여기에 보여요. 보통 저녁 뒤에 나와요." : "택배 회사 홈페이지에서 이 번호로 찾아보세요."}</p>}</section>}
        <section className="card"><h2>주문한 것</h2><ul className="sold">{d.lines.map((l) => <li key={l.name}><span>{l.name} {l.n}개</span><b>{won(l.sum)}</b></li>)}</ul><p className="price gap"><span>{o.paid ? "결제한 금액" : "가게에서 낼 금액"}</span><b>{won(o.amount)}</b></p>{o.receipt.startsWith("https://") && <a className="filelink" href={o.receipt} target="_blank" rel="noopener noreferrer">영수증 보기<Icon name="out" size={18} /></a>}</section>
      </div>
      <div className="stack">
        <section className="card"><h2>받는 방법</h2><dl><dt>방법</dt><dd>{d.way}</dd>{d.when && <><dt>{d.way === "찾아가기" ? "찾는 때" : "도착"}</dt><dd>{whenText(d.when)}</dd></>}{d.to && <><dt>받는 곳</dt><dd>{d.to}</dd></>}{d.addr && <><dt>주소</dt><dd>{d.addr}</dd></>}{d.ribbon && <><dt>리본 문구</dt><dd>{d.ribbon}</dd></>}{d.from && <><dt>보내는 분</dt><dd>{d.from}</dd></>}{d.memo && <><dt>요청</dt><dd>{d.memo}</dd></>}</dl></section>
        {!demo && <section className="card form"><h2>이 주소를 저장해 두세요</h2><p>주문 상태를 여기에서 볼 수 있어요. 주소를 아는 사람은 누구나 볼 수 있으니 다른 곳에 올리지 마세요.</p><CopyButton text={`${site()}/o/${o.code}`} label="내 주문 주소 복사" /></section>}
      </div>
    </div></main></div>;
}
