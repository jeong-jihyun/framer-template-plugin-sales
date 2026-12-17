"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, Logo, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "현황", icon: "home" },
  { href: "/admin/items", label: "상품", icon: "items" },
  { href: "/admin/sales", label: "수익", icon: "sales" },
  { href: "/admin/orders", label: "의뢰", icon: "inquiries" },
  { href: "/admin/settings", label: "설정", icon: "settings" },
];

/** own: 상점 주인이거나 로그인 전 예시 화면. 제작자에게는 자기 일에 쓰는 메뉴만 보인다. */
export function Shell({ children, email, own }: { children: React.ReactNode; email: string | null; own: boolean }) {
  const path = usePathname();
  return (
    <div className="shell">
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="brand"><Link href="/admin"><Logo /></Link><div className="links"><Link href="/">상점 보기</Link>{(email ? <Link className="account" href="/admin/settings" title={email}>{email.split("@")[0]}</Link> : <Link className="account" href={`/login?next=${encodeURIComponent(path)}`}>로그인</Link>)}</div></header>
      <nav className={own ? "nav" : "nav four"} aria-label="주 메뉴">
        {TABS.filter((t) => own || t.href !== "/admin/orders").map((t) => {
          const on = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href) || (t.href === "/admin/items" && (path.startsWith("/admin/plugins") || path.startsWith("/admin/review"))) || (t.href === "/admin/orders" && (path.startsWith("/admin/inquiries") || path.startsWith("/admin/playbook")));
          return (
            <Link key={t.href} href={t.href} className="tab" aria-current={on ? "page" : undefined}>
              <span className="tab-icon"><Icon name={t.icon} /></span>{t.label}
            </Link>
          );
        })}
      </nav>
      <main id="main" className="main">{children}</main>
    </div>
  );
}
