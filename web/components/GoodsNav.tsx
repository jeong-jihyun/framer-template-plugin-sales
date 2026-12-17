import Link from "next/link";
export const GOODS = [["items", "템플릿", "/admin/items"], ["list", "플러그인", "/admin/plugins?tab=list"], ["packs", "추천 묶음", "/admin/plugins?tab=packs"], ["shops", "가맹점", "/admin/plugins?tab=shops"], ["makers", "제작자", "/admin/review"]] as const;
export type GoodsTab = (typeof GOODS)[number][0];
/** 상품 아래 다섯 화면을 오가는 단추. 어느 화면에서나 같은 순서로 보인다. */
export function GoodsNav({ on, n }: { on: GoodsTab; n: Partial<Record<GoodsTab, number>> }) {
  return <nav className="filters goods-nav" aria-label="상품 종류">{GOODS.map(([k, name, href]) => <Link key={k} className={on === k ? "on" : ""} aria-current={on === k ? "page" : undefined} href={href}>{name}{n[k] === undefined ? "" : ` ${n[k]}`}</Link>)}</nav>;
}
