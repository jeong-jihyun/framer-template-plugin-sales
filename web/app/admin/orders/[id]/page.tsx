import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { Steps } from "@/components/Steps";
import { Icon } from "@/components/icons";
import { PickedPlugins } from "@/components/PickedPlugins";
import { PageHead } from "@/components/ui";
import { seoulDate } from "@/lib/data";
import { buildBrief, buildChecks, sellerTurn, won } from "@/lib/order";
import { loadOrders } from "@/lib/orders";
import { Act, Build, Finish, Quote } from "./Seller";

export const metadata = { title: "의뢰 상세" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o] = /^[0-9a-f-]{36}$/.test(id) ? await loadOrders(id) : [];
  if (!o) notFound();
  const link = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}/order/${o.token}`;
  const turn = sellerTurn(o), rest = (o.amount ?? 0) - (o.deposit ?? 0);
  const SAY: Partial<Record<typeof o.status, string>> = { 견적: "견적이 준비됐어요. 아래 주소에서 확인하고 동의해 주세요.", 입금대기: "동의해 주셔서 고맙습니다. 아래 주소에 보내실 금액과 방법이 있어요.", 시험: "다 만들었어요. 아래 주소에서 직접 눌러 보고 항목마다 골라 주세요.", 인수: "인수해 주셔서 고맙습니다. 아래 주소에 잔금 안내가 있어요.", 완료: "원본을 받을 수 있어요. 아래 주소에서 가져가세요." };
  const mail = SAY[o.status] && `mailto:${encodeURIComponent(o.email).replace("%40", "@")}?subject=${encodeURIComponent(`[판짜기공방] ${o.title} 안내`)}&body=${encodeURIComponent(`안녕하세요. 판짜기공방입니다.\r\n\r\n${SAY[o.status]}\r\n\r\n${link}\r\n`)}`;
  // 손님이 고칠 것을 보내면 요청서는 최신 시험 결과로 다시 만든다.
  const brief = buildBrief({ title: o.title, needs: o.needs, checks: o.checks, due: o.dueOn, round: o.round });
  return (
    <>
      <PageHead title={o.title} back={{ href: "/admin/orders", label: "의뢰 목록" }} note={o.status === "취소" ? "취소됨" : undefined} />
      {o.status !== "취소" && <Steps status={o.status} />}
      <div className="cols after">
        <div className="stack">
          <section className="card lime"><h2>{turn ?? (o.status === "완료" ? "전달까지 끝났어요" : o.status === "취소" ? "취소된 의뢰예요" : "손님을 기다리고 있어요")}</h2>
            {mail && <a className="btn white gap" href={mail}>손님에게 메일로 알리기</a>}</section>
          {(o.status === "의뢰" || o.status === "견적") && <Quote key={o.quoteNo} id={o.id} sent={o.status === "견적"} first={{ amount: o.amount?.toString() ?? "", deposit: o.deposit?.toString() ?? "", due: o.dueOn || o.needs.due, revisions: String(o.revisions), payNote: o.payNote, checks: (o.checks.length ? o.checks : buildChecks(o.needs)).map((c) => c.text).join("\n") }} />}
          {o.status === "입금대기" && <section className="card form"><h2>착수금 {won(o.deposit!)}</h2><p>통장이나 결제 서비스에서 들어온 돈을 직접 확인한 뒤 눌러 주세요. 누르면 AI 제작 요청이 바로 걸려요.</p><Act id={o.id} what="deposit" label={o.deposit ? "입금을 확인했어요" : "제작 시작하기"} /></section>}
          {o.status === "제작" && <>
            <section className="card form"><h2>AI 제작 요청서</h2>
              <p>{o.aiState === "요청" ? "Claude에게 \"의뢰 제작해 줘\"라고 하면 이 요청서를 읽고 Framer에서 만들어요. 다른 AI에는 복사해서 붙여 넣으세요." : o.aiState === "제작중" ? "AI가 만들고 있어요." : o.aiState === "끝남" ? "AI가 만든 결과가 들어왔어요." : `무료 수정 ${o.revisions}번을 모두 썼어요. 손님과 추가 비용을 정한 뒤 다시 요청해 주세요.`}</p>
              <details className="brief"><summary>요청서 펼쳐 보기</summary><p className="quote">{brief}</p></details><CopyButton text={brief} label="요청서 복사" />
              {o.aiState !== "요청" && <Act id={o.id} what="again" quiet label="AI에게 다시 요청하기" />}</section>
            <Build key={o.demoUrl} id={o.id} url={o.demoUrl} ready={o.aiState === "끝남"} checks={o.checks.map((c) => c.text)} /></>}
          {o.status === "인수" && <Finish id={o.id} rest={rest} />}
          {o.status === "시험" && <section className="card"><h2>시험 주소</h2><a className="btn quiet gap" href={o.demoUrl} target="_blank" rel="noopener noreferrer">열어 보기<Icon name="out" size={18} /></a></section>}
        </div>
        <div className="stack">
          <section className="card"><h2>손님 요구사항</h2><dl><dt>메일</dt><dd>{o.email}</dd><dt>종류</dt><dd>{o.needs.field} · {o.needs.kind}</dd><dt>하고 싶은 일</dt><dd className="pre">{o.needs.goal}</dd>{o.needs.pages.length > 0 && <><dt>화면</dt><dd>{o.needs.pages.join(", ")}</dd></>}{o.needs.must.length > 0 && <><dt>꼭 필요한 것</dt><dd className="pre">{o.needs.must.join("\n")}</dd></>}<dt>분위기</dt><dd>{o.needs.mood}</dd>{o.needs.like && <><dt>견본</dt><dd>{o.needs.like}</dd></>}{o.needs.due && <><dt>필요한 날</dt><dd>{o.needs.due}</dd></>}<dt>의뢰한 날</dt><dd>{seoulDate(o.createdAt)}</dd>{o.quoteNo > 0 && <><dt>금액</dt><dd>{won(o.amount!)} (착수금 {won(o.deposit!)})</dd><dt>수정</dt><dd>{o.round}번 씀 · 무료 {o.revisions}번</dd></>}</dl></section>
          {o.needs.plugins && <PickedPlugins p={o.needs.plugins} seller />}
          {o.checks.length > 0 && o.status !== "견적" && <section className="card"><h2>시험 결과</h2><ul className="has">{o.checks.map((c) => <li key={c.text}><Icon name={c.state === "ok" ? "ok" : c.state === "fix" ? "bad" : "todo"} size={20} /><span>{c.text}{c.note && <span className="left"> · {c.note}</span>}</span></li>)}</ul></section>}
          <section className="card"><h2>손님 전용 주소</h2><p className="code-link gap">{link}</p><div className="card-actions"><CopyButton text={link} label="주소 복사" /><a className="link linkish" href={`/order/${o.token}`} target="_blank" rel="noopener">손님 화면 보기</a></div></section>
          {!["인수", "완료", "취소"].includes(o.status) && <Act id={o.id} what="cancel" quiet label="의뢰 취소" ask="손님 화면에 취소로 보이고 되돌릴 수 없어요. 받은 돈이 있으면 따로 돌려드려야 해요." />}
        </div>
      </div>
    </>
  );
}
