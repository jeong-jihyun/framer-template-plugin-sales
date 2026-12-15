import "@fontsource/do-hyeon/400.css";
import CafeOrder from "./CafeOrder";
import { DemoNote } from "../DemoNote";
export const metadata = { title: "주문·결제 받기 (견본)", robots: { index: false } };
export default function Page() {
  return (
    <div style={{ background: "#16324A", minHeight: "100vh", color: "#fff" }}>
      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "40px 20px" }}><h1 style={{ fontFamily: '"Do Hyeon", sans-serif', fontWeight: 400, fontSize: "clamp(2.2rem, 5vw, 3.4rem)", marginBottom: 28 }}>모퉁이 커피 주문</h1><CafeOrder server="/api/pay" titleFont={{ fontFamily: '"Do Hyeon", sans-serif' }} /></main>
      <DemoNote slug="order" />
    </div>
  );
}
