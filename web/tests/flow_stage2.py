from playwright.sync_api import sync_playwright
import urllib.request
U="http://localhost:3111"; D="/tmp/"
def ok(n,c): print(("OK  " if c else "FAIL"),n)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":390,"height":844}); g=c.new_page(); errs=[]
    g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    g.goto(U+"/admin"); ok("비로그인 예시", g.get_by_text("예시 데이터").is_visible()); g.screenshot(path=D+"p1.png")
    g.locator(".sample .btn").click(); g.wait_for_url("**/login**"); g.wait_for_selector("#email")
    g.fill("#email","abc"); g.click("button.btn"); ok("메일 형식 오류", "다시 확인" in g.locator("#login-err").inner_text())
    g.fill("#email","maker@example.com"); g.click("button.btn"); g.wait_for_selector("#code"); g.screenshot(path=D+"p2.png")
    g.fill("#code","000000"); g.wait_for_function("document.querySelector('#login-err').textContent"); ok("틀린 번호", "맞지 않거나" in g.locator("#login-err").inner_text())
    g.fill("#code","123456"); g.wait_for_url(U+"/admin"); g.get_by_text("첫 템플릿을 등록").wait_for(); ok("로그인 뒤 빈 화면", not g.get_by_text("예시 데이터").is_visible()); g.screenshot(path=D+"p3.png")
    g.get_by_text("상품 등록하러 가기").click(); g.wait_for_selector("#name")
    g.click("form .btn"); ok("빈 이름 막음","적어 주세요" in g.locator("#name-err").inner_text())
    g.fill("#name","가"*41); g.click("form .btn"); ok("41자 막음","40자" in g.locator("#name-err").inner_text())
    g.fill("#name","<b>첫 랜딩</b>"); g.get_by_text("무료").click(); g.screenshot(path=D+"p4.png")
    c.set_offline(True); g.click("form .btn"); g.get_by_text("연결이 끊겼어요").wait_for(); ok("끊겨도 입력 유지", g.input_value("#name")=="<b>첫 랜딩</b>"); c.set_offline(False)
    g.click("form .btn"); g.locator(".item-card b").wait_for(); ok("저장·글자 그대로", g.locator(".item-card b").inner_text()=="<b>첫 랜딩</b>"); ok("무료 저장","무료" in g.locator(".item-card .meta").inner_text())
    g.reload(); ok("새로고침 뒤 유지", g.locator(".item-card b").count()==1); g.screenshot(path=D+"p5.png")
    g.goto(U+"/admin/settings"); g.fill("#goal","0"); g.click("form .btn"); ok("목표 0 막음","숫자로" in g.locator("#goal-err").inner_text())
    g.fill("#goal","30"); g.click("form .btn"); g.get_by_text("저장했어요").wait_for(); g.screenshot(path=D+"p6.png"); g.goto(U+"/admin"); ok("목표 반영", g.get_by_text("목표 30건").is_visible()); g.screenshot(path=D+"p7.png",full_page=True)
    for w in (320,390,700,890,1280):
        for path in ("/admin","/admin/items","/admin/settings"):
            g.set_viewport_size({"width":w,"height":844}); g.goto(U+path); sw=g.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,path,sw)
    g.screenshot(path=D+"p8.png"); g.set_viewport_size({"width":390,"height":844})
    c2=b.new_context(); h=c2.new_page(); h.goto(U+"/login"); h.fill("#email","other@example.com"); h.click("button.btn"); h.fill("#code","123456"); h.get_by_text("첫 템플릿을 등록").wait_for(); ok("다른 사람은 빈 화면",True)
    urllib.request.urlopen("http://127.0.0.1:54399/down?v=1"); g.goto(U+"/admin"); ok("DB 장애 때 예시로 속이지 않음", g.get_by_text("불러오지 못했어요").is_visible() and not g.get_by_text("예시 데이터").is_visible()); g.screenshot(path=D+"p9.png"); urllib.request.urlopen("http://127.0.0.1:54399/down?v=0")
    g.goto(U+"/admin/items"); g.locator(".item-card").click(); g.get_by_role("button",name="지우기").click(); g.get_by_text("완전히 지우기").click(); g.get_by_text("첫 템플릿을 등록").wait_for(); ok("지우기",g.locator(".item-card b").count()==0)
    g.goto(U+"/login?next=//evil.com"); ok("로그인 상태의 로그인 화면은 홈으로", g.url==U+"/admin")
    g.goto(U+"/admin/settings"); g.get_by_text("로그아웃").click(); g.wait_for_url(U+"/"); g.goto(U+"/admin"); g.get_by_text("예시 데이터").wait_for(); ok("로그아웃",True)
    print("console",set(errs)); b.close()
