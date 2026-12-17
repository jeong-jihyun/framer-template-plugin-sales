// 토스페이먼츠 결제창. 브라우저에서만 쓴다.
type Toss = (key: string) => { payment: (o: object) => { requestPayment: (o: object) => Promise<void> } };
const sdk = () => new Promise<Toss>((ok, no) => {
  const w = window as unknown as { TossPayments?: Toss };
  if (w.TossPayments) return ok(w.TossPayments);
  const s = document.createElement("script"); s.src = "https://js.tosspayments.com/v2/standard"; s.onload = () => (w.TossPayments ? ok(w.TossPayments) : no()); s.onerror = no; document.head.append(s);
});
export async function openToss(p: { client: string; amount: number; name: string; success: string; fail: string }, orderId: string, email: string) {
  await (await sdk())(p.client).payment({ customerKey: "ANONYMOUS" }).requestPayment({ method: "CARD", amount: { currency: "KRW", value: p.amount }, orderId, orderName: p.name, successUrl: p.success, failUrl: p.fail, customerEmail: email, card: { useEscrow: false, flowMode: "DEFAULT", useCardPoint: false, useAppCardOnly: false } });
}
