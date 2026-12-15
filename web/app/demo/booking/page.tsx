import BookingForm from "./BookingForm";
import { DemoNote } from "../DemoNote";

export const metadata = { title: "예약 신청 (견본)", robots: { index: false } };
export default function Page() {
  return (
    <div className="pd" style={{ background: "#DCEBE4" }}>
      <main><div><h1>예약 신청</h1><p>손님이 날짜와 시간을 고르고 신청해요. 직접 눌러 보세요.</p></div><BookingForm /></main>
      <DemoNote slug="booking" />
    </div>
  );
}
