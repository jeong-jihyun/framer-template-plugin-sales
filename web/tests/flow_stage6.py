from playwright.sync_api import sync_playwright
from urllib.parse import unquote
import json, urllib.request
U="http://localhost:3111"; D="/tmp/"
def ok(n,c): print(("OK  " if c else "FAIL"),n)
files=lambda: json.load(urllib.request.urlopen("http://127.0.0.1:54399/files"))
open("/tmp/c.png","wb").write(bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082"))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":698,"height":812}); g=c.new_page(); errs=[]; g.set_default_timeout(9000)
    g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    g.goto(U+"/"); ok("첫 화면이 상점", g.locator(".goods").count()==5 and g.locator("h1").inner_text().startswith("글과 사진만")); ok("판매 중 칸은 비면 안 보임", g.get_by_text("지금 판매 중").count()==0)
    g.locator(".goods").first.click(); g.wait_for_url("**/t/cafe"); f=g.frame_locator("iframe"); f.get_by_text("메뉴판").first.wait_for(); ok("실제 화면 미리보기",True); g.get_by_role("button",name="폰 화면").click(); g.wait_for_timeout(400); ok("폰 폭 390", g.locator("iframe").evaluate("e=>e.style.width")=="390px"); g.screenshot(path=D+"u1.png",full_page=True)
    g.get_by_text("이런 것으로 만들어 주세요").click(); g.wait_for_url("**/order?**"); ok("견본에서 의뢰로", g.input_value("#like")=="모퉁이 커피"); g.goto(U+"/ask?t=cafe&topic=제작 요청"); ok("상품·종류 미리 골라짐", g.input_value("#t")=="cafe" and g.input_value("#topic")=="제작 요청")
    g.get_by_role("button",name="문의 보내기").click(); ok("빈 칸 안내 3개", g.locator("form .err:not(:empty)").count()==3)
    g.fill("#email","buyer@example.com"); g.fill("#body","우리 가게에 맞게\n바꿔 주세요"); g.check("#agree"); g.screenshot(path=D+"u2.png",full_page=True)
    ok("보관 기간 안내","180일 뒤" in g.locator("form").inner_text())
    # 판매자 로그인 전에는 상점 주인이 없으므로 먼저 상품을 만든다
    s=b.new_context(viewport={"width":698,"height":812}); a=s.new_page(); a.set_default_timeout(9000); a.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    a.goto(U+"/login"); a.fill("#email","s6@example.com"); a.click("button.btn"); a.fill("#code","123456"); a.wait_for_url(U+"/admin"); ok("로그인 뒤 관리 화면",True)
    a.goto(U+"/items"); ok("옛 주소는 새 화면으로", a.url==U+"/admin/items"); a.fill("#name","예약 부품"); a.get_by_text("플러그인",exact=True).click(); a.click("form .btn:not(.quiet)"); a.locator(".item-card").click(); a.get_by_text("상점에 걸기").wait_for(); item=a.url
    ok("준비 전에는 걸기 버튼 없음, 이유 표시", a.get_by_text("저장하고 상점에 걸기").count()==0 and a.get_by_text("아래를 마치면 걸 수 있어요").is_visible())
    g.get_by_role("button",name="문의 보내기").click(); g.get_by_text("문의를 보냈어요").wait_for(); ok("문의 보내기",True)
    a.goto(item+"/assets"); a.get_by_role("button",name="자산 기록").click(); a.fill("#name","본문 글꼴"); [x.click() for x in a.locator("form .tick").all()]; a.fill("#evidence","https://example.com/ofl"); a.click("form .btn:not(.quiet)"); a.get_by_text("저장했어요").wait_for()
    a.goto(item+"/check"); a.get_by_role("button",name="색 더하기").click() if a.get_by_role("button",name="색 더하기").count() else None
    if not a.locator("#cname").count(): print(a.locator(".main").inner_text()[-400:])
    a.locator("form").last.locator("input:not([type=color]):not([type=checkbox])").nth(0).fill("본문"); t=a.locator("form").last.locator("input:not([type=color]):not([type=checkbox])"); t.nth(1).fill("#111111"); t.nth(2).fill("#FFFFFF"); a.locator("form").last.locator(".btn:not(.quiet)").first.click(); a.wait_for_timeout(700)
    a.goto(item); a.fill("#buyUrl","https://evil.com/x"); a.get_by_text("저장하고 상점에 걸기").click(); ok("모르는 구매 주소 막음","구매 주소만" in a.locator("#buyUrl-err").inner_text())
    a.fill("#buyUrl",""); a.get_by_text("저장하고 상점에 걸기").click(); a.get_by_text("한 줄 소개를 적어야").wait_for(); ok("한 줄 소개 필수",True)
    a.fill("#summary","홈페이지에 붙이는 예약 양식"); a.fill("#detail","첫 줄\n둘째 줄"); a.fill("#buyUrl","gumroad.com/l/abc"); a.set_input_files("#cover","/tmp/c.png"); a.get_by_text("저장하고 상점에 걸기").click(); a.get_by_text("상점에 걸었어요").wait_for(); a.get_by_text("상점에 걸려 있어요").wait_for(); ok("상점에 걸기",len(files())==1); a.screenshot(path=D+"u3.png",full_page=True)
    g.goto(U+"/"); ok("손님 화면에 보임", g.get_by_text("지금 판매 중").is_visible() and g.locator(".goods").count()==6); g.locator(".goods").first.click(); g.get_by_text("구매하러 가기").wait_for(); ok("구매 버튼 주소", g.get_by_text("구매하러 가기").get_attribute("href")=="https://gumroad.com/l/abc"); g.screenshot(path=D+"u4.png",full_page=True)
    g.get_by_role("link",name="문의하기").click(); g.wait_for_url("**/ask?**"); g.select_option("#topic","환불"); ok("환불 절차 안내", g.get_by_text("주문 내역에서 신청해 주세요").is_visible()); g.fill("#email","buyer@example.com"); g.fill("#body","환불해 주세요 & 100%"); g.check("#agree"); g.get_by_role("button",name="문의 보내기").click(); g.get_by_text("문의를 보냈어요").wait_for()
    a.goto(U+"/admin"); ok("현황에 문의 2", a.locator(".stats strong").nth(2).inner_text()=="2"); a.goto(U+"/admin/inquiries"); ok("문의 2개", a.locator(".inq").count()==2); r=a.locator(".inq",has_text="환불해").get_by_text("메일로 답하기").get_attribute("href"); ok("환불 답장 채워짐", r.startswith("mailto:buyer@example.com?subject=") and "주문 내역" in unquote(r) and "> 환불해 주세요 & 100%" in unquote(r)); a.screenshot(path=D+"u5.png",full_page=True)
    a.locator(".inq",has_text="환불해").get_by_text("답변함으로 표시").click(); a.wait_for_function("document.querySelector('.lime strong').textContent==='1/2'"); ok("답변함 표시",True)
    # 권리가 빠지면 상점에서 내려간다
    a.goto(item+"/assets"); a.get_by_role("button",name="본문 글꼴 고치기").click(); a.locator("form .tick").first.click(); a.click("form .btn:not(.quiet)"); a.get_by_text("저장했어요").wait_for(); g.goto(U+"/"); ok("권리 빠지면 자동으로 내려감", g.locator(".goods").count()==5); a.goto(U+"/admin"); ok("현황이 알려 줌", a.get_by_text("상점에서 내려가 있어요").is_visible())
    a.goto(U+"/admin/settings"); a.select_option("#keep","30"); a.locator("form",has_text="손님 정보").get_by_role("button").click(); a.get_by_text("저장했어요").wait_for(); a.screenshot(path=D+"u6.png",full_page=True); g.goto(U+"/ask"); ok("보관 기간 반영","30일 뒤" in g.locator("form").inner_text())
    for w in (320,390,698,890,1280):
        for u in ("/","/t/cafe","/t/booking","/ask","/login","/nope"):
            g.set_viewport_size({"width":w,"height":844}); g.goto(U+u); sw=g.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,u,sw)
            small=g.evaluate("[...document.querySelectorAll('a,button,summary')].filter(a=>{const r=a.getBoundingClientRect();return r.height&&r.height<44&&!a.closest('p,.skip')&&!a.classList.contains('skip')}).map(a=>a.textContent)")
            if small: print("작은 버튼",w,u,small)
        for u in (item,U+"/admin/inquiries",U+"/admin/settings",U+"/admin"):
            a.set_viewport_size({"width":w,"height":844}); a.goto(u); sw=a.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,u,sw)
        a.screenshot(path=f"{D}u_admin{w}.png")
    urllib.request.urlopen("http://127.0.0.1:54399/down?v=1"); g.goto(U+"/"); ok("DB 장애 때 견본은 보이고 안내", g.get_by_text("불러오지 못했어요").is_visible() and g.locator(".goods").count()==5); urllib.request.urlopen("http://127.0.0.1:54399/down?v=0")
    g.goto(U+"/demo/calculator"); g.get_by_label("쪽 추가 늘리기").click(); g.get_by_role("switch",name="예약 기능").click(); ok("계산기 847,000원", "847,000원" in g.locator("main").inner_text())
    g.goto(U+"/demo/booking"); g.get_by_label("다음 달").click(); d=g.locator("button[aria-label$='일']:not([disabled])").first; d.click(); g.get_by_role("button",name="10:00").click(); g.get_by_role("button",name="예약 신청").click(); ok("예약 빈 칸 안내", g.get_by_text("이름과 연락받을 곳").is_visible()); g.screenshot(path=D+"u7.png")
    a.goto(U+"/admin/settings"); a.get_by_role("button",name="지우기",exact=True).click(); a.locator(".tick").click(); a.get_by_role("button",name="모두 지우기").click(); a.wait_for_url(U+"/"); ok("모두 지우고 로그아웃", a.evaluate("document.cookie").find("sb-")<0)
    print("console",set(errs)); b.close()
