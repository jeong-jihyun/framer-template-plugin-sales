const P = {
  home: <><path d="M4 11 12 4l8 7" /><path d="M6 9.5V20h12V9.5" /></>,
  items: <><rect x="3.5" y="5" width="11" height="14" rx="2" /><path d="M18 8v11M21 10v7" /></>,
  sales: <><path d="M4 20h16" /><path d="M7 16v-4M12 16V6M17 16V9" /></>,
  inquiries: <><path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 4v-4H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z" /><path d="M8 10.5h8" /></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  next: <path d="m9 5 7 7-7 7" />,
  ok: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  bad: <path d="M12 6v7.5M12 17.5v.01" />,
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
