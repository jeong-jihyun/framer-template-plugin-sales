import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { Steps } from "@/components/Steps";
import { PickedPlugins } from "@/components/PickedPlugins";
import { PageHead } from "@/components/ui";
import { won, type Check, type Needs, type Status } from "@/lib/order";
import { seoulDate } from "@/lib/data";
import { anon } from "@/lib/store";
import { Agree, TestForm } from "./Customer";

// 이 주소를 아는 사람만 볼 수 있다. 검색에 나오지 않게 하고, 바깥 링크를 눌러도 주소가 새지 않게 한다.
export const metadata = { title: "내 의뢰", robots: { index: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";
type View = { status: Status; title: string; needs: Needs; amount: number | null; deposit: number | null; due_on: string | null; revisions: number; checks: Check[]; quote_no: number; round: number; pay_note: string; demo_url: string; deliver_url: string; created_at: string; agreed_at: string | null; accepted_at: string | null; done_at: string | null };

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{32}$/.test(token)) notFound();
  const { data, error } = await anon().rpc("bench_order_get", { p_token: token });
  if (error) throw new Error(`의뢰를 불러오지 못했습니다: ${error.message}`);
  if (!data) notFound();
  const o = data as View, fresh = (await searchParams).new === "1" && o.status === "의뢰";
  const link = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}/order/${token}`;
  const rest = (o.amount ?? 0) - (o.deposit ?? 0);
  const Pay = ({ what, n }: { what: string; n: number }) => <><p className="price"><span>{what}</span><b>{won(n)}</b></p><p className="quote">{o.pay_note || "보내실 곳은 메일로 알려 드려요."}</p></>;
  return (
    <>
      <PageHead title={o.title}><p className="store-lead">{o.needs.field} · {o.needs.kind} 의뢰</p></PageHead>
      {o.status !== "취소" && <Steps status={o.status} />}
      {fresh && <section className="card form after"><h2>이 주소를 꼭 저장해 주세요</h2><p>견적 동의, 시험, 인수를 모두 이 화면에서 해요. 로그인은 필요 없어요. 주소를 아는 사람은 누구나 볼 수 있으니 다른 곳에 올리지 마세요.</p><p className="code-link">{link}</p><CopyButton text={link} label="내 의뢰 주소 복사" /></section>}
      <div className="cols after">
        <section className={`card form ${o.status === "완료" ? "lime" : ""}`}>
          {o.status === "의뢰" && <><h2>견적을 준비하고 있어요</h2><p>적어 주신 메일로 견적이 준비됐다고 알려 드려요.</p></>}
          {o.status === "견적" && <><h2>견적을 확인해 주세요</h2><dl><dt>전체 금액</dt><dd><b>{won(o.amount!)}</b></dd><dt>착수금</dt><dd>{won(o.deposit!)}</dd><dt>잔금</dt><dd>{won(rest)} (인수한 뒤)</dd><dt>완성 날짜</dt><dd>{o.due_on}</dd><dt>무료 수정</dt><dd>{o.revisions}번</dd></dl><p className="meta">오른쪽이나 아래의 시험 항목을 모두 통과해야 인수가 끝나요. 빠진 것이 있으면 동의하기 전에 메일로 알려 주세요.</p><Agree token={token} quoteNo={o.quote_no} /></>}
          {o.status === "입금대기" && <><h2>{o.deposit ? "착수금을 보내 주세요" : "곧 제작을 시작해요"}</h2>{!!o.deposit && <Pay what="착수금" n={o.deposit} />}<p>{o.deposit ? "입금을 확인하면 바로 제작을 시작해요." : "착수금이 없는 의뢰예요."}</p></>}
          {o.status === "제작" && <><h2>{o.round ? "고치고 있어요" : "만들고 있어요"}</h2><p>{o.round ? "적어 주신 내용을 고친 뒤 다시 시험을 부탁드릴게요." : `AI로 만들고 사람이 점검한 뒤 시험 주소를 알려 드려요.${o.due_on ? ` 완성 날짜는 ${o.due_on}이에요.` : ""}`}</p></>}
          {o.status === "시험" && <><h2>직접 눌러 보고 골라 주세요</h2><a className="btn" href={o.demo_url} target="_blank" rel="noopener noreferrer">시험할 화면 열기<Icon name="out" size={18} /></a><TestForm key={o.round} token={token} round={o.round} left={o.revisions - o.round} checks={o.checks} /></>}
          {o.status === "인수" && <><h2>인수해 주셔서 고맙습니다</h2><p>{seoulDate(o.accepted_at!)}에 모든 항목을 통과시켰어요.</p>{rest > 0 ? <><Pay what="잔금" n={rest} /><p>입금을 확인하면 여기에서 원본을 받을 수 있어요.</p></> : <p>곧 여기에서 원본을 받을 수 있어요.</p>}</>}
          {o.status === "완료" && <><h2>원본을 받아 가세요</h2><p>버튼을 누르고 내 Framer 계정으로 로그인하면 사본이 생겨요. 그 사본이 손님 것이에요.</p><a className="btn" href={o.deliver_url} target="_blank" rel="noopener noreferrer">내 Framer로 가져오기<Icon name="out" size={18} /></a></>}
          {o.status === "취소" && <><h2>취소된 의뢰예요</h2><p>다시 필요하시면 새로 의뢰해 주세요.</p></>}
        </section>
        <div className="stack">
          {o.status !== "시험" && o.checks.length > 0 && <section className="card"><h2>시험 항목 {o.checks.length}개</h2><ul className="has">{o.checks.map((c) => <li key={c.text}><Icon name={c.state === "ok" ? "ok" : "todo"} size={20} /><span>{c.text}{c.note && <span className="meta"> · 고칠 것: {c.note}</span>}</span></li>)}</ul></section>}
          {o.needs.plugins && <PickedPlugins p={o.needs.plugins} />}
          <section className="card"><h2>의뢰한 내용</h2><dl><dt>하고 싶은 일</dt><dd className="pre">{o.needs.goal}</dd>{o.needs.pages.length > 0 && <><dt>화면</dt><dd>{o.needs.pages.join(", ")}</dd></>}{o.needs.must.length > 0 && <><dt>꼭 필요한 것</dt><dd className="pre">{o.needs.must.join("\n")}</dd></>}<dt>분위기</dt><dd>{o.needs.mood}</dd><dt>의뢰한 날</dt><dd>{seoulDate(o.created_at)}</dd>{o.agreed_at && <><dt>견적 동의</dt><dd>{seoulDate(o.agreed_at)}</dd></>}{o.accepted_at && <><dt>인수한 날</dt><dd>{seoulDate(o.accepted_at)}</dd></>}</dl></section>
        </div>
      </div>
    </>
  );
}
