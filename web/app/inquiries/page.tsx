import { ComingSoon } from "@/components/ui";
export const metadata = { title: "문의" };
export default function Page() {
  return <ComingSoon title="문의" stage={6} points={["구매자 문의 양식으로 들어온 문의 모아 보기", "답변을 기록하고 오래 기다린 문의 먼저 보기", "환불 문의에 Framer 절차 안내 문구 쓰기"]} />;
}
