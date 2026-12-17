import Link from "next/link";
import type { Maker } from "@/lib/maker";
/** 상점 주인이 아닌 사람의 화면 맨 위 안내 */
export function MakerNote({ maker }: { maker: Maker | null }) {
  if (!maker) return <section className="card sample"><p>내가 만든 템플릿과 플러그인을 이 상점에서 팔 수 있어요. 먼저 상점에 보일 제작자 이름을 정해 주세요.</p><Link className="btn" href="/maker">제작자 이름 정하기</Link></section>;
  return <p className="hintbox gap-b" role={maker.blocked ? "alert" : undefined}>{maker.blocked ? "관리자가 판매를 멈춰 두었어요. 까닭은 문의로 물어봐 주세요." : `${maker.name} 이름으로 팔아요. 상품을 채운 뒤 심사를 요청하고, 관리자가 승인하면 상점에 나가요.`}</p>;
}
