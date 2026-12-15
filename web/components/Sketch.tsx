import type { CSSProperties } from "react";
import type { Look, Play } from "@/lib/playbook";
export const paint = (l: Look) => Object.fromEntries(l.colors.map((c, i) => [`--k${i}`, c])) as CSSProperties;
function Block({ b }: { b: string }) {
  const at = b.indexOf(":"), kind = b.slice(0, at), text = b.slice(at + 1);
  if (kind === "title") return <span className="p-title">{text}</span>;
  if (kind === "bar") return <span className="p-bar">{text}</span>;
  if (kind === "tabs" || kind === "options" || kind === "steps") return <span className="p-row">{text.split("|").map((t) => <span key={t}>{t}</span>)}</span>;
  if (kind === "photo" || kind === "video") return <span className="p-photo">{kind === "video" ? "▶ " : ""}{text}</span>;
  if (kind === "map") return <span className="p-map"><span>{text}</span></span>;
  if (kind === "list") return <span className="p-list">{text}{[90, 70, 80].map((w) => <span key={w}><i /><em style={{ width: `${w}%` }} /></span>)}</span>;
  if (kind === "grid") return <span>{text}<span className="p-grid" style={{ marginTop: 5 }}>{[0, 1, 2, 3].map((i) => <i key={i} />)}</span></span>;
  if (kind === "calendar") return <span>{text}<span className="p-cal" style={{ marginTop: 5 }}>{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</span></span>;
  if (kind === "form") return <span className="p-form">{text}</span>;
  if (kind === "chart") return <span>{text}<span className="p-chart">{[40, 70, 55, 95].map((h) => <i key={h} style={{ height: `${h}%` }} />)}</span></span>;
  return <span>{text}</span>;
}
/** 업종마다 손님이 지나가는 주요 화면 네 장 */
export function Sketches({ play, look, count = 4 }: { play: Play; look: Look; count?: number }) {
  return <div className="sketches" style={paint(look)} tabIndex={0} role="group" aria-label={`${play.field} 주요 화면 그림`}>{play.screens.slice(0, count).map((s) => <div className="sketch" key={s.name}><b>{s.name}</b><div className="phone">{s.blocks.map((b, i) => <Block key={i} b={b} />)}</div></div>)}</div>;
}
