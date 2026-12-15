import type { Inquiry } from "./core";
/** 내 메일 앱에 채워 줄 답장. 환불은 결제한 곳에서만 되므로 절차를 안내한다. */
export function replyMail(q: Pick<Inquiry, "email" | "refund" | "summary">, title: string): string {
  const body = q.refund
    ? "안녕하세요. 판짜기공방입니다.\n\n환불은 결제하신 곳의 규정에 따라 처리돼요.\n1. 결제 확인 메일이나 주문 내역을 열어 주세요.\n2. 그 화면의 환불 또는 고객 문의에서 신청해 주세요.\n\n저희가 카드 결제를 직접 취소할 수는 없어요. 신청이 안 되면 어떤 화면에서 막혔는지 알려 주세요.\n"
    : "안녕하세요. 판짜기공방입니다.\n\n\n";
  const quote = q.summary.split("\n").map((l) => `> ${l}`).join("\n");
  return `mailto:${encodeURIComponent(q.email ?? "").replace("%40", "@")}?subject=${encodeURIComponent(`[판짜기공방] ${title} 문의 답변`)}&body=${encodeURIComponent(`${body}\n보내신 내용\n${quote}`).replace(/%0A/g, "%0D%0A")}`;
}
