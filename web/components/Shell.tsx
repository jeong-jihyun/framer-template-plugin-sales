"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, Logo, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "현황", icon: "home" },
  { href: "/items", label: "상품", icon: "items" },
  { href: "/sales", label: "수익", icon: "sales" },
  { href: "/inquiries", label: "문의", icon: "inquiries" },
  { href: "/settings", label: "설정", icon: "settings" },
];

export function Shell({ children, email }: { children: React.ReactNode; email: string | null }) {
  const path = usePathname();
  return (
    <div className="shell">
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="brand"><Link href="/"><Logo /></Link>{path !== "/login" && (email ? <Link className="account" href="/settings" title={email}>{email.split("@")[0]}</Link> : <Link className="account" href={`/login?next=${encodeURIComponent(path)}`}>로그인</Link>)}</header>
      <nav className="nav" aria-label="주 메뉴">
        {TABS.map((t) => {
          const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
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
