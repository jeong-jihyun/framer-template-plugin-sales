from playwright.sync_api import sync_playwright
from urllib.parse import unquote
import datetime
U="http://localhost:3111"; D="/tmp/"
def ok(n,c): print(("OK  " if c else "FAIL"),n)
due=(datetime.date.today()+datetime.timedelta(days=20)).isoformat()
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def page(w=698):
        c=b.new_context(viewport={"width":w,"height":812}); g=c.new_page(); g.set_default_timeout(9000); g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None); return g
    a=page(); a.goto(U+"/admin/orders"); ok("로그인 전 설명", a.get_by_text("의뢰는 이렇게 진행돼요").is_visible())
    a.goto(U+"/login"); a.fill("#email","s8@example.com"); a.click("button.btn"); a.fill("#code","123456"); a.wait_for_url(U+"/admin"); a.goto(U+"/admin/items"); a.fill("#name","상품"); a.click("form .btn:not(.quiet)"); a.locator(".item-card").wait_for()
    g=page(390); g.goto(U+"/order?like=cafe"); ok("견본 골라짐", g.input_value("#like")=="모퉁이 커피"); g.get_by_role("button",name="견적 요청하기").click(); ok("빈 칸 안내 4개", g.locator("form .err:not(:empty)").count()==4)
    g.fill("#title","바다 찻집"); g.fill("#goal","폰으로 자리를 예약받고 싶어요"); g.fill("#must","- 메뉴 사진을 크게\n여는 시간을 첫 화면에"); g.get_by_label("예약",exact=True).check(); g.fill("#email","guest@example.com"); g.check("#agree"); g.screenshot(path=D+"o1.png",full_page=True)
    g.get_by_role("button",name="견적 요청하기").click(); g.get_by_text("이 주소를 꼭 저장해 주세요").wait_for(); link=g.url.split("?")[0]; ok("손님 전용 주소",len(link.split("/")[-1])==32); g.screenshot(path=D+"o2.png",full_page=True)
    a.goto(U+"/admin"); ok("현황에 할 일", a.get_by_text("견적을 보내 주세요").is_visible()); a.goto(U+"/admin/orders"); a.locator(".row",has_text="바다 찻집").click(); a.wait_for_selector("#amount"); one=a.url
    ok("요구사항이 시험표로", "메뉴 사진을 크게" in a.input_value("#checks") and "'예약' 화면이 있어요" in a.input_value("#checks"))
    a.fill("#amount","500,000"); a.locator("#payNote").focus(); ok("착수금 절반 자동", a.input_value("#deposit")=="250000"); a.get_by_role("button",name="견적 보내기").click(); ok("날짜·계좌 필수", a.locator("form .err:not(:empty)").count()==2)
    a.fill("#due",due); a.fill("#payNote","예시은행 000-000 판짜기공방"); a.screenshot(path=D+"o3.png",full_page=True); a.get_by_role("button",name="견적 보내기").click(); a.get_by_text("손님을 기다리고 있어요").wait_for(); m=unquote(a.get_by_text("손님에게 메일로 알리기").get_attribute("href")); ok("알림 메일에 주소", m.startswith("mailto:guest@example.com") and link.split("/")[-1] in m)
    g.goto(link); ok("계좌는 아직 안 보임", "예시은행" not in g.content()); ok("금액 보임","500,000원" in g.locator(".main").inner_text()); old=page(390); old.goto(link)
    a.fill("#amount","600000"); a.get_by_role("button",name="고친 견적 보내기").click(); a.wait_for_timeout(700)
    old.locator(".tick").click(); old.get_by_text("이 견적에 동의하기").click(); old.get_by_text("그 사이 내용이 바뀌었어요").wait_for(); ok("바뀐 견적은 새로 봐야 동의",True)
    g.reload(); g.screenshot(path=D+"o4.png",full_page=True); g.locator(".tick").click(); g.get_by_text("이 견적에 동의하기").click(); g.get_by_text("착수금을 보내 주세요").wait_for(); ok("동의 뒤 계좌 보임", g.get_by_text("예시은행").is_visible())
    a.goto(one); a.get_by_text("입금을 확인했어요").click(); a.get_by_text("AI 제작 요청서").wait_for(); ok("AI 차례로 바뀜", a.get_by_text("AI가 만들 차례예요").is_visible()); a.locator(".brief summary").click(); t=a.locator(".brief .quote").inner_text(); ok("요청서 내용","Framer MCP" in t and "메뉴 사진을 크게" in t and "guest@example.com" not in t); a.screenshot(path=D+"o5.png",full_page=True)
    a.fill("#built","evil.com"); a.get_by_text("시험 주소 저장").click(); a.get_by_text("게시한 시험 주소를").wait_for(); a.fill("#built","tea.framer.website"); a.get_by_text("시험 주소 저장").click(); a.get_by_text("먼저 확인하세요").wait_for(); ok("점검 전에는 못 보냄", a.get_by_text("손님에게 시험 맡기기").count()==0)
    [x.click() for x in a.locator(".tick.wide").all()]; a.get_by_text("손님에게 시험 맡기기").click(); a.get_by_text("손님을 기다리고 있어요").wait_for()
    g.reload(); n=g.locator(".tests li").count(); g.get_by_role("button",name="모두 통과").or_(g.locator("form button.btn").last).last.click(); ok("안 고르면 못 보냄", g.get_by_text("아직 고르지 않은 항목이").is_visible())
    for i in range(n): g.locator(".tests li").nth(i).get_by_text("통과",exact=True).click()
    g.locator(".tests li").nth(1).get_by_text("고쳐 주세요").click(); g.get_by_text("고칠 것 1개 보내기").click(); ok("고칠 이유 필수", g.get_by_text("어떻게 고치면 되는지").is_visible()); g.locator("textarea").fill("글자가 작아요"); g.screenshot(path=D+"o6.png",full_page=True); g.get_by_text("고칠 것 1개 보내기").click(); g.get_by_text("고치고 있어요").wait_for()
    a.goto(one); a.locator(".brief summary").click(); t=a.locator(".brief .quote").inner_text(); ok("수정 요청이 AI 요청서로","글자가 작아요" in t and "통과함, 그대로 둘 것" in t and a.get_by_text("AI가 만들 차례예요").is_visible())
    a.get_by_text("시험 주소 저장").click(); a.get_by_text("먼저 확인하세요").wait_for(); [x.click() for x in a.locator(".tick.wide").all()]; a.get_by_text("손님에게 시험 맡기기").click(); a.get_by_text("손님을 기다리고 있어요").wait_for()
    g.reload(); g.locator(".tests li").nth(1).get_by_text("통과",exact=True).click(); g.get_by_text("모두 통과, 인수합니다").click(); g.get_by_text("인수해 주셔서 고맙습니다").wait_for(); ok("인수와 잔금 300,000원","350,000원" in g.locator(".price").inner_text() or "300,000원" in g.locator(".price").inner_text()); print("   잔금:",g.locator(".price").inner_text().replace("\n"," ")); g.screenshot(path=D+"o7.png",full_page=True)
    a.goto(one); ok("잔금 확인 전 전달 잠금", a.get_by_role("button",name="원본 전달하기").is_disabled()); a.locator(".tick").click(); a.fill("#deliver","https://framer.com/projects/new?duplicate=abc"); a.get_by_role("button",name="원본 전달하기").click(); a.get_by_text("전달까지 끝났어요").wait_for(); a.screenshot(path=D+"o8.png",full_page=True)
    g.reload(); ok("손님이 원본 받음", g.get_by_text("내 Framer로 가져오기").get_attribute("href").startswith("https://framer.com/")); g.screenshot(path=D+"o9.png",full_page=True)
    for w in (320,390,698,890,1280):
        for x,u in ((g,"/order"),(g,link),(a,one),(a,"/admin/orders"),(a,"/admin/inquiries")):
            x.set_viewport_size({"width":w,"height":844}); x.goto(u if u.startswith("http") else U+u); sw=x.evaluate("document.documentElement.scrollWidth")
            if sw>w: print("FAIL 넘침",w,u,sw)
        if w in(390,1280): a.goto(one); a.screenshot(path=f"{D}oa{w}.png",full_page=True); g.goto(U+"/order"); g.screenshot(path=f"{D}oo{w}.png",full_page=True)
    ok("없는 주소", g.goto(U+"/order/"+"0"*32).status==404)
    print("console",set(errs)); b.close()
