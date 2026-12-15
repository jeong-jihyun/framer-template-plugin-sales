import { STEPS, type Status } from "@/lib/order";
import { Icon } from "./icons";
export function Steps({ status }: { status: Status }) {
  const now = STEPS.findIndex((s) => s.at === status), done = status === "완료";
  return <ol className="steps" aria-label="진행 순서">{STEPS.map((s, i) => <li key={s.at} className={done || i < now ? "past" : i === now ? "now" : ""} aria-current={i === now ? "step" : undefined}><span>{done || i < now ? <Icon name="ok" size={18} /> : i + 1}</span>{s.name}</li>)}</ol>;
}
