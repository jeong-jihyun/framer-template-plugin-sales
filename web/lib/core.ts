// 판짜기공방 계산 엔진. 화면·서버가 함께 쓰는 순수 함수만 둔다. (기능정의서 3~5장)
import type { Scan } from "./scan";

export type AssetKind = "글꼴" | "이미지" | "아이콘";
export type Asset = {
  id: string; name: string; kind: AssetKind; qty: number; license: string; evidence: string; fileName?: string;
  commercial: boolean; redistribute: boolean; expiresAt?: string;
};
export type ScreenKey = "desktop" | "tablet" | "mobile";
export type ScreenState = "ok" | "broken" | "unchecked";
export type ContrastSample = { name: string; fg: string; bg: string; large?: boolean };
export type DemoConfirm = { plain?: boolean; name?: boolean; photo?: boolean; brand?: boolean };
export type DemoState = "passed" | "failed" | "unchecked";
export type Version = { id?: string; notice?: string; number: string; date: string; changes: string; noticed: boolean };
export type Item = {
  id: string; name: string; kind: "템플릿" | "플러그인"; paid: boolean;
  priceText: string; pages?: number; compat: string; licenseText: string;
  assets: Asset[]; screens: Record<ScreenKey, ScreenState>; contrast: ContrastSample[];
  brokenLinks: number | null; demo: DemoState; demoUrl: string; scan: Scan | null; confirm: DemoConfirm; versions: Version[]; shelf: Shelf;
};
/** slug는 처음부터 있던 견본 화면(/demo/<slug>)의 이름. 새로 등록한 템플릿에는 없다. sample은 팔기 전에 구경만 시키는 상태. */
export type Shelf = { published: boolean; sample: boolean; slug: string | null; field: string; has: string[]; note: string; summary: string; detail: string; buyUrl: string; coverPath: string | null; sellSite: boolean; priceWon: number | null; copyUrl: string; review: Review; reviewNote: string };
/** 제작자 상품의 심사 상태. 빈 값은 아직 내지 않은 것이고, 주인의 상품에는 쓰지 않는다. */
export type Review = "" | "심사 중" | "승인" | "돌려보냄";
export const NO_SHELF: Shelf = { published: false, sample: false, slug: null, field: "", has: [], note: "", summary: "", detail: "", buyUrl: "", coverPath: null, sellSite: false, priceWon: null, copyUrl: "", review: "", reviewNote: "" };
export type Sale = { orderNo: string; itemId: string; date: string; refunded: boolean };
export type Inquiry = {
  id: string; itemId: string; summary: string; receivedAt: string; status: "대기" | "답변함"; refund?: boolean; about?: string; topic?: string; email?: string; deleteOn?: string;
};

/** 자산 하나의 권리에서 모자란 것. 비어 있으면 통과. 근거는 글이나 사본 파일 중 하나면 된다. */
export function recordAssetLicense(a: Asset, today: string): string[] {
  const missing: string[] = [];
  if (!a.commercial) missing.push("상업용 허용 확인");
  if (!a.redistribute) missing.push("재배포 허용 확인");
  if (!a.evidence.trim() && !a.fileName) missing.push("출처나 사본");
  if (a.expiresAt && a.expiresAt < today) missing.push("기한이 지난 라이선스 갱신");
  return missing;
}
/** 권리가 모자란 자산을 돌려준다. 하나라도 있으면 출시를 막는다. */
export function blockUnlicensedAssets(assets: Asset[], today: string): Asset[] {
  return assets.filter((a) => recordAssetLicense(a, today).length > 0);
}
const countAssets = (assets: Asset[]) => assets.reduce((n, a) => n + a.qty, 0);

