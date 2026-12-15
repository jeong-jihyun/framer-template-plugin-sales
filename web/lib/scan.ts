// 게시된 Framer 데모를 읽어 깨진 링크·빈 버튼·개인정보를 찾는다. 네트워크는 fetcher로만 나간다.
import { parse } from "node-html-parser";
import { scanDemoForPersonalData, type Found } from "./personal";

export const FRAMER_HOSTS = ["framer.app", "framer.website", "framer.ai", "framer.media", "framer.photos", "framer.wiki"];
export function isFramerUrl(raw: string | URL): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  return u.protocol === "https:" && !u.port && !u.username && !u.password && FRAMER_HOSTS.some((h) => u.hostname.endsWith(`.${h}`));
}
/** 사람이 적은 주소를 다듬는다. Framer 주소가 아니면 null. */
export function cleanDemoUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > 500) return null;
  const full = /^https?:\/\//i.test(s) ? s.replace(/^http:/i, "https:") : `https://${s}`;
  if (!isFramerUrl(full)) return null;
  const u = new URL(full);
  u.hash = "";
  return u.href;
}

export type Scan = {
  at: string; pages: string[]; more: boolean; external: number; embeddable: boolean;
  broken: { page: string; to: string; status: number }[];
  unknown: string[];
  empty: { page: string; text: string }[];
  /** 링크 태그인데 주소 칸 자체가 없는 것. Framer는 보기용 글자에도 이렇게 쓰므로 사람이 판단한다. */
  plain: { page: string; text: string }[];
  personal: (Found & { page: string })[];
};
export type ScanResult = { ok: true; scan: Scan } | { ok: false; message: string };
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

const MAX_PAGES = 30, MAX_BYTES = 4_000_000, LIST = 30;

type Got = { kind: "page"; html: string; url: URL; frame: boolean } | { kind: "status"; status: number } | { kind: "left" } | { kind: "fail" };
async function read(url: string, fetcher: Fetcher, deadline: number): Promise<Got> {
  let at = new URL(url);
  for (let hop = 0; hop < 4; hop++) {
    if (!isFramerUrl(at)) return { kind: "left" };
    const left = Math.min(10_000, deadline - Date.now());
    if (left <= 0) return { kind: "fail" };
    try {
      const r = await fetcher(at.href, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(left), headers: { "user-agent": "LayoutBenchCheck/1.0", accept: "text/html" } });
      if (r.status >= 300 && r.status < 400) {
        const to = r.headers.get("location");
        await r.body?.cancel();
        if (!to) return { kind: "fail" };
        at = new URL(to, at);
        continue;
      }
      if (r.status >= 400) { await r.body?.cancel(); return { kind: "status", status: r.status }; }
      if (!/html/i.test(r.headers.get("content-type") ?? "")) { await r.body?.cancel(); return { kind: "status", status: 200 }; }
      const reader = r.body!.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BYTES) { await reader.cancel(); return { kind: "fail" }; }
        parts.push(value);
      }
      const xfo = r.headers.get("x-frame-options"), csp = r.headers.get("content-security-policy") ?? "";
      return { kind: "page", html: new TextDecoder().decode(Buffer.concat(parts)), url: at, frame: !xfo && !/frame-ancestors/i.test(csp) };
    } catch { return { kind: "fail" }; }
  }
  return { kind: "fail" };
}

const label = (u: URL) => { try { return decodeURI(u.pathname) || "/"; } catch { return u.pathname; } };

