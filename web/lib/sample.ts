// 설계 시안의 예시 값. 로그인·저장(2단계)이 붙기 전까지 화면을 확인하는 용도다.
import { NO_SHELF, type Asset, type Inquiry, type Item, type Sale } from "./core";

export const SAMPLE_TODAY = "2026-12-15";

const font: Asset = { id: "a1", qty: 1, name: "본문 글꼴", kind: "글꼴", license: "OFL", evidence: "재배포 허용 · 사본 보관", commercial: true, redistribute: true };
const photo = (qty: number): Asset => ({ id: "a2", qty, name: "책상 사진", kind: "이미지", license: "직접 촬영", evidence: "제작자 소유", commercial: true, redistribute: true });
const good = { name: "본문", fg: "#1B2620", bg: "#FFFFFF" };

const ready = (id: string, name: string, kind: Item["kind"], paid: boolean, version: string): Item => ({
  id, name, kind, paid, priceText: "", pages: kind === "템플릿" ? 4 : undefined, compat: "", licenseText: "구매자 1인 · 사이트 무제한 · 템플릿 재판매 금지",
  assets: [font, photo(2)],
  screens: { desktop: "ok", tablet: "ok", mobile: "ok" }, contrast: [good], brokenLinks: 0, demo: "passed", demoUrl: "", scan: null, confirm: {}, shelf: NO_SHELF,
  versions: [{ number: version, date: "2026-11-20", changes: "첫 공개", noticed: true }],
});

export const items: Item[] = [
  {
    ...ready("afternoon-portfolio", "오후의 포트폴리오", "템플릿", true, "1.4"), pages: 6,
    assets: [
      font, { ...font, id: "a3", name: "제목 글꼴" }, { ...font, id: "a4", name: "숫자 글꼴" }, photo(13),
      { id: "a5", qty: 1, name: "카페 사진", kind: "이미지", license: "", evidence: "", commercial: false, redistribute: false },
    ],
    versions: [
      { number: "1.4", date: "2026-11-28", changes: "모바일 메뉴 고침", noticed: false },
      { number: "1.3", date: "2026-10-15", changes: "다크 모드 추가", noticed: true },
      { number: "1.2", date: "2026-09-02", changes: "글꼴 교체(OFL)", noticed: true },
    ],
  },
  ready("small-shop-landing", "작은 가게 랜딩", "템플릿", true, "2.1"),
  { ...ready("table-autofill", "표 자동 채우기", "플러그인", false, "0.9"), contrast: [good, { name: "버튼 글자", fg: "#FFFFFF", bg: "#8F8F8F" }] },
  ready("studio-one-page", "한 장 작업실", "템플릿", true, "1.1"),
  ready("weekend-class", "주말 클래스 소개", "템플릿", false, "1.0"),
  ready("photo-diary", "사진 일기장", "템플릿", true, "1.2"),
  ready("color-namer", "색 이름 붙이기", "플러그인", false, "1.0"),
  {
    ...ready("bakery-menu", "동네 빵집 메뉴판", "템플릿", true, "0.1"),
    screens: { desktop: "ok", tablet: "unchecked", mobile: "unchecked" }, demo: "unchecked", versions: [],
  },
];

const sale = (no: number, itemId: string, day: number): Sale => ({ orderNo: `EX-${1000 + no}`, itemId, date: `2026-12-${String(day).padStart(2, "0")}`, refunded: false });
const shop = Array.from({ length: 9 }, (_, i) => sale(i, "small-shop-landing", i + 2));
const folio = Array.from({ length: 4 }, (_, i) => sale(20 + i, "afternoon-portfolio", i * 3 + 1));
// 겹친 줄 2개는 일부러 넣었다. 15줄을 올려도 13건으로 세야 한다.
export const sales: Sale[] = [...shop, ...folio, shop[0], folio[1]];
export const SALES_GOAL = 20;

export const inquiries: Inquiry[] = [
  { id: "q1", itemId: "small-shop-landing", summary: "모바일에서 메뉴가 안 열려요", receivedAt: "2026-12-10", status: "대기" },
  { id: "q2", itemId: "afternoon-portfolio", summary: "글꼴 바꾸는 법", receivedAt: "2026-12-11", status: "대기" },
  { id: "q3", itemId: "afternoon-portfolio", summary: "환불하고 싶어요", receivedAt: "2026-12-11", status: "대기", refund: true },
  { id: "q4", itemId: "photo-diary", summary: "사진 비율을 바꾸고 싶어요", receivedAt: "2026-12-03", status: "답변함" },
];

export const referrals = [
  { id: "r1", code: "", name: "템플릿 소개 글", place: "블로그", url: "", disclosed: true, total: 41, month: 12 },
  { id: "r2", code: "", name: "만드는 과정 영상", place: "영상", url: "", disclosed: true, total: 18, month: 7 },
  { id: "r3", code: "", name: "월간 소식", place: "뉴스레터", url: "", disclosed: false, total: 6, month: 6 },
];
