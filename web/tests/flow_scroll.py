# 스크롤 효과: 내려도 올려도 화면 안의 것은 반드시 보인다
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; bad=[]
def ok(n,c):
    print("OK " if c else "NO ",n); c or bad.append(n)
HID="[...document.querySelectorAll('[data-see]')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight*.9&&getComputedStyle(e).opacity<.99}).length"
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in ((390,844),(1280,800)):
        g=b.new_page(viewport=dict(width=w,height=h)); err=[]; g.on("pageerror",lambda e:err.append(str(e))); g.goto(U+"/"); g.wait_for_timeout(500)
        ok(f"{w} 효과 대상 있음",g.evaluate("document.querySelectorAll('[data-see=below]').length")>5)
        H=g.evaluate("document.documentElement.scrollHeight"); n=0
        for y in [*range(0,H,h//2),*range(H,-1,-h//2)]:
            g.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})"); g.wait_for_timeout(1900); n+=g.evaluate(HID)
        ok(f"{w} 내리고 올려도 화면 안은 모두 보임",n==0); ok(f"{w} 옆으로 안 밀림",g.evaluate("document.documentElement.scrollWidth<=innerWidth")); ok(f"{w} 오류 없음",not err)
        g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(300); g.click(".hero a[href='#items']"); g.wait_for_timeout(120); a=g.evaluate("scrollY"); g.wait_for_timeout(1800); z=g.evaluate("scrollY"); ok(f"{w} 둘러보기는 미끄러지듯 이동",a<z*.8 and z>500)
        g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.click("a[href='/plugins'] >> nth=0"); g.wait_for_url(U+"/plugins"); g.wait_for_timeout(1200); g.mouse.wheel(0,900); g.wait_for_timeout(2000)
        ok(f"{w} 다른 화면으로 옮겨도 됨",g.evaluate("document.querySelectorAll('[data-see]').length")>3 and g.evaluate(HID)==0)
        m=g.get_by_role("button",name="더 보기"); m.click(); g.wait_for_timeout(900); g.mouse.wheel(0,900); g.wait_for_timeout(2000); ok(f"{w} 더 보기로 늘린 것도 보임",g.evaluate(HID)==0)
    c=b.new_context(reduced_motion="reduce"); g=c.new_page(); g.goto(U+"/"); g.wait_for_timeout(500); ok("움직임 줄이기면 효과 없음",g.evaluate("document.querySelectorAll('[data-see]').length")==0)
    c=b.new_context(java_script_enabled=False); g=c.new_page(); g.goto(U+"/"); ok("스크립트가 없어도 모두 보임",g.locator("[data-see]").count()==0)
print("모두 통과" if not bad else f"실패 {bad}")
