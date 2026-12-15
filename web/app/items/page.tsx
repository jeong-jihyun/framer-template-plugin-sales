import { LightCell, PageHead, SampleNote } from "@/components/ui";
import { judgeReleaseReady } from "@/lib/core";
import { loadWorkspace } from "@/lib/data";
import { AddItem, DeleteItem } from "./ItemForms";

export const metadata = { title: "상품" };
export default async function Page() {
  const ws = await loadWorkspace();
  return (
    <>
      <PageHead title="상품" note={ws.sample ? "예시 데이터" : `${ws.items.length}개`} />
      {ws.sample ? <SampleNote next="/items" /> : <AddItem first={ws.items.length === 0} />}
      <ul className="item-grid">
        {ws.items.map((item) => {
          const j = judgeReleaseReady(item);
          return (
            <li key={item.id} className="card">
              <h2>{item.name}</h2>
              <p className="meta">{item.kind} · {item.paid ? "유료" : "무료"} · {j.ready ? "준비 완료" : "출시 준비 안 됨"}</p>
              <ul className="lights">
                <li><LightCell v={j.lights.rights} />권리</li><li><LightCell v={j.lights.check} />점검</li><li><LightCell v={j.lights.version} />버전</li>
              </ul>
              {!ws.sample && <DeleteItem id={item.id} name={item.name} />}
            </li>
          );
        })}
      </ul>
      <p className="meta after">자산 권리와 라이선스 기록은 3단계에서 열려요.</p>
    </>
  );
}
