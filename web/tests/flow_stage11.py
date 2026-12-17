# 플러그인·가맹점 개통. 켜기: SHOP_KEY=<32자 이상> 을 가짜 DB와 next start 양쪽에, SITE_ORIGIN=http://127.0.0.1:3111, NODE_OPTIONS=--import=./tests/framer-fixture.mjs
import json, sys, urllib.request, datetime
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; D=sys.argv[1] if len(sys.argv)>1 else "/tmp"; fails=[]
def ok(n,c):
    print("OK  " if c else "FAIL",n)
    if not c: fails.append(n)
sent=lambda: json.load(urllib.request.urlopen("http://127.0.0.1:54400"))
SDK="""window.TossPayments=()=>({payment:()=>({requestPayment:async(o)=>{const k='pay_'+Math.random().toString(36).slice(2,12);
 await fetch('http://127.0.0.1:54400',{method:'POST',body:JSON.stringify({paymentKey:k,status:'IN_PROGRESS',orderId:o.orderId,totalAmount:o.amount.value})});
 location.href=o.successUrl+'?paymentType=NORMAL&orderId='+o.orderId+'&paymentKey='+k+'&amount='+(window.name==='cheap'?100:o.amount.value);return new Promise(()=>{})}})})"""
when=(datetime.datetime.now()+datetime.timedelta(days=3)).strftime("%Y-%m-%dT15:00")
with sync_playwright() as pw:
    b=pw.chromium.launch(); errs=[]
    def page(w=390):
        q=b.new_context(viewport={"width":w,"height":844}).new_page(); q.set_default_timeout(9000); q.on("pageerror",lambda e:errs.append(str(e))); q.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        q.route("https://js.tosspayments.com/**",lambda r:r.fulfill(body=SDK,content_type="text/javascript")); return q
    g=page(); g.goto(U+"/t/cafe"); t=g.locator(".pack").inner_text(); ok("템플릿에 풀 패키지 값과 무료 목록", all(x in t for x in("추천 풀 패키지","450,000원","무료로 달아 드리는 플러그인 3개","50,000원 덜"))); g.locator(".pack").screenshot(path=D+"/p_pack.png")
    g.goto(U+"/t/portfolio"); ok("유료가 없는 업종은 0원", "0원" in g.locator(".pack").inner_text() and "돈을 내는" not in g.locator(".pack").inner_text())
    g.goto(U+"/plugins"); ok("플러그인 처음 12개, 묶음 7개", g.locator(".plug").count()==12 and g.locator(".pack").count()==7)
    for s in("card-pay","alimtalk","fax-order","tracking","map","naver-booking","kakao-chat","intro-video"):
        g.goto(f"{U}/plugins/{s}"); g.wait_for_timeout(500); ok(f"설명 {s}", g.get_by_text("여는 순서").is_visible() and g.get_by_text("직접 눌러 보기").is_visible()); g.screenshot(path=f"{D}/p_{s}.png",full_page=True)
    g.goto(U+"/order?pack="+urllib.parse.quote("카페·음식점")); h=g.locator("form").inner_text(); ok("의뢰서에 묶음이 골라짐","플러그인 5개" in h and "450,000원" in h)
    g.get_by_label("알림톡·문자 보내기").uncheck(); ok("빼면 다시 계산","300,000원" in g.locator("form .hintbox").last.inner_text()); g.get_by_text("추천 묶음 5개 모두 고르기").click()
    g.fill("#title","모퉁이 꽃집"); g.fill("#goal","주문을 받고 싶어요"); g.fill("#email","g@example.com"); g.check("#agree"); g.get_by_role("button",name="견적 요청하기").click(); g.get_by_text("이 주소를 꼭 저장해 주세요").wait_for(); link=g.url.split("?")[0]
    ok("진행 화면에 고른 플러그인", "고른 플러그인 5개" in g.content() and "450,000원" in g.locator(".pack").inner_text()); g.locator(".pack summary").first.click(); ok("가게 할 일이 펼쳐짐", g.locator(".pack .num li").first.is_visible()); g.screenshot(path=D+"/p_progress.png",full_page=True)
    a=page(1280); a.goto(U+"/admin/plugins"); ok("로그인 전 예시", a.get_by_text("등록된 플러그인 70개").is_visible())
    a.goto(U+"/login"); a.fill("#email","s11@example.com"); a.click("button.btn"); a.fill("#code","123456"); a.wait_for_url(U+"/admin")
    a.goto(U+"/admin/plugins?tab=list"); c=a.locator(".card",has_text="배송 조회").first; c.locator("summary").click(); c.locator("#tracking-price").fill("120,000원"); c.get_by_role("button",name="저장").click(); c.get_by_text("저장했어요").wait_for(); g.goto(U+"/plugins/tracking"); ok("값을 고치면 상점에 반영","120,000원" in g.content()); a.screenshot(path=D+"/p_admin_list.png",full_page=True)
    a.get_by_text("플러그인 새로 등록하기").click(); a.get_by_role("button",name="등록",exact=True).click(); ok("빈칸 안내", a.locator("form .err:not(:empty)").count()>=3); a.fill("#new-name","후기 모아 보기"); a.fill("#new-summary","후기를 보여 줘요"); a.fill("#new-does","후기 보여 주기"); a.fill("#new-todo","후기 주기"); a.get_by_role("button",name="등록",exact=True).click(); a.locator("h2",has_text="후기 모아 보기").wait_for(); g.goto(U+"/plugins"); ok("새 플러그인이 상점에 보임", g.get_by_text("후기 모아 보기").is_visible())
    a.goto(U+"/admin/plugins?tab=packs"); c=a.locator(".card",has=a.locator("h2",has_text="쇼핑몰")); c.locator("input[inputmode=numeric]").fill("500000"); c.get_by_role("button",name="저장").click(); c.get_by_text("저장했어요").wait_for(); g.reload(); ok("묶음 값 반영","500,000원" in g.locator(".pack",has_text="쇼핑몰").inner_text())
    a.goto(U+"/admin/plugins?tab=shops"); a.fill("#shop-new","모퉁이 꽃집"); [x.check() for x in a.locator("form .tick input").all()]; a.get_by_role("button",name="만들기",exact=True).click(); a.locator("h2",has_text="모퉁이 꽃집").wait_for(); a.screenshot(path=D+"/p_admin_shop.png",full_page=True); url=a.get_by_text("설정 화면 열기").get_attribute("href")
    s=page(); s.goto(U+url); pub=json.load(urllib.request.urlopen("http://127.0.0.1:54399/shops"))[0]["pub"]; s.screenshot(path=D+"/p_setup0.png",full_page=True)
    card=lambda n: s.locator("form.card",has=s.locator("h2",has_text=n)); on=lambda n: card(n).get_by_role("button",name="저장하고 켜기").click()
    g.goto(f"{U}/w/{pub}/map"); ok("켜기 전에는 안내", "아직 켜지 않은" in g.content())
    s.fill("#map-addr","성남시 예시구 예시로 1"); on("지도·길 찾기"); card("지도·길 찾기").get_by_text("켜짐").wait_for(); g.reload(); ok("지도 바로 열림", "map.kakao.com/?q=" in g.locator(".w-btn").get_attribute("href"))
    s.fill("#naver-booking-bookingUrl","https://evil.com/a"); on("네이버 예약 버튼"); ok("다른 주소는 막음", s.get_by_text("네이버 예약이나 네이버 지도 주소를").is_visible()); s.fill("#naver-booking-bookingUrl","https://booking.naver.com/booking/13/bizes/1"); on("네이버 예약 버튼"); card("네이버 예약 버튼").get_by_text("켜짐").wait_for()
    s.fill("#kakao-chat-channelUrl","http://pf.kakao.com/_abCD"); on("카카오톡 문의 버튼"); card("카카오톡 문의 버튼").get_by_text("켜짐").wait_for(); g.goto(f"{U}/w/{pub}/kakao-chat"); ok("카카오톡 주소", g.locator(".w-btn").get_attribute("href")=="https://pf.kakao.com/_abCD/chat")
    s.fill("#intro-video-videoUrl","https://youtu.be/dQw4w9WgXcQ"); on("소개 영상"); card("소개 영상").get_by_text("켜짐").wait_for(); ok("무료 4개 켜짐", "4/8" in s.locator(".goal").first.inner_text())
    s.fill("#card-pay-tossClient","test_ck_fixture"); s.fill("#card-pay-tossSecret","test_sk_wrong"); on("카드 결제"); card("카드 결제").get_by_text("먼저 위의").wait_for(); ok("상품부터 채우게 함",True)
    s.fill("#basic-products","축하화환 | 89000 | 3단\n꽃다발 | 45000"); s.get_by_text("택배",exact=True).click(); s.get_by_text("받기",exact=True).click(); s.get_by_role("button",name="저장",exact=True).first.click(); s.get_by_text("주문서에 바로 보여요").wait_for()
    on("카드 결제"); s.get_by_text("받아 주지 않아요").wait_for(); ok("틀린 열쇠는 켜지지 않음", card("카드 결제").get_by_text("꺼짐").is_visible()); s.fill("#card-pay-tossSecret","test_sk_fixture"); on("카드 결제"); s.get_by_text("시험 결제가 켜졌어요").wait_for()
    s.fill("#card-pay-tossClient","live_ck_a"); s.fill("#card-pay-tossSecret","live_sk_a"); card("카드 결제").get_by_role("button",name="바꾼 것 저장").click(); s.get_by_text("지금은 시험 키만").wait_for(); ok("실제 열쇠는 막아 둠",True)
    s.fill("#alimtalk-solapiKey","NCSOK"); s.fill("#alimtalk-solapiSecret","goodsecret"); s.fill("#alimtalk-solapiFrom","02-123-4567"); on("알림톡·문자 보내기"); s.get_by_text("남은 금액 5,020원").wait_for(); ok("솔라피 연결 확인",True); s.reload()
    ok("비밀 칸은 화면에 안 나옴", "goodsecret" not in s.content() and "test_sk_fixture" not in s.content() and s.input_value("#alimtalk-solapiSecret")==""); raw=urllib.request.urlopen("http://127.0.0.1:54399/shops").read().decode(); ok("DB에도 암호로만", "goodsecret" not in raw and "test_sk" not in raw)
    card("알림톡").locator("summary").first.click(); s.fill("#fax-order-faxTo","031-123-4567"); on("발주서 팩스 보내기"); card("발주서 팩스 보내기").get_by_text("켜짐").wait_for(); ok("팩스는 저장된 열쇠를 함께 씀",True); s.fill("#tracking-trackKey","trackok"); on("배송 조회"); card("배송 조회").get_by_text("켜짐").wait_for(); s.wait_for_timeout(300); ok("8개 모두 켜짐","8/8" in s.locator(".goal").first.inner_text()); s.screenshot(path=D+"/p_setup1.png",full_page=True)
    def order(q,pay,phone="010-1234-0000"):
        q.goto(f"{U}/s/{pub}"); q.get_by_label("축하화환 한 개 더").click(); q.get_by_label("축하화환 한 개 더").click(); q.fill("#who","김예시"); q.fill("#phone",phone); q.fill("#to","예식장 2층"); q.fill("#addr","성남시 예시로 2"); q.fill("#ribbon","결혼을 축하합니다"); q.get_by_text(pay,exact=True).click(); q.check("#agree"); q.locator("form button.btn").click()
    g.goto(f"{U}/s/{pub}"); g.locator("form button.btn").click(); g.get_by_text("상품을 골라 주세요").wait_for(); ok("빈 주문은 막음", g.locator("form .err:not(:empty)").count()>=5); g.screenshot(path=D+"/p_order.png",full_page=True)
    n=len(sent()); order(g,"카드·간편결제"); g.locator("h1",has_text="주문을 받았어요").wait_for(); new=sent()[n:]; ok("카드 결제 178,000원", any(x.get("amount")==178000 for x in new)); ok("문자와 팩스가 나감", any("messages" in x and x["messages"][0].get("text","").find("주문을 받았어요")>0 for x in new) and any("messages" in x and x["messages"][0].get("type")=="FAX" and x["messages"][0]["to"]=="0311234567" for x in new)); mine=g.url.split("?")[0]; g.screenshot(path=D+"/p_done.png",full_page=True)
    c=len([x for x in sent() if x.get("amount")]); g.reload(); ok("새로고침해도 결제 한 번", len([x for x in sent() if x.get("amount")])==c)
    g.evaluate("window.name='cheap'"); order(g,"카드·간편결제"); g.get_by_text("결제 금액이 주문과 달라").wait_for(); ok("금액 바꿔치기 막음", len([x for x in sent() if x.get("amount")])==c); g.evaluate("window.name=''")
    order(g,"가게에서 결제","010-9999-9999"); g.locator("h1",has_text="주문을 받았어요").wait_for(); ok("알림이 실패해도 주문은 됨",True)
    s.goto(U+url+"?tab=orders"); ok("가게에 주문 2건(결제 안 끝난 것은 안 보임)", s.locator("section.card.form").count()==2); ok("실패 까닭이 보임", s.get_by_text("발신번호 미등록").first.is_visible()); s.screenshot(path=D+"/p_orders.png",full_page=True)
    c=s.locator("section.card.form",has_text="01012340000"); c.get_by_role("button",name="택배로 보냈어요").click(); c.get_by_text("송장 번호를 숫자로").wait_for(); c.locator("input").fill("1234-5678-9012"); n=len(sent()); c.get_by_role("button",name="택배로 보냈어요").click(); c.get_by_text("받은 것을 확인했어요").wait_for(); ok("발송 문자", any("상품을 보냈어요" in x["messages"][0].get("text","") for x in sent()[n:]))
    g.goto(mine); ok("손님이 배송 위치를 봄", "옥천" in g.content() and "간선상차" in g.content()); g.screenshot(path=D+"/p_track.png",full_page=True)
    c.get_by_role("button",name="주문 취소").click(); c.get_by_text("취소하고 돈 돌려주기").click(); s.get_by_role("button",name="끝난 것 1").wait_for(); ok("취소하면 카드도 취소", any("cancel" in x for x in sent())); g.reload(); ok("손님 화면도 취소", g.locator("h1",has_text="취소된 주문이에요").is_visible())
    s.goto(U+url); card("지도·길 찾기").locator("summary").first.click(); card("지도·길 찾기").get_by_role("button",name="끄기").click(); card("지도·길 찾기").get_by_text("꺼짐").wait_for(); g.goto(f"{U}/w/{pub}/map"); ok("끄면 바로 안 보임","아직 켜지 않은" in g.content())
    ok("없는 주소는 404", g.goto(U+"/shop/"+"0"*32).status==404 and g.goto(U+"/o/"+"0"*32).status==404 and g.goto(U+"/s/0000000000").status==404)
    errs[:]=[e for e in errs if "404" not in e and "i.ytimg" not in e and "ERR_" not in e]
    for w in(320,390,698,890,1280):
        for q,x in((g,"/"),(g,"/plugins"),(g,"/plugins/fax-order"),(g,"/plugins/map"),(g,"/t/cafe"),(g,"/order"),(g,f"/s/{pub}"),(g,"/s/demo"),(g,"/o/demo"),(g,link),(s,url),(s,url+"?tab=orders"),(a,"/admin/plugins"),(a,"/admin/plugins?tab=list"),(a,"/admin/plugins?tab=packs"),(a,"/admin/items")):
            q.set_viewport_size({"width":w,"height":844}); q.goto(x if x.startswith("http") else U+x); sw=q.evaluate("document.documentElement.scrollWidth")
            if sw>w: ok(f"넘침 {w} {x} {sw}",False)
        if w in(390,698,1280): g.goto(U+"/plugins"); g.screenshot(path=f"{D}/w{w}_plugins.png",full_page=True); g.goto(U+"/plugins/map"); g.wait_for_timeout(400); g.screenshot(path=f"{D}/w{w}_map.png",full_page=True); s.goto(U+url); s.screenshot(path=f"{D}/w{w}_setup.png",full_page=True); g.goto(U+"/t/cafe"); g.screenshot(path=f"{D}/w{w}_cafe.png",full_page=True)
    print("콘솔",set(errs)); print("실패",fails); b.close()
