from playwright.sync_api import sync_playwright
import datetime
U="http://localhost:3111"; D="/tmp/"
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))); ym=now.strftime("%Y-%m"); prev=(now.replace(day=1)-datetime.timedelta(days=1)).strftime("%Y-%m")
def ok(n,c): print(("OK  " if c else "FAIL"),n)
csv=f"""주문번호,결제일시,상품명,구매자,환불여부
A1,{ym}-01 10:00,가게 랜딩,홍길동,
A2,{ym}-01 11:00,가게 랜딩,김철수,
A2,{ym}-01 11:00,가게 랜딩,김철수,
A3,{ym}-02 09:00,Shop Landing EN,박영희,
A4,{prev}-20 09:00,가게 랜딩,이순신,
A5,{ym}-02 09:00,옛날 상품,이순신,
"""
open("/tmp/sales.csv","wb").write(csv.encode("cp949")); open("/tmp/sales2.csv","w").write(csv.replace("홍길동,","홍길동,환불"))
open("/tmp/x.xlsx","wb").write(b"PK"); open("/tmp/nope.csv","w").write("hello")
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":698,"height":812}); c.grant_permissions(["clipboard-read","clipboard-write"],origin=U); g=c.new_page(); errs=[]; sent=[]; g.set_default_timeout(9000)
    g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None); g.on("request",lambda r:sent.append(r.post_data or "") if r.method=="POST" else None)
    g.goto(U+"/admin/sales"); ok("예시 수익 13건", "13건" in g.locator(".lime").inner_text()); ok("예시 추천 클릭", "25번" in g.locator(".main").inner_text()); g.screenshot(path=D+"t0.png",full_page=True)
    g.goto(U+"/admin/items/afternoon-portfolio/versions"); ok("예시 버전 3개", g.locator(".item-grid li").count()==3)
    g.goto(U+"/admin/sales/import"); ok("비로그인은 로그인으로", "/login" in g.url)
    g.fill("#email","s5@example.com"); g.click("button.btn"); g.fill("#code","123456"); g.get_by_text("먼저 상품을 등록").wait_for(); ok("상품 없으면 안내", g.url==U+"/admin/sales/import")
    g.goto(U+"/admin/items"); g.fill("#name","가게 랜딩"); g.click("form .btn:not(.quiet)"); g.locator(".item-card").click(); g.get_by_text("업데이트 기록하기").click(); g.wait_for_selector("#number")
    g.click("form .btn:not(.quiet)"); ok("바뀐 내용 필수","적어 주세요" in g.locator("#changes-err").inner_text())
    g.fill("#number","1.9"); g.fill("#changes","모바일 메뉴 고침"); g.get_by_text("바뀐 내용으로 문구 만들기").click(); ok("공지 문구 자동","1.9 버전을 올렸어요" in g.input_value("#notice")); g.screenshot(path=D+"t1.png",full_page=True); g.click("form .btn:not(.quiet)"); g.get_by_text("1.9 버전을 저장했어요").wait_for()
    g.get_by_role("button",name="새 버전 기록").click(); ok("다음 번호 제안 1.10", g.input_value("#number")=="1.10"); g.fill("#number","1.8"); g.fill("#changes","x"); g.click("form .btn:not(.quiet)"); ok("작은 번호 막음","이전 버전(1.9)보다" in g.locator("#number-err").inner_text()); g.fill("#number","1.10"); g.click("form .btn:not(.quiet)"); g.get_by_text("1.10 버전을 저장했어요").wait_for(); ok("1.10이 1.9보다 위", g.locator(".item-grid h2").first.inner_text()=="1.10")
    g.get_by_text("공지 문구 복사").click(); g.get_by_text("복사했어요").wait_for(); ok("공지 문구 복사","1.9 버전" in g.evaluate("navigator.clipboard.readText()"))
    g.locator(".item-grid .tick").first.click(); g.wait_for_function("document.querySelector('.lime strong').textContent==='1/2'"); ok("공지 표시 저장",True); g.screenshot(path=D+"t2.png",full_page=True)
    g.goto(U+"/admin/sales/import"); g.set_input_files("#csv","/tmp/x.xlsx"); ok("엑셀 안내","CSV로 바꿔" in g.locator(".err[role=alert]").first.inner_text() or "CSV로 바꿔" in g.locator(".main").inner_text())
    g.set_input_files("#csv","/tmp/nope.csv"); g.get_by_text("마켓플레이스에서 내려받은 CSV").wait_for(); ok("엉뚱한 파일 거절",True)
    g.set_input_files("#csv","/tmp/sales.csv"); g.get_by_text("3. 상품 잇기").wait_for(); ok("한글 엑셀 CSV 칸 자동 짐작", [g.locator(s+" option:checked").inner_text() for s in("#item","#date","#order","#refund")]==["상품명","결제일시","주문번호","환불여부"]); ok("같은 이름 자동 연결", g.locator("#m0 option:checked").inner_text()=="가게 랜딩")
    g.select_option("#m1",label="가게 랜딩"); t=g.locator(".lime").inner_text(); ok("4건, 겹침 1줄, 제외 1줄","4건" in t and "번호 1줄" in t and "없는 1줄" in t); g.screenshot(path=D+"t3.png",full_page=True)
    sent.clear(); g.get_by_role("button",name="합치기",exact=True).click(); g.get_by_text("판매 내역을 합쳤어요").wait_for(); ok("4건 추가","새로 추가 4건" in g.locator(".main").inner_text()); ok("구매자 이름은 보내지 않음", not any("홍길동" in x or "구매자" in x for x in sent) and any("A1" in x for x in sent))
    g.get_by_role("link",name="수익 보기").click(); g.wait_for_url("**/sales"); ok("이번 달 3건","3건" in g.locator(".lime").inner_text()); g.get_by_label("이전 달").click(); g.wait_for_url("**m="+prev); g.wait_for_function("document.querySelector('.lime strong').textContent==='1건'"); ok("지난달 1건",True)
    g.goto(U+"/admin/sales/import"); g.set_input_files("#csv","/tmp/sales2.csv"); g.select_option("#m1",label="가게 랜딩"); g.get_by_role("button",name="합치기",exact=True).click(); g.get_by_text("판매 내역을 합쳤어요").wait_for(); ok("다시 올리면 환불만 반영","새로 추가 0건 · 환불 반영 1건 · 이미 있던 것 3건" in g.locator(".main").inner_text())
    g.goto(U+"/admin"); ok("현황에도 2건", g.locator(".stats strong").nth(3).inner_text()=="2"); ok("현황 버전 초록", g.locator(".status .light.ok").count()==1)
    g.goto(U+"/admin/sales/referrals"); g.click("form .btn:not(.quiet)"); ok("빈 칸 안내", g.locator("form .err:not(:empty)").count()==3)
    g.fill("#rname","템플릿 소개 글"); g.select_option("#place","블로그"); g.fill("#rurl","https://evil.com"); g.click("form .btn:not(.quiet)"); ok("Framer 아닌 주소 막음","Framer 추천 링크" in g.locator("#rurl-err").inner_text()); g.fill("#rurl","framer.link/abc"); g.click("form .btn:not(.quiet)"); g.get_by_text("짧은 주소를 걸어").wait_for(); ok("광고 표시 경고", g.get_by_text("추천 링크에 광고 표시를 넣어 주세요").is_visible())
    link=g.locator(".code-link").inner_text(); v=b.new_context(user_agent="Mozilla/5.0 (Linux; Android 16) Chrome/140"); a=v.request
    r=a.get(link,max_redirects=0); ok("방문자는 Framer로", r.status==302 and r.headers["location"]=="https://framer.link/abc"); a.get(link,max_redirects=0); a.get(link,max_redirects=0,headers={"user-agent":"facebookexternalhit/1.1"}); ok("없는 주소는 404", a.get(U+"/r/0000000000",max_redirects=0).status==404)
    g.reload(); ok("사람 클릭 2번만 셈", g.locator(".big").inner_text()=="2번"); g.locator(".item-grid .tick").click(); g.wait_for_function("document.querySelector('.lime strong').textContent==='1/1'"); g.screenshot(path=D+"t4.png",full_page=True)
    for w in (320,390,698,890,1280):
        for u in ("/admin/sales","/admin/sales/referrals","/admin/sales/import"):
            g.set_viewport_size({"width":w,"height":844}); g.goto(U+u)
            if u.endswith("import"): g.set_input_files("#csv","/tmp/sales.csv"); g.get_by_text("3. 상품 잇기").wait_for()
            sw=g.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,u,sw)
            if u=="/admin/sales" and w in(390,1280): g.screenshot(path=f"{D}t{w}.png",full_page=True)
    g.goto(U+"/admin/sales"); g.get_by_role("button",name="sales.csv 지우기").click(); g.get_by_text("완전히 지우기").click(); g.wait_for_function("document.querySelector('.lime strong').textContent==='0건'"); ok("파일 되돌리기",True)
    print("console",set(errs)); b.close()
