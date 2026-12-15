import PriceCalculator from "./PriceCalculator";
import { DemoNote } from "../DemoNote";

export const metadata = { title: "가격 계산기 (견본)", robots: { index: false } };
export default function Page() {
  return (
    <div className="pd" style={{ background: "#E7E0F7" }}>
      <main><div><h1>가격 계산기</h1><p>고를 때마다 예상 금액이 바로 바뀌어요. 직접 눌러 보세요.</p></div><PriceCalculator /></main>
      <DemoNote slug="calculator" />
    </div>
  );
}
