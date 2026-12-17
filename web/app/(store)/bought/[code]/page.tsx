import Link from "next/link";
import { notFound } from "next/navigation";
import { CodeCopy } from "@/components/CodeCopy";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { PageHead } from "@/components/ui";
import { buyByCode, opened } from "@/lib/buy";
import { seoulDate } from "@/lib/data";
import { won } from "@/lib/order";
import { moduleOf } from "@/lib/shop";
import { site } from "@/lib/shopserver";
// 이 주소를 아는 사람만 볼 수 있다. 검색에 나오지 않게 하고 바깥으로 주소가 새지 않게 한다.
export const metadata = { title: "산 것 받기", robots: { index: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ paymentKey?: string; amount?: string }> }) {
  const b = await buyByCode((await params).code), q = await searchParams;
  if (!b) notFound();
  if (b.status !== "완료") return <><PageHead title="결제를 확인하고 있어요" /><section className="card form"><h2>아직 결제가 확인되지 않았어요</h2>{q.paymentKey ? <><p>결제 회사와 연결이 늦어지고 있어요. 아래 버튼을 한 번 더 눌러 주세요. 돈은 한 번만 나가요.</p><a className="btn" href={`/api/buy/confirm?${new URLSearchParams({ paymentKey: q.paymentKey, orderId: b.code, amount: q.amount ?? "" })}`}>결제 다시 확인하기</a></> : <><p>결제를 마치지 않았다면 다시 사 주세요.</p><Link className="btn" href="/">상품 보기</Link></>}</section></>;
  const open = await opened(b), links = b.lines.filter((l) => !moduleOf(l.slug)), mods = b.lines.filter((l) => moduleOf(l.slug)), off = b.lines.reduce((n, l) => n + l.price, 0) - b.amount;
  return <><PageHead title={b.test ? "시험 결제를 마쳤어요" : b.amount ? "결제를 마쳤어요" : "받을 준비가 됐어요"}><p className="store-lead">{b.test ? "돈은 나가지 않았어요. 실제로 사면 이 화면에서 바로 받아요." : "아래 순서대로 내 Framer에 넣으면 돼요."}</p></PageHead>
    {b.test && <p className="hintbox gap-b">{open ? "상점 주인으로 로그인해 있어서 실제 링크가 보여요. 손님에게는 시험 결제에서 링크가 보이지 않아요." : "시험 결제라서 실제 복사 링크는 나오지 않아요."}</p>}
    <div className="product even"><div className="stack">
      {links.map((l) => <section key={`${l.item_id}${l.slug}`} className="card form"><h2>{l.name}</h2><ol className="num"><li>아래 버튼으로 Framer를 열어요. 로그인하라고 하면 내 계정으로 해요.</li><li>{l.copy_url.includes("/m/") ? "주소를 복사해 Framer 화면에 붙여 넣으면 부품이 놓여요." : "내 계정으로 복사하는 버튼을 누르면 사본이 생겨요."}</li><li>글과 사진을 바꾸고 게시해요.</li></ol>
        {open ? <><a className="btn" href={l.copy_url} target="_blank" rel="noopener noreferrer">내 Framer로 복사하기<Icon name="out" size={18} /></a><CopyButton text={l.copy_url} label="링크 주소 복사" /></> : <button type="button" className="btn" disabled>내 Framer로 복사하기 (시험이라 잠겨 있어요)</button>}</section>)}
      {mods.length > 0 && <section className="card form"><h2>{mods.map((m) => m.name).join(", ")} 켜기</h2><ol className="num"><li>설정 화면에서 빈칸을 채우고 하나씩 켜요. 무엇을 넣는지는 화면에 적혀 있어요.</li><li>아래 코드를 복사해 Framer의 Assets → Code → Create Code File에 붙여 넣어요.</li><li>생긴 부품을 화면에 놓고, 설정 화면에 나온 가게 번호와 종류를 골라요.</li></ol>
        {b.shop_token ? <><a className="btn" href={`/shop/${b.shop_token}`}>{b.shop_name} 설정 화면 열기</a><CopyButton text={`${site()}/shop/${b.shop_token}`} label="설정 화면 주소 복사" /></> : <button type="button" className="btn" disabled>설정 화면 열기 (시험이라 잠겨 있어요)</button>}<CodeCopy src="/parts/src/layout-bench-plugin.txt" /></section>}
    </div><div className="stack">
      <section className="card"><h2>산 것</h2><ul className="sold">{b.lines.map((l) => <li key={`${l.item_id}${l.slug}`}><span>{l.name}{l.maker_name && ` (${l.maker_name})`}</span><b>{l.price ? won(l.price) : "무료"}</b></li>)}{off > 0 && <li><span>{b.pack} 묶음</span><b>−{won(off)}</b></li>}</ul><p className="price gap"><span>{b.test ? "시험 결제 금액" : "낸 금액"}</span><b>{won(b.amount)}</b></p><p className="meta">{seoulDate(b.paid_at ?? b.created_at)}</p>{b.receipt.startsWith("https://") && <a className="filelink" href={b.receipt} target="_blank" rel="noopener noreferrer">영수증 보기<Icon name="out" size={18} /></a>}</section>
      <section className="card form"><h2>이 주소를 저장해 두세요</h2><p>언제든 다시 받을 수 있어요. 주소를 아는 사람은 누구나 볼 수 있으니 다른 곳에 올리지 마세요.</p><CopyButton text={`${site()}/bought/${b.code}`} label="이 화면 주소 복사" /><Link className="btn quiet" href="/ask">문의하기</Link></section>
    </div></div></>;
}
