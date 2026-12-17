"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const PICK = ".two-ways h2, .way, .shelf > h2, .shelf > ul > li, .plug-list > li, .make h2, .make ol > li, .how > h2, .how ol > li, .faq > h2, .faq details, .product .card:not(:has(iframe, form, input))";
/**
 * 스크롤해서 화면에 들어오는 것을 부드럽게 띄운다. 내릴 때는 아래에서, 올릴 때는 위에서 온다.
 * 화면 밖에 있는 것만 감추므로 스크립트가 안 돌면 처음부터 모두 보인다. 움직임 줄이기를 켠 기기에서는 쓰지 않는다.
 */
export function ScrollFx() {
  const path = usePathname();
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    if (calm.matches || !("IntersectionObserver" in window)) return;
    const all = [...document.querySelectorAll<HTMLElement>(PICK)].filter((e) => !e.parentElement?.closest(PICK));
    // 나타나기는 화면 안으로 조금 들어왔을 때, 감추기는 화면을 완전히 벗어났을 때만. 보이는 도중에 사라지지 않는다.
    const show = new IntersectionObserver((seen) => { for (const s of seen) { const e = s.target as HTMLElement; if (s.isIntersecting && e.dataset.see) e.dataset.see = "in"; } }, { rootMargin: "0px 0px -8% 0px" });
    const hide = new IntersectionObserver((seen) => { for (const s of seen) if (!s.isIntersecting) (s.target as HTMLElement).dataset.see = s.boundingClientRect.top > 0 ? "below" : "above"; });
    for (const e of all) {
      let n = 0, p = e.previousElementSibling as HTMLElement | null;
      while (p && p.offsetTop === e.offsetTop) { n++; p = p.previousElementSibling as HTMLElement | null; }
      e.style.setProperty("--turn", String(n)); hide.observe(e); show.observe(e);
    }
    const stop = () => { show.disconnect(); hide.disconnect(); for (const e of all) delete e.dataset.see; };
    calm.addEventListener("change", stop);
    return () => { calm.removeEventListener("change", stop); stop(); };
  }, [path]);
  return null;
}
