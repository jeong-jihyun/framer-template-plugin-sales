from playwright.sync_api import sync_playwright
import urllib.request
U="http://localhost:3111"; D="/tmp/"; F="http://127.0.0.1:54399"
def ok(n,c): print(("OK  " if c else "FAIL"),n)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":698,"height":812}); g=c.new_page(); errs=[]; g.set_default_timeout(9000)
    c.route("https://shop.framer.website/**",lambda r:r.fulfill(body="<body style='margin:0;font:40px sans-serif;background:#eef'><h1>DEMO</h1><p>Template preview</p>",content_type="text/html"))
    g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    g.goto(U+"/admin/items/table-autofill"); g.get_by_text("출시 점검 하기").click(); g.get_by_text("버튼 글자 3.2").wait_for(); ok("예시 점검 화면",True)
    g.goto(U+"/login"); g.fill("#email","s4@example.com"); g.click("button.btn"); g.fill("#code","123456"); g.get_by_text("첫 템플릿을 등록").wait_for()
    g.goto(U+"/admin/items"); g.fill("#name","가게 랜딩"); g.click("form .btn:not(.quiet)"); g.locator(".item-card").click(); g.get_by_text("출시 점검 하기").click(); g.wait_for_selector("#demo"); a=g.url; g.screenshot(path=D+"r1.png",full_page=True)
    g.fill("#demo","https://example.com"); g.get_by_role("button",name="검사하기").click(); g.wait_for_function("document.querySelector('#demo-err').textContent"); ok("Framer 주소가 아니면 거절","Framer에 게시한" in g.locator("#demo-err").inner_text())
    
    for x in ("지어낸","얼굴 사진","실제 회사"): g.locator(".tick",has_text=x).click()
    ok("검사 전에도 연달아 체크됨", g.locator(".wide input:checked").count()==3); g.wait_for_timeout(1500); g.reload(); ok("검사 전 체크 저장", g.locator(".wide input:checked").count()==3); g.screenshot(path=D+"r5.png",full_page=True); ok("검사 전에는 통과 아님", g.locator(".lime strong").inner_text()=="0/4")
    g.fill("#demo","shop.framer.website"); g.get_by_role("button",name="검사하기").click(); g.get_by_text("없는 페이지로 가요").wait_for()
    t=g.locator(".main").inner_text(); ok("깨진 링크·빈 버튼","/gone" in t and "구매하기" in t); ok("개인정보 막힘, 가려서 표시","개인정보를 넣을 수 없어요" in t and "010-****-**78" in t and "1234" not in t); ok("넘어가는 버튼 없음", g.get_by_role("button",name="넘어").count()==0)
    g.reload(); ok("검사해도 체크 유지", g.locator(".wide input:checked").count()==3); ok("다 확인해도 개인정보가 있으면 막힘", "개인정보를 넣을 수 없어요" in g.locator(".main").inner_text() and g.locator(".form",has_text="데모 내용").locator(".check-head .bad").count()==1)
    g.screenshot(path=D+"r2.png",full_page=True)
    g.get_by_role("button",name="괜찮아요").click(); g.wait_for_timeout(700); g.get_by_role("button",name="괜찮아요").click(); g.wait_for_timeout(700); ok("확인하면 다음 화면으로", g.locator(".seg button[aria-pressed=true]").inner_text().strip().endswith("모바일")); g.get_by_role("button",name="깨져 보여요").click(); g.wait_for_timeout(700); g.reload(); ok("깨진 화면 저장", g.locator(".seg .bad").count()==1 and g.locator(".seg .ok").count()==2)
    g.locator(".seg button").nth(2).click(); g.get_by_role("button",name="괜찮아요").click(); g.wait_for_timeout(700)
    g.fill("#cname","구매 버튼"); g.fill("#fg","fff"); g.fill("#bg","#8f8f8f"); ok("바로 계산","3.2" in g.locator(".check-head[aria-live]").inner_text()); g.get_by_role("button",name="추가").click(); g.get_by_text("4.5 이상으로 맞춰").wait_for(); ok("낮은 대비 막힘",True)
    g.fill("#cname","x"); g.fill("#fg","red"); g.get_by_role("button",name="추가").click(); ok("이상한 색 막음","적어 주세요" in g.locator("#fg-err").inner_text())
    g.get_by_role("button",name="구매 버튼 빼기").click(); g.wait_for_function("!document.querySelector('.swatch + .row-body')"); g.fill("#cname","본문"); g.fill("#fg","#24281C"); g.fill("#bg","#FFFFFF"); g.get_by_role("button",name="추가").click(); g.locator(".rows .row-body",has_text="본문").wait_for()
    g.get_by_role("button",name="다시 검사").click(); g.wait_for_timeout(600)
    if "방금 검사" in g.locator("#demo-err").inner_text(): ok("연달아 검사 막음",True)
    urllib.request.urlopen(F+"/fix"); g.wait_for_timeout(10500); g.get_by_role("button",name="다시 검사").click(); g.get_by_text("의뢰인 김예시").wait_for(); ok("연결 없는 글자는 확인 전까지 할 일", g.locator(".lime strong").inner_text().startswith("3")); g.get_by_text("모두 보기용 글자").click(); g.wait_for_function("document.querySelector('.lime strong').textContent.startsWith('4')"); ok("고친 뒤 4/4 통과", "4" == g.locator(".lime strong").inner_text().split("/")[0].strip()); ok("가짜 예시 번호는 통과", "찾지 못했어요" in g.locator(".main").inner_text()); g.screenshot(path=D+"r3.png",full_page=True)
    g.goto(a.replace("/check","")); ok("상세의 점검이 초록","화면·대비·링크·데모를 모두 통과했어요" in g.locator(".main").inner_text())
    for w in (320,390,698,890,1280):
        g.set_viewport_size({"width":w,"height":844}); g.goto(a); g.wait_for_timeout(300); sw=g.evaluate("document.documentElement.scrollWidth")
        if sw>w: print("FAIL 넘침",w,sw)
        if w in (390,1280): g.screenshot(path=f"{D}r{w}.png",full_page=True)
    print("console",set(errs)); b.close()
