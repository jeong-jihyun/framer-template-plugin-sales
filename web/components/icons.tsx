const P = {
  home: <><path d="m3.5 11.5 8.5-7.5 8.5 7.5" /><path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5" /><path d="M10 20v-5h4v5" /></>,
  items: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M3.5 9.5h17M10 9.5v10" /></>,
  sales: <><path d="M4 4v14a2 2 0 0 0 2 2h14" /><path d="m8 14 3.5-4 3 2.5L20 6.5" /></>,
  inquiries: <><path d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5Z" /><path d="M8 9h8M8 12.5h5" /></>,
  settings: <><path d="M4 7.5h8M18 7.5h2M4 16.5h2M12 16.5h8" /><circle cx="15" cy="7.5" r="2.5" /><circle cx="9" cy="16.5" r="2.5" /></>,
  next: <path d="m9 5 7 7-7 7" />,
  ok: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  bad: <path d="m7 7 10 10M17 7 7 17" />,
  todo: <path d="M7 12h10" />,
};
export type IconName = keyof typeof P;
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>
  );
}
export function Logo() {
  return <span className="logo-mark" aria-hidden="true"><b /><b /><b /><b /></span>;
}
