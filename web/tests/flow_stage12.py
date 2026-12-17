# 12단계: 상품 화면 하나에 템플릿·플러그인·추천 묶음·가맹점. /tmp/up.sh 로 가짜 DB와 서버를 켠 뒤 실행
import sys, urllib.request
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; D=sys.argv[1] if len(sys.argv)>1 else "/tmp/s12"; bad=[]
import os; os.makedirs(D,exist_ok=True); open(D+"/c.png","wb").write(bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082"))
def ok(n,c): print(("OK  " if c else "FAIL"),n); bad.append(n) if not c else None
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}); g=ctx.new_page(); errs=[]; g.on("pageerror",lambda e:errs.append(str(e)))
    go=lambda u:g.goto(U+u)
    go("/"); ok("상점: 템플릿 3개와 플러그인 6개", g.locator(".goods").count()==3 and g.locator(".plug").count()==6); ok("옛 그림 그대로", g.locator(".goods img").first.get_attribute("src")=="/covers/cafe.webp")
    for a,z in (("booking","booking"),("calculator","calculator"),("order","card-pay")): go("/t/"+a); ok(f"옛 주소 {a} 이어짐", g.url==U+"/plugins/"+z)
    go("/plugins/booking"); t=g.locator("main").inner_text(); ok("예약 신청: 견본·값·달마다 없음", "50,000원" in t and "달마다 내는 돈은 없어요" in t and "0원이고" not in t and "전용 설정 주소" not in t and g.frame_locator("iframe").locator("body").inner_text()!="")
    go("/t/cafe"); ok("카페 화면: 예정가와 묶음", "$39~$79" in g.locator(".buy").inner_text() and "450,000원" in g.locator(".pack").inner_text()); g.get_by_text("이런 것으로 만들어 주세요").click(); g.wait_for_url("**/order?**"); ok("의뢰서에 이어짐", g.input_value("#like")=="모퉁이 커피")
    go("/ask?t=booking"); ok("문의에 플러그인 이름", "예약 신청" in g.locator("select").first.locator("option:checked").inner_text())
    go("/admin/items"); ok("로그인 전 예시에도 다섯 단추", g.locator(".goods-nav a").count()==5)
    go("/login"); g.fill("#email","s12@example.com"); g.click("button.btn"); g.fill("#code","123456"); g.wait_for_url(U+"/admin")
    go("/admin/items"); ok("단추와 개수", g.locator(".goods-nav").inner_text().split("\n")==["템플릿 3","플러그인 70","추천 묶음 7","가맹점 0","제작자 0"]); ok("템플릿 3개가 견본으로 보임", g.locator(".item-card").count()==3 and g.locator(".item-card .chip").all_inner_texts()==["견본으로 보임"]*3); g.screenshot(path=D+"/items.png",full_page=True)
    for n,w in (("플러그인","플러그인 새로 등록하기"),("추천 묶음","업종 묶음 더하기"),("가맹점","가맹점 새로 만들기"),("템플릿","템플릿 새로 등록하기")):
        g.locator(".goods-nav a",has_text=n).click(); g.locator(".goods-nav a.on",has_text=n).wait_for(); ok(f"{n} 화면", g.get_by_text(w).first.is_visible())
    # 고치면 상점에 반영
    g.locator(".item-card",has_text="차곡").click(); g.wait_for_url("**/admin/items/*"); g.fill("#priceText","$55"); g.locator("form",has=g.locator("#priceText")).get_by_role("button",name="저장").click(); g.get_by_text("저장했어요").wait_for(); g.screenshot(path=D+"/item.png",full_page=True)
    S=g.locator("form",has=g.locator("#summary")); item=g.url
    g.fill("#summary","바꾼 소개"); g.fill("#has","- 첫째\n둘째"); S.get_by_role("button",name="저장",exact=True).click(); S.get_by_text("저장했어요").wait_for(); go("/t/saas"); t=g.locator("main").inner_text(); ok("값·소개·목록이 상점에 반영", "$55" in t and "바꾼 소개" in t and "첫째" in t and "- 첫째" not in t)
    g.goto(item); g.get_by_label("견본으로 상점에 보이기").uncheck(); S.get_by_role("button",name="저장",exact=True).click(); S.get_by_text("저장했어요").wait_for(); go("/"); ok("숨기면 상점에서 빠짐", g.locator(".goods").count()==2); ok("숨긴 주소는 404", g.goto(U+"/t/saas").status==404)
    # 새 템플릿
    go("/admin/items"); g.get_by_role("button",name="템플릿 새로 등록하기").click(); g.get_by_role("button",name="등록",exact=True).click(); ok("빈 이름 안내", g.locator("#name-err").inner_text()!=""); g.fill("#name","동네 병원"); g.select_option("#new-field","병원"); g.get_by_role("button",name="등록",exact=True).click(); g.get_by_text("을 등록했어요").wait_for()
    g.locator(".item-card",has_text="동네 병원").click(); g.wait_for_url("**/admin/items/*"); new=g.url; g.get_by_label("견본으로 상점에 보이기").check(); sv=S.get_by_role("button",name="저장",exact=True); sv.click(); ok("소개 없이는 막힘", (g.get_by_text("한 줄 소개를 적어야").wait_for() or True)); g.fill("#summary","진료 시간을 먼저 보여 줘요"); sv.click(); ok("그림 없이는 막힘", (g.get_by_text("대표 그림을 올려야").wait_for() or True)); g.set_input_files("#cover",D+"/c.png"); sv.click(); S.get_by_text("저장했어요").wait_for(); ok("상태 문구", g.get_by_text("견본으로 보이고 있어요").is_visible())
    go("/"); ok("새 템플릿이 상점에", g.locator(".goods",has_text="동네 병원").count()==1); g.locator(".goods",has_text="동네 병원").click(); g.wait_for_url("**/t/*"); t=g.locator("main").inner_text(); ok("병원 묶음도 함께", "추천 풀 패키지" in t and "네이버 예약" in t); g.get_by_text("이런 것으로 만들어 주세요").click(); g.wait_for_url("**/order?**"); ok("업종까지 이어짐", g.input_value("#like")=="동네 병원")
    g.goto(new); g.get_by_role("button",name="지우기").click(); g.get_by_text("완전히 지우기").click(); g.wait_for_url("**/admin/items"); go("/"); ok("지우면 상점에서도 빠짐", g.locator(".goods",has_text="동네 병원").count()==0)
    g.goto(item); g.get_by_label("견본으로 상점에 보이기").check(); S.get_by_role("button",name="저장",exact=True).click(); S.get_by_text("저장했어요").wait_for()
    for w in (320,360,390,698,890,1280):
        g.set_viewport_size({"width":w,"height":844})
        for u in ("/","/plugins","/plugins/booking","/t/cafe","/admin/items","/admin/plugins","/admin/plugins?tab=packs","/admin/plugins?tab=shops",item[len(U):]):
            go(u); x=g.evaluate("document.documentElement.scrollWidth-innerWidth"); ok(f"{w} {u} 넘침",False) if x>0 else None
            if w in(360,698,1280) and u in("/","/admin/items","/admin/plugins"): g.wait_for_timeout(300); g.screenshot(path=f"{D}/w{w}{u.replace('/','_')}.png",full_page=u!="/admin/plugins")
    urllib.request.urlopen("http://127.0.0.1:54399/down?v=1"); go("/"); ok("DB 장애 안내", g.get_by_text("상품을 불러오지 못했어요").is_visible()); urllib.request.urlopen("http://127.0.0.1:54399/down?v=0")
    ok("화면 오류 없음", not errs); print(errs)
print("실패",bad) if bad else print("모두 통과"); sys.exit(bool(bad))