export async function scanDemo(start: string, fetcher: Fetcher, now = new Date(), budgetMs = 40_000): Promise<ScanResult> {
  const deadline = Date.now() + budgetMs;
  const first = await read(start, fetcher, deadline);
  if (first.kind === "left") return { ok: false, message: "이 주소는 다른 도메인으로 넘어가요. Framer 주소에서 바로 열리는 데모를 적어 주세요" };
  if (first.kind === "status") return { ok: false, message: first.status === 404 ? "이 주소에 게시된 페이지가 없어요. 주소를 다시 확인해 주세요" : `데모 페이지가 열리지 않아요 (응답 ${first.status})` };
  if (first.kind === "fail") return { ok: false, message: "데모 페이지를 읽지 못했어요. 잠시 후 다시 눌러 주세요" };

  const scan: Scan = { at: now.toISOString(), pages: [], more: false, external: 0, embeddable: first.frame, broken: [], unknown: [], empty: [], plain: [], personal: [] };
  const host = first.url.hostname;
  const key = (u: URL) => u.pathname.replace(/\/+$/, "") || "/";
  const seen = new Set([key(first.url)]);
  const from = new Map<string, string>();
  const outside = new Set<string>();
  const empties = new Set<string>(), plains = new Set<string>(), people = new Set<string>();
  const queue: URL[] = [];

  const take = (html: string, url: URL) => {
    const page = label(url);
    scan.pages.push(page);
    const root = parse(html, { blockTextElements: { script: false, style: false, noscript: false } });
    root.querySelectorAll("script,style,noscript,template").forEach((n) => n.remove());
    const links = root.querySelectorAll("a").map((a) => ({ href: a.getAttribute("href")?.trim(), text: (a.getAttribute("aria-label") || a.structuredText).replace(/\s+/g, " ").trim().slice(0, 40) }));
    const extra: string[] = [];
    for (const { href, text } of links) {
      if (href === undefined) {
        if (text && !plains.has(text)) { plains.add(text); scan.plain.push({ page, text }); }
        continue;
      }
      if (!href || href === "#" || /^javascript:/i.test(href)) {
        const k = `${page}|${text}`;
        if (!empties.has(k)) { empties.add(k); scan.empty.push({ page, text: text || "글자 없는 링크" }); }
        continue;
      }
      if (/^(mailto|tel|sms):/i.test(href)) {
        let v = href.replace(/^\w+:/, "").split("?")[0];
        try { v = decodeURIComponent(v); } catch { /* 잘못된 글자는 그대로 본다 */ }
        extra.push(v);
        continue;
      }
      let to: URL;
      try { to = new URL(href, url); } catch { scan.broken.push({ page, to: href.slice(0, 100), status: 0 }); continue; }
      if (!/^https?:$/.test(to.protocol)) continue;
      if (to.hostname !== host) { outside.add(to.href); continue; }
      if (key(to) === "/404" || seen.has(key(to))) continue; // /404는 안내용 페이지라 원래 404로 답한다
      seen.add(key(to));
      if (scan.pages.length + queue.length >= MAX_PAGES) { scan.more = true; continue; }
      from.set(key(to), page);
      queue.push(to);
    }
    const inputs = root.querySelectorAll("input,textarea").map((n) => `${n.getAttribute("value") ?? ""} ${n.getAttribute("placeholder") ?? ""}`);
    for (const f of scanDemoForPersonalData([root.structuredText, ...inputs, ...extra].join("\n"))) {
      const k = `${page}|${f.kind}|${f.masked}`;
      if (!people.has(k)) { people.add(k); scan.personal.push({ ...f, page }); }
    }
  };

  take(first.html, first.url);
  while (queue.length) {
    const batch = queue.splice(0, 5);
    const got = await Promise.all(batch.map((u) => read(u.href, fetcher, deadline)));
    got.forEach((g, i) => {
      const to = label(batch[i]), page = from.get(key(batch[i])) ?? "/";
      if (g.kind === "page") take(g.html, batch[i]);
      else if (g.kind === "status" && (g.status === 404 || g.status === 410)) scan.broken.push({ page, to, status: g.status });
      else if (g.kind === "fail" || (g.kind === "status" && g.status >= 400)) scan.unknown.push(to);
    });
  }
  scan.external = outside.size;
  for (const k of ["broken", "unknown", "empty", "plain", "personal"] as const) (scan[k] as unknown[]) = scan[k].slice(0, LIST);
  return { ok: true, scan };
}
