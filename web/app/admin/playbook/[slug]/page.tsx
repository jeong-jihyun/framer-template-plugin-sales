import { notFound } from "next/navigation";
import { CopyButton } from "@/components/CopyButton";
import { paint, Sketches } from "@/components/Sketch";
import { PageHead } from "@/components/ui";
import { PLAYBOOK, playPrompt } from "@/lib/playbook";
type P = { params: Promise<{ slug: string }> };
const find = async (params: P["params"]) => { const { slug } = await params; return PLAYBOOK.find((p) => p.slug === slug); };
export const generateStaticParams = () => PLAYBOOK.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: P) { return { title: `${(await find(params))?.field ?? "업종"} 제작 기준` }; }
const Dots = ({ list }: { list: string[] }) => <ul className="dots">{list.map((x) => <li key={x}>{x}</li>)}</ul>;
export default async function Page({ params }: P) {
  const p = await find(params);
  if (!p) notFound();
  const prompt = playPrompt(p);
  return (
    <>
      <PageHead title={p.field} back={{ href: "/admin/playbook", label: "업종 모두 보기" }}><p className="store-lead">{p.goal}</p></PageHead>
      <section className="card"><h2>주요 화면</h2><Sketches play={p} look={p.looks[0]} /><p className="meta">화면에 들어갈 것과 순서를 보여 주는 밑그림이에요. 완성 디자인이 아니에요.</p></section>
      <section className="card"><h2>디자인 컨셉 세 가지</h2><p className="gap">{p.signature}</p>
        <div className="looks">{p.looks.map((l) => <div className="look" key={l.mood}><div className="look-face" style={paint(l)}><b>{l.name}</b><span>{l.mood}</span></div><p>{l.idea}</p><p className="meta">{l.font}</p></div>)}</div><p className="meta gap">사진: {p.photo}</p></section>
      <div className="cols after">
        <div className="stack">
          <section className="card"><h2>손님이 지나가는 순서</h2><p className="meta gap">{p.visitor}</p><ol className="num">{p.flow.map((x) => <li key={x}>{x}</li>)}</ol></section>
          <section className="card"><h2>AI 프롬프트</h2><details className="brief"><summary>펼쳐 보기</summary><p className="quote">{prompt}</p></details><CopyButton text={prompt} label="프롬프트 복사" /></section>
        </div>
        <div className="stack">
          <section className="card lime"><h2>시험표에 들어가는 것</h2><Dots list={p.must} /></section>
          <section className="card"><h2>하지 말 것</h2><Dots list={p.avoid} /></section>
          <section className="card"><h2>법과 표시</h2><Dots list={p.law} /><p className="meta gap">2026년 12월에 찾아 정리한 것이에요. 법률 자문이 아니니 게시 전에 의뢰인이 확인해야 해요.</p></section>
          <section className="card"><h2>손님에게 받을 자료</h2><Dots list={p.ask} /></section>
          <section className="card"><h2>참고한 자료</h2><ul className="dots src">{p.src.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a><br />{s.learned}</li>)}</ul></section>
        </div>
      </div>
    </>
  );
}
