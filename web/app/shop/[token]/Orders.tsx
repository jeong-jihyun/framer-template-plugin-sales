"use client";
import { useState, useTransition } from "react";
import { won } from "@/lib/order";
import { CARRIERS, whenText } from "@/lib/shop";
import type { ShopOrder } from "@/lib/shopserver";
import { cancelShopOrder, moveOrder, sendAgain, type Said } from "./actions";

const VIEW = ["할 일", "끝난 것"] as const;
export function Orders({ token, list, talk, fax }: { token: string; list: ShopOrder[]; talk: boolean; fax: boolean }) {
  const [view, setView] = useState<(typeof VIEW)[number]>("할 일"), open = (o: ShopOrder) => o.status === "접수" || o.status === "준비", rows = list.filter((o) => open(o) === (view === "할 일"));
  return <><div className="filters" role="group" aria-label="주문 골라 보기">{VIEW.map((x) => <button key={x} type="button" aria-pressed={view === x} onClick={() => setView(x)}>{x} {list.filter((o) => open(o) === (x === "할 일")).length}</button>)}</div>
    {rows.length ? <div className="cols">{rows.map((o) => <One key={o.code + o.status} token={token} o={o} talk={talk} fax={fax} />)}</div> : <section className="card"><h2>{view === "할 일" ? "기다리는 주문이 없어요" : "아직 끝난 주문이 없어요"}</h2><p className="gap">주문은 30일이 지나면 저절로 지워져요.</p></section>}</>;
}
function One({ token, o, talk, fax }: { token: string; o: ShopOrder; talk: boolean; fax: boolean }) {
  const [carrier, setCarrier] = useState("04"), [inv, setInv] = useState(""), [ask, setAsk] = useState(false), [say, setSay] = useState<Said | null>(null), [busy, start] = useTransition();
  const run = (f: () => Promise<Said>) => start(async () => setSay(await f().catch(() => ({ ok: false, message: "인터넷 연결이 끊겼어요. 다시 눌러 주세요" }))));
  const d = o.detail, parcel = d.way === "택배", next = o.status === "접수" ? (d.way === "찾아가기" ? "준비를 마쳤어요" : parcel ? "택배로 보냈어요" : "배달을 보냈어요") : o.status === "준비" ? (d.way === "찾아가기" ? "손님이 찾아갔어요" : "받은 것을 확인했어요") : "", live = !!next;
  return <section className="card form"><div className="pair"><h2>{o.no} {d.who}</h2><em className={`chip ${o.status === "접수" ? "bad" : o.status === "준비" ? "info" : o.status === "완료" ? "done" : ""}`}>{o.status}</em></div>
    <dl><dt>상품</dt><dd><b>{d.lines.map((l) => `${l.name} ${l.n}개`).join(", ")}</b></dd><dt>금액</dt><dd>{won(o.amount)} · {o.paid ? "카드로 결제함" : "가게에서 받기"}</dd>{d.when && <><dt>{d.way === "찾아가기" ? "찾는 때" : "도착"}</dt><dd><b>{whenText(d.when)}</b></dd></>}{d.to && <><dt>받는 곳</dt><dd>{d.to}{d.toPhone && ` · ${d.toPhone}`}</dd></>}{d.addr && <><dt>주소</dt><dd>{d.addr}</dd></>}{d.ribbon && <><dt>리본</dt><dd>{d.ribbon}</dd></>}{d.from && <><dt>보내는 분</dt><dd>{d.from}</dd></>}{d.memo && <><dt>요청</dt><dd>{d.memo}</dd></>}<dt>전화</dt><dd><a className="text-link" href={`tel:${o.phone}`}>{o.phone}</a></dd>{o.invoice && <><dt>송장</dt><dd>{CARRIERS[o.carrier]} {o.invoice}</dd></>}</dl>
    {o.log.length > 0 && <ul className="found">{o.log.slice(-4).map((l, i) => <li key={i} className={l.ok ? "meta" : "left"}>{l.text}</li>)}</ul>}
    {parcel && o.status === "접수" && <div className="two"><div className="field"><label htmlFor={`c-${o.code}`}>택배 회사</label><select id={`c-${o.code}`} value={carrier} onChange={(e) => setCarrier(e.target.value)}>{Object.entries(CARRIERS).map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></div><div className="field"><label htmlFor={`i-${o.code}`}>송장 번호</label><input id={`i-${o.code}`} inputMode="numeric" value={inv} onChange={(e) => setInv(e.target.value)} /></div></div>}
    {say && <p role="status" className={say.ok ? "okmsg" : "err"}>{say.message}</p>}
    {next && <button type="button" className="btn" disabled={busy} onClick={() => run(() => moveOrder(token, o.code, o.status, carrier, inv))}>{busy ? "저장 중…" : next}</button>}
    <div className="card-actions">{talk && o.status !== "취소" && <button type="button" className="link" disabled={busy} onClick={() => run(() => sendAgain(token, o.code, "talk"))}>알림 다시 보내기</button>}{fax && live && <button type="button" className="link" disabled={busy} onClick={() => run(() => sendAgain(token, o.code, "fax"))}>팩스 다시 보내기</button>}{live && !ask && <button type="button" className="link danger" onClick={() => setAsk(true)}>주문 취소</button>}</div>
    {ask && <div className="confirm"><p>{o.paid ? "카드로 받은 돈을 손님에게 돌려줘요. 되돌릴 수 없어요." : "취소하면 되돌릴 수 없어요."} 손님에게는 따로 알려 주세요.</p><button type="button" className="link danger" disabled={busy} onClick={() => run(() => cancelShopOrder(token, o.code))}>{o.paid ? "취소하고 돈 돌려주기" : "주문 취소하기"}</button><button type="button" className="link" autoFocus onClick={() => setAsk(false)}>그만두기</button></div>}
  </section>;
}