export function checkBreakpoints(screens: Record<ScreenKey, ScreenState>) {
  const keys: ScreenKey[] = ["desktop", "tablet", "mobile"];
  return {
    broken: keys.filter((k) => screens[k] === "broken"),
    unchecked: keys.filter((k) => screens[k] === "unchecked"),
  };
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error("색은 #RRGGBB 형식이어야 해요");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** 기준: 보통 글자 4.5, 큰 글자 3.0. 판정은 반올림 전 값으로 하고, 보이는 값은 버림한다. */
export function measureTextContrast(samples: ContrastSample[]) {
  return samples.map((s) => {
    const raw = contrastRatio(s.fg, s.bg);
    const need = s.large ? 3 : 4.5;
    return { ...s, ratio: Math.floor(raw * 10) / 10, need, pass: raw >= need };
  });
}

export type Light = "ok" | "bad" | "todo";
export type Reason = { area: "권리" | "점검" | "데모"; level: "bad" | "todo"; text: string };
const SCREEN_NAME: Record<ScreenKey, string> = { desktop: "데스크톱", tablet: "태블릿", mobile: "모바일" };

/** 플러그인은 구경용 페이지가 없을 수 있다. 주소를 적었으면 템플릿과 똑같이 검사한다. */
export const needsDemo = (item: Item) => item.kind === "템플릿" || !!item.demoUrl;

/** 출시 준비 판정. 이유가 하나라도 남으면 준비 완료가 아니다. */
export function judgeReleaseReady(item: Item, today: string) {
  const reasons: Reason[] = [];
  const unlicensed = blockUnlicensedAssets(item.assets, today);
  if (item.assets.length === 0) reasons.push({ area: "권리", level: "todo", text: "기록한 자산이 아직 없어요" });
  for (const kind of ["글꼴", "이미지", "아이콘"] as const) {
    const n = countAssets(unlicensed.filter((a) => a.kind === kind));
    if (n) reasons.push({ area: "권리", level: "bad", text: `${kind} ${n}개의 권리 확인이 끝나지 않았어요` });
  }
  const demoNeeded = needsDemo(item);
  if (demoNeeded) {
    const { broken, unchecked } = checkBreakpoints(item.screens);
    const names = (ks: ScreenKey[]) => ks.map((k) => SCREEN_NAME[k]).join("·");
    if (broken.length) reasons.push({ area: "점검", level: "bad", text: `${names(broken)} 화면이 깨져 있어요` });
    if (unchecked.length) reasons.push({ area: "점검", level: "todo", text: `${names(unchecked)} 화면을 아직 확인하지 않았어요` });
  }
  const measured = measureTextContrast(item.contrast);
  const low = measured.filter((c) => !c.pass);
  if (!measured.length) reasons.push({ area: "점검", level: "todo", text: "글자 대비를 아직 재지 않았어요" });
  if (low.length) reasons.push({ area: "점검", level: "bad", text: `${low[0].name} 대비가 ${low[0].ratio.toFixed(1)}이에요. ${low[0].need.toFixed(1)} 이상이어야 해요${low.length > 1 ? ` (외 ${low.length - 1}곳)` : ""}` });
  if (demoNeeded) {
    if (item.brokenLinks === null) reasons.push({ area: "점검", level: "todo", text: "데모의 링크 확인이 끝나지 않았어요" });
    else if (item.brokenLinks > 0) reasons.push({ area: "점검", level: "bad", text: `깨진 링크나 빈 버튼이 ${item.brokenLinks}개 있어요` });
    if (item.demo === "failed") reasons.push({ area: "데모", level: "bad", text: "데모에 개인정보가 있어요. 페이지에서 지우고 다시 검사해 주세요" });
    if (item.demo === "unchecked") reasons.push({ area: "데모", level: "todo", text: "데모 내용 점검이 끝나지 않았어요" });
  }

  const light = (rs: Reason[]): Light => (rs.some((r) => r.level === "bad") ? "bad" : rs.length ? "todo" : "ok");
  const lights = {
    rights: light(reasons.filter((r) => r.area === "권리")),
    check: light(reasons.filter((r) => r.area !== "권리")),
    version: (item.versions.length ? "ok" : "todo") as Light,
  };
  return { ready: reasons.length === 0, reasons, lights, unlicensed: countAssets(unlicensed), assetCount: countAssets(item.assets) };
}

/** 손님에게 실제로 보이는가. DB의 bench_store_items()와 같은 규칙: 권리가 모자라거나 데모에 개인정보가 있으면 자동으로 내려간다. */
export function shelfState(item: Item, today: string): "off" | "on" | "hidden" {
  if (!item.shelf.published && item.shelf.review !== "승인") return "off";
  return item.assets.length && !blockUnlicensedAssets(item.assets, today).length && !item.scan?.personal.length ? "on" : "hidden";
}
/** 기한이 곧 끝나는 라이선스를 가까운 순으로 */
export function soonExpiring(items: Item[], today: string, within = 30) {
  return items.flatMap((item) => item.assets.filter((a) => a.expiresAt && a.expiresAt >= today).map((a) => ({ item, asset: a, days: dayNo(a.expiresAt!) - dayNo(today) })))
    .filter((x) => x.days <= within).sort((a, b) => a.days - b.days);
}

/** 자동 검사 결과와 직접 확인을 합쳐 판정한다. 개인정보가 하나라도 있으면 예외 없이 막는다. */
export function judgeDemo(scan: Scan | null, confirm: DemoConfirm): { brokenLinks: number | null; demo: DemoState } {
  if (!scan) return { brokenLinks: null, demo: "unchecked" };
  const bad = scan.broken.length + scan.empty.length;
  const whole = scan.unknown.length === 0; // 못 읽은 페이지가 있으면 통과로 치지 않는다
  return {
    brokenLinks: bad || (whole && (!scan.plain.length || confirm.plain) ? 0 : null),
    demo: scan.personal.length ? "failed" : whole && confirm.name && confirm.photo && confirm.brand ? "passed" : "unchecked",
  };
}

/** 출시 점검 네 가지의 상태 */
export function checkSteps(item: Item) {
  const { broken, unchecked } = checkBreakpoints(item.screens);
  const c = measureTextContrast(item.contrast);
  const demo = needsDemo(item) ? {
    links: (item.brokenLinks === null ? "todo" : item.brokenLinks ? "bad" : "ok") as Light,
    screens: (broken.length ? "bad" : unchecked.length ? "todo" : "ok") as Light,
    demo: (item.demo === "failed" ? "bad" : item.demo === "passed" ? "ok" : "todo") as Light,
  } : null;
  return { contrast: (c.some((x) => !x.pass) ? "bad" : c.length ? "ok" : "todo") as Light, demo };
}

/** 같은 주문 번호는 한 번만 세고, 환불로 표시된 주문은 뺀다. month는 YYYY-MM. */
export function aggregateSalesByItem(sales: Sale[], month?: string) {
  const refunded = new Set(sales.filter((s) => s.refunded).map((s) => s.orderNo));
  const seen = new Set<string>();
  const byItem: Record<string, number> = {};
  let total = 0;
  for (const s of sales) {
    if (seen.has(s.orderNo) || refunded.has(s.orderNo)) continue;
    if (month && !s.date.startsWith(month)) continue;
    seen.add(s.orderNo);
    byItem[s.itemId] = (byItem[s.itemId] ?? 0) + 1;
    total++;
  }
  return { total, byItem };
}

const dayNo = (ymd: string) => Math.floor(Date.parse(`${ymd.slice(0, 10)}T00:00:00Z`) / 86400000);
/** 답을 기다리는 문의를 오래된 순으로. 하루가 지나면 due. */
export function remindPendingInquiries(inquiries: Inquiry[], today: string) {
  return inquiries
    .filter((q) => q.status === "대기")
    .map((q) => ({ ...q, days: dayNo(today) - dayNo(q.receivedAt) }))
    .map((q) => ({ ...q, due: q.days >= 1 }))
    .sort((a, b) => b.days - a.days);
}
