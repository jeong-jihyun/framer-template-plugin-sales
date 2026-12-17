# 무료 부품 60개: 찾기, 견본, 의뢰, 관리. /tmp/up.sh 로 가짜 DB와 서버를 켠 뒤 실행
import sys, json, os
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; D=sys.argv[1] if len(sys.argv)>1 else "/tmp/sf"; os.makedirs(D,exist_ok=True); bad=[]
free=json.load(open(os.path.join(os.path.dirname(__file__),"../supabase/free.seed.json")))
def ok(n,c): print(("OK  " if c else "FAIL"),n); bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}); g=ctx.new_page(); errs=[]; g.on("pageerror",lambda e:errs.append(g.url+" "+str(e)[:150])); go=lambda u:g.goto(U+u)
    go("/"); g.get_by_text("플러그인 70개 모두 보기").click(); g.wait_for_url("**/plugins"); ok("개수 단추", g.locator(".filters button").all_inner_texts()==["전체 70","무료 64","유료 6"]); g.screenshot(path=D+"/list.png")
    g.locator("button.more").click(); ok("더 보기", g.locator(".plug").count()==36); g.locator("button.more").click(); g.locator("button.more").click(); ok("끝까지 70개", g.locator(".plug").count()==70 and g.locator("button.more").count()==0)
    g.fill("#plug-q","영업 시간"); ok("찾기", g.locator(".plug b").first.inner_text()=="영업시간표"); g.fill("#plug-q","ㅋㅋㅋ"); ok("없을 때 안내", g.get_by_text("맞는 플러그인이 없어요").is_visible()); g.get_by_text("처음부터 다시 보기").click(); ok("되돌리기", g.locator(".plug").count()==12)
    g.select_option("#plug-f","병원"); g.get_by_role("button",name="무료").click(); n=g.locator(".filters button").nth(1).inner_text(); ok("업종 고르기 "+n, 5<int(n.split()[1])<64)
    low=[]
    for x in free:
        go("/plugins/"+x["slug"]); f=g.frame_locator("iframe"); f.locator("#part").wait_for(state="attached"); g.wait_for_timeout(350)
        fr=[q for q in g.frames if "/parts/" in q.url][0]; fr.evaluate("scrollTo(0,300)") if x["slug"]=="back-to-top" else None; g.wait_for_timeout(200 if x["slug"]=="back-to-top" else 0); st=fr.evaluate("({h:document.getElementById('part').scrollHeight,k:document.getElementById('part').childElementCount,o:document.documentElement.scrollWidth-innerWidth,v:innerHeight,s:document.documentElement.scrollHeight,pg:!document.getElementById('page').hidden})")
        if not st["k"] or st["o"]>0 or (not st["pg"] and st["s"]>st["v"]+2 and st["v"]<880) or g.evaluate("document.documentElement.scrollWidth-innerWidth")>0: low.append((x["slug"],st))
    ok("견본 60개가 모두 뜨고 넘치거나 잘리지 않음", not low); print(low)
    go("/plugins/open-now"); g.screenshot(path=D+"/detail.png",full_page=True); g.get_by_text("처음부터 다시 해 보기").click(); g.frame_locator("iframe").get_by_text("영업").first.wait_for()
    go("/plugins/coupon-copy"); g.get_by_text("이 플러그인으로 의뢰하기").click(); g.wait_for_url("**/order?**"); ok("고른 무료 부품이 의뢰서 앞에", g.locator("label.tick",has_text="쿠폰 번호 복사").locator("input").is_checked()); ok("나머지는 접힘", not g.get_by_text("와이파이·편의 안내").is_visible()); g.screenshot(path=D+"/order.png",full_page=True); g.get_by_text("다른 플러그인").first.click(); ok("펼치면 보임", g.get_by_text("와이파이·편의 안내").is_visible())
    go("/login"); g.fill("#email","free@example.com"); g.click("button.btn"); g.fill("#code","123456"); g.wait_for_url(U+"/admin"); go("/admin/plugins"); ok("관리 70개", "플러그인 70" in g.locator(".goods-nav").inner_text() and g.locator("form").count()==0)
    g.fill("#book-q","공지 띠"); s=g.locator("section.card",has=g.get_by_role("heading",name="공지 띠")); s.get_by_text("고치기").click(); g.fill("#notice-bar-summary","바꾼 공지 소개"); s.get_by_role("button",name="저장").click(); s.get_by_text("저장했어요").wait_for(); go("/plugins/notice-bar"); ok("고친 것이 손님 화면에", g.get_by_text("바꾼 공지 소개").is_visible() and g.locator("iframe.part").count()==1)
    go("/admin/plugins"); g.fill("#book-q","뽑기 원판"); s=g.locator("section.card",has=g.get_by_role("heading",name="뽑기 원판")); s.get_by_text("고치기").click(); s.get_by_label("상점에 보이기").uncheck(); s.get_by_role("button",name="저장").click(); s.get_by_text("저장했어요").wait_for(); go("/plugins"); ok("숨기면 상점에서 빠짐", g.locator(".filters button").first.inner_text()=="전체 69")
    go("/admin/plugins?tab=packs"); k=g.locator("section.card",has=g.get_by_role("heading",name="병원")).first; k.get_by_text("다른 플러그인").first.click(); k.get_by_label("진료 과목 안내").check(); k.get_by_role("button",name="저장").click(); k.get_by_text("저장했어요").wait_for(); go("/plugins"); ok("묶음에 무료 부품 더하기", "진료 과목 안내" in g.locator(".pack",has_text="병원").first.inner_text())
    for w in (320,360,698,890,1280):
        g.set_viewport_size({"width":w,"height":844})
        for u in ("/","/plugins","/plugins/menu-tabs","/order","/admin/plugins","/admin/plugins?tab=packs"):
            go(u); g.wait_for_timeout(150); x=g.evaluate("document.documentElement.scrollWidth-innerWidth"); ok(f"{w} {u} 넘침",False) if x>0 else None
    g.screenshot(path=D+"/w.png"); go("/plugins"); g.screenshot(path=D+"/list1280.png")
    ok("화면 오류 없음", not errs); print(errs[:5])
print("실패",bad) if bad else print("모두 통과"); sys.exit(bool(bad))
