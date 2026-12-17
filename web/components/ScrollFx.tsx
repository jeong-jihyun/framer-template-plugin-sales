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
    const eye = new IntersectionObserver((seen) => { for (const s of seen) {
      const e = s.target as HTMLElement;
      e.dataset.see = s.isIntersecting ? "in" : s.boundingClientRect.top > 0 ? "below" : "above";
    } });
    for (const e of all) {
      let n = 0, p = e.previousElementSibling as HTMLElement | null;
      while (p && p.offsetTop === e.offsetTop) { n++; p = p.previousElementSibling as HTMLElement | null; }
      e.style.setProperty("--turn", String(n)); eye.observe(e);
    }
    const stop = () => { eye.disconnect(); for (const e of all) delete e.dataset.see; };
    calm.addEventListener("change", stop);
    return () => { calm.removeEventListener("change", stop); stop(); };
  }, [path]);
  return null;
}
