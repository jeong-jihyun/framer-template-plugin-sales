"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, Picks } from "@/components/forms";
import { won } from "@/lib/order";
import type { OrderForm, Product } from "@/lib/shop";
import { placeOrder } from "./actions";

type Toss = (key: string) => { payment: (o: object) => { requestPayment: (o: object) => Promise<void> } };
const sdk = () => new Promise<Toss>((ok, no) => {
  const w = window as unknown as { TossPayments?: Toss };
  if (w.TossPayments) return ok(w.TossPayments);
  const s = document.createElement("script"); s.src = "https://js.tosspayments.com/v2/standard"; s.onload = () => (w.TossPayments ? ok(w.TossPayments) : no()); s.onerror = no; document.head.append(s);
});
const PAYS = ["카드·간편결제", "가게에서 결제"] as const;
export function ShopOrderForm({ pub, shop, list, way, ribbon, card, test }: { pub: string; shop: string; list: Product[]; way: string; ribbon: boolean; card: boolean; test: boolean }) {
  const router = useRouter();
  const [n, setN] = useState<Record<string, number>>({});
  const [v, setV] = useState<Omit<OrderForm, "items">>({ who: "", phone: "", when: "", to: "", toPhone: "", addr: "", from: "", ribbon: "", memo: "", agree: false });
  const [pay, setPay] = useState<(typeof PAYS)[number]>(card ? PAYS[0] : PAYS[1]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const sum = list.reduce((s, p) => s + p.price * (n[p.id] ?? 0), 0), send = way !== "찾아가기";
  const bind = (k: Exclude<keyof typeof v, "agree">) => ({ id: k, value: v[k], "aria-invalid": !!errs[k], "aria-describedby": `${k}-err`, onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); setErr(""); } });
  const step = (p: Product, d: number) => { setN({ ...n, [p.id]: Math.min(99, Math.max(0, (n[p.id] ?? 0) + d)) }); setErrs({ ...errs, items: "" }); };
  return (
    <form className="card form" noValidate onSubmit={(e) => {
      e.preventDefault(); setErr("");
      start(async () => {
        try {
          const r = await placeOrder(pub, { ...v, items: list.filter((p) => n[p.id]).map((p) => ({ id: p.id, n: n[p.id] })) }, pay === PAYS[0]);
          if (!r.ok) { setErrs(r.errors ?? {}); setErr(r.message); const at = r.errors && Object.keys(r.errors)[0]; if (at) document.getElementById(at)?.focus(); return; }
          if (!r.pay) return router.push(`/o/${r.code}?new=1`);
          const open = (await sdk())(r.pay.client).payment({ customerKey: "ANONYMOUS" });
          await open.requestPayment({ method: "CARD", amount: { currency: "KRW", value: r.pay.amount }, orderId: r.code, orderName: r.pay.name, successUrl: r.pay.success, failUrl: r.pay.fail, customerName: v.who.trim(), customerMobilePhone: v.phone.replace(/\D/g, ""), card: { useEscrow: false, flowMode: "DEFAULT", useCardPoint: false, useAppCardOnly: false } });
        } catch (x) { setErr((x as { code?: string } | undefined)?.code === "USER_CANCEL" ? "결제를 그만뒀어요. 적은 내용은 그대로 있어요" : "연결이 끊겼어요. 적은 내용은 그대로 있으니 다시 눌러 주세요"); }
      });
    }}>
      <h2 id="items" tabIndex={-1}>상품 고르기</h2>
      <ul className="picks">{list.map((p) => <li key={p.id}><span><b>{p.name}</b>{p.note && <span className="meta">{p.note}</span>}<span>{won(p.price)}</span></span><span className="count"><button type="button" aria-label={`${p.name} 한 개 빼기`} disabled={!n[p.id]} onClick={() => step(p, -1)}>−</button><output>{n[p.id] ?? 0}</output><button type="button" aria-label={`${p.name} 한 개 더`} onClick={() => step(p, 1)}>+</button></span></li>)}</ul>
      <p className="err" role="alert">{errs.items}</p>
      <div className="two"><Field id="who" label="주문하는 분" err={errs.who}><input autoComplete="name" {...bind("who")} /></Field><Field id="phone" label="휴대폰 번호" err={errs.phone}><input type="tel" autoComplete="tel" placeholder="010-0000-0000" {...bind("phone")} /></Field></div>
      {way !== "택배" && <Field id="when" label={send ? "도착할 날짜와 시각" : "찾으러 오는 날짜와 시각"} err={errs.when}><input type="datetime-local" {...bind("when")} /></Field>}
      {send && <><div className="two"><Field id="to" label="받는 분이나 장소" err={errs.to}><input placeholder={ribbon ? "예: 행복 예식장 2층 김예시 신랑" : "예: 김예시"} {...bind("to")} /></Field><Field id="toPhone" label="받는 분 전화번호 (없으면 비워 두기)" err={errs.toPhone}><input type="tel" {...bind("toPhone")} /></Field></div>
        <Field id="addr" label="받는 주소" err={errs.addr}><input autoComplete="street-address" {...bind("addr")} /></Field></>}
      {ribbon && <div className="two"><Field id="ribbon" label="리본·카드 문구" err={errs.ribbon}><input placeholder="예: 결혼을 축하합니다" {...bind("ribbon")} /></Field><Field id="from" label="보내는 분"><input placeholder="예: 예시회사 대표 김예시" {...bind("from")} /></Field></div>}
      <Field id="memo" label="요청 사항 (없으면 비워 두기)" err={errs.memo}><input {...bind("memo")} /></Field>
      {card && <Picks legend="결제 방법" name="pay" options={PAYS} value={pay} onChange={setPay} />}
      {test && pay === PAYS[0] && <p className="hintbox">시험 결제예요. 카드에서 돈이 나가지 않아요.</p>}
      <div className="field"><label className="tick"><input id="agree" type="checkbox" checked={v.agree} onChange={(e) => { setV({ ...v, agree: e.target.checked }); setErrs({ ...errs, agree: "" }); }} aria-describedby="agree-err" />개인정보 수집·이용에 동의해요</label>
        <p className="meta">모으는 것: 이름, 휴대폰 번호{send ? ", 받는 분과 주소" : ""}, 주문 내용. 쓰는 곳: {shop}의 주문 처리와 알림{send ? ", 배달" : ""}. 주문 시스템 운영은 판짜기공방이, 알림과 팩스는 솔라피가 맡아요. 보관: 30일 뒤 지워요. 동의하지 않으면 주문할 수 없어요.</p><p id="agree-err" className="err" role="alert">{errs.agree}</p></div>
      <p className="price"><span>합계</span><b>{won(sum)}</b></p>
      <p className="err" role="alert">{err}</p>
      <button className="btn" disabled={busy}>{busy ? "보내는 중…" : pay === PAYS[0] ? sum ? `${won(sum)} 결제하기` : "결제하기" : "주문하기"}</button>
    </form>
  );
}
