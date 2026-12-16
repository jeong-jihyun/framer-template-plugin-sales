from playwright.sync_api import sync_playwright
import urllib.request, json
U="http://localhost:3111"; D="/tmp/"; F="http://127.0.0.1:54399"
def ok(n,c): print(("OK  " if c else "FAIL"),n)
files=lambda: json.load(urllib.request.urlopen(F+"/files"))
open("/tmp/ofl.pdf","wb").write(b"%PDF-1.4 test"); open("/tmp/bad.txt","w").write("x"); open("/tmp/big.pdf","wb").write(b"0"*(5*1024*1024+1))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":390,"height":844}); g=c.new_page(); errs=[]
    g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None); g.set_default_timeout(8000)
    g.goto(U+"/admin/items"); g.screenshot(path=D+"q1.png"); g.get_by_role("button",name="준비 안 됨").click(); ok("골라 보기 2개", g.locator(".item-card").count()==2)
    g.get_by_text("오후의 포트폴리오").click(); g.wait_for_url("**/afternoon-portfolio"); g.screenshot(path=D+"q2.png",full_page=True); g.get_by_text("자산 권리 보기").click(); g.get_by_text("카페 사진").wait_for(); ok("예시 17개 중 1개","17개 중 1개" in g.locator(".head").inner_text()); ok("예시는 고칠 수 없음", g.get_by_text("고치기").count()==0)
    g.goto(U+"/login"); g.fill("#email","s3@example.com"); g.click("button.btn"); g.fill("#code","123456"); g.get_by_text("첫 템플릿을 등록").wait_for()
    for n in ("가게 랜딩","둘째 상품"):
        g.goto(U+"/admin/items"); 
        if g.locator("#name").count()==0: g.get_by_role("button",name="템플릿 새로 등록하기").click()
        g.fill("#name",n); g.click("form .btn:not(.quiet)"); g.locator(".item-card b",has_text=n).wait_for()
    g.locator(".item-card",has_text="가게 랜딩").click(); g.wait_for_selector("#licenseText")
    g.get_by_text("기본 문구 넣기").click(); g.fill("#pages","0"); g.click("form .btn:not(.quiet)"); ok("0페이지 막음","1부터" in g.locator("#pages-err").inner_text())
    g.fill("#pages","6"); g.fill("#priceText","$49"); g.click("form .btn:not(.quiet)"); g.get_by_text("저장했어요").wait_for(); g.reload(); ok("상품 정보 유지", g.input_value("#pages")=="6" and g.input_value("#priceText")=="$49" and "재판매 금지" in g.input_value("#licenseText")); g.screenshot(path=D+"q3.png",full_page=True)
    g.get_by_text("자산 권리 기록하기").click(); g.get_by_role("button",name="자산 기록").click(); g.wait_for_selector("#evidence")
    g.click("form .btn:not(.quiet)"); ok("자산 이름 필수","적어 주세요" in g.locator("#name-err").inner_text())
    g.set_input_files("#file","/tmp/bad.txt"); ok("txt 거절","골라 주세요" in g.locator("#file-err").inner_text())
    g.set_input_files("#file","/tmp/big.pdf"); ok("5MB 초과 거절","5MB" in g.locator("#file-err").inner_text())
    g.fill("#name","본문 글꼴"); g.select_option("#license","OFL"); ok("막힘 예고","상업용 허용 확인" in g.locator(".hintbox").inner_text()); g.screenshot(path=D+"q4.png",full_page=True)
    g.get_by_text("상업용으로 써도 됨").click(); g.get_by_text("템플릿에 넣어").click(); g.set_input_files("#file","/tmp/ofl.pdf"); ok("사본만으로 근거 인정", g.locator(".hintbox").count()==0)
    g.click("form .btn:not(.quiet)"); g.get_by_text("'본문 글꼴'을 저장했어요").wait_for(); ok("파일 1개 저장",len(files())==1)
    with c.expect_page() as pop: g.locator(".filelink").click()
    pop.value.wait_for_load_state(); ok("사본 열림", "FILE" in pop.value.inner_text("body")); pop.value.close()
    g.get_by_role("button",name="자산 기록").click(); g.get_by_label("이미지",exact=True).check(); g.fill("#name","카페 사진"); g.fill("#qty","3"); g.click("form .btn:not(.quiet)"); g.get_by_text("'카페 사진'을").wait_for(); ok("4개 중 3개 미확인","4개 중 3개" in g.locator(".head").inner_text()); ok("막힌 자산이 위로", "카페 사진" in g.locator(".item-grid li h2").first.inner_text()); g.screenshot(path=D+"q5.png",full_page=True)
    a=g.url; g.goto(U+"/admin"); ok("현황에 권리 막힘 3", g.locator(".stats strong").nth(1).inner_text()=="3")
    g.goto(U+"/admin/items"); g.locator(".item-card",has_text="둘째 상품").click(); g.get_by_text("자산 권리 기록하기").click(); g.get_by_role("button",name="다른 상품에서 가져오기").click(); g.get_by_text("본문 글꼴").click(); g.screenshot(path=D+"q6.png"); g.get_by_role("button",name="1개 가져오기").click(); g.get_by_text("가져왔어요").wait_for(); ok("가져오면 사본도 복사",len(files())==2)
    g.goto(a); g.get_by_role("button",name="본문 글꼴 고치기").click(); g.get_by_role("button",name="빼기").click(); g.fill("#evidence","https://example.com/ofl"); g.click("form .btn:not(.quiet)"); g.get_by_text("저장했어요").wait_for(); ok("사본 빼면 파일도 지움",len(files())==1)
    g.get_by_role("button",name="카페 사진 지우기").click(); g.get_by_text("완전히 지우기").click(); g.wait_for_function("document.querySelectorAll('.item-grid li').length===1"); ok("자산 지우기",True)
    for w in (320,390,700,890,1280):
        for path in (a,U+"/admin/items",a.replace("/assets","")):
            g.set_viewport_size({"width":w,"height":844}); g.goto(path); sw=g.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,path,sw)
            if w==1280 and path==U+"/admin/items": g.screenshot(path=D+"q7.png")
    g.screenshot(path=D+"q8.png"); d=g.url
    c2=b.new_context(); h=c2.new_page(); h.goto(U+"/login"); h.fill("#email","t3@example.com"); h.click("button.btn"); h.fill("#code","123456"); h.get_by_text("첫 템플릿을 등록").wait_for(); h.goto(d); ok("남의 상품 주소는 없음 화면", h.get_by_text("찾는 화면이 없어요").is_visible())
    g.goto(U+"/admin/items"); g.locator(".item-card",has_text="둘째 상품").click(); g.get_by_role("button",name="지우기").click(); g.get_by_text("완전히 지우기").click(); g.wait_for_url(U+"/admin/items"); g.wait_for_timeout(300); ok("상품 지우면 사본도 지움",len(files())==0)
    print("console",set(errs)); b.close()
