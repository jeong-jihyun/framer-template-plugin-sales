import "@fontsource/do-hyeon/400.css";
import CafeOrder from "./CafeOrder";
import { DemoNote } from "../DemoNote";
export const metadata = { title: "주문·결제 받기 (견본)", robots: { index: false } };
export default function Page() {
  return (
    <div style={{ background: "#fff", minHeight: "100vh", color: "#16324A" }}>
      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 20px 48px" }}><h1 style={{ fontFamily: '"Do Hyeon", sans-serif', fontWeight: 400, fontSize: "clamp(2.2rem, 5vw, 3.2rem)", marginBottom: 18 }}>모퉁이 커피</h1><CafeOrder server="/api/pay" stickyTop={0} /></main>
      <DemoNote slug="order" />
    </div>
  );
}
