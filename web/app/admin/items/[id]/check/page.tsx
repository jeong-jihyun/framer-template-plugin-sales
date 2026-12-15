import { notFound } from "next/navigation";
import { LightCell, PageHead, Progress, SampleNote } from "@/components/ui";
import { checkSteps, measureTextContrast, type Light } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { ContrastCheck, DemoCheck, LinkCheck, ScreenCheck } from "./Checks";

export const metadata = { title: "출시 점검" };
export const maxDuration = 60;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ws = await loadWorkspace();
  const item = ws.items.find((i) => i.id === id);
  if (!item) notFound();
  const st = checkSteps(item);
  const all: Light[] = [st.contrast, ...(st.demo ? Object.values(st.demo) : [])];
  const done = all.filter((v) => v === "ok").length;
  const low = measureTextContrast(item.contrast).filter((c) => !c.pass);
  return (
    <>
      <PageHead title="출시 점검" note={done === all.length ? "모두 통과" : `${all.length - done}개 남음`} back={{ href: `/admin/items/${id}`, label: item.name }} />
      {ws.sample && <SampleNote next="/admin/items" />}
      <Progress label="통과한 점검" done={done} total={all.length} />
      {ws.sample ? (
        <section className="card">
          <ul className="rows">
            {([
              ["글자 대비", st.contrast, low.map((c) => `${c.name} ${c.ratio.toFixed(1)}`).join(", ")],
              ...(st.demo ? [["깨진 링크와 빈 버튼", st.demo.links, ""], ["데스크톱·태블릿·모바일 화면", st.demo.screens, ""], ["데모 내용", st.demo.demo, ""]] as const : []),
            ] as const).map(([name, v, text]) => (
              <li key={name} className="row"><LightCell v={v} /><span className="row-body"><b>{name}</b>{text && <span className="meta">{text} (4.5 이상이어야 해요)</span>}</span></li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="cols">
          <div className="stack">
            <LinkCheck key={`l${item.demoUrl}`} id={id} url={item.demoUrl} scan={item.scan} confirm={item.confirm} plugin={item.kind === "플러그인"} light={st.demo?.links ?? null} />
            {st.demo && <DemoCheck key={`d${item.demoUrl}`} id={id} scan={item.scan} confirm={item.confirm} light={st.demo.demo} />}
          </div>
          <div className="stack">
            {st.demo && <ScreenCheck key={`s${item.demoUrl}`} id={id} url={item.demoUrl} embeddable={item.scan?.embeddable ?? false} screens={item.screens} light={st.demo.screens} />}
            <ContrastCheck id={id} list={item.contrast} light={st.contrast} />
          </div>
        </div>
      )}
    </>
  );
}
