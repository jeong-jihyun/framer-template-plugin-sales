# 13단계: 제작자 등록 → 심사 → 바로 사기. /tmp/up.sh 처럼 가짜 DB와 서버를 켠 뒤 실행. PAY=off(열쇠 없음, 시험 결제창) 또는 PAY=toss(가짜 결제 회사)
import json, os, sys, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; F="http://127.0.0.1:54399"; D="/tmp/s13"; PAY=os.environ.get("PAY","off"); bad=[]; os.makedirs(D,exist_ok=True)
open(D+"/c.png","wb").write(bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082"))
def ok(n,c): print(("OK  " if c else "FAIL"),n); bad.append(n) if not c else None
get=lambda p: json.load(urllib.request.urlopen(F+p)); SECRET="https://framer.com/projects/new?duplicate=SECRET1"
TOSS="""window.TossPayments=()=>({payment:()=>({requestPayment:async o=>{await fetch('http://127.0.0.1:54400',{method:'POST',body:JSON.stringify({paymentKey:'pay_'+o.orderId.slice(0,10),orderId:o.orderId,totalAmount:o.amount.value,reject:window.__reject})});location.href=o.successUrl+'?paymentKey=pay_'+o.orderId.slice(0,10)+'&orderId='+o.orderId+'&amount='+o.amount.value}})})"""
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def person(w=390):
        c=b.new_context(viewport={"width":w,"height":844}); g=c.new_page(); g.set_default_timeout(9000); g.on("pageerror",lambda e:errs.append(str(e))); g.route("https://js.tosspayments.com/**",lambda r:r.fulfill(content_type="text/javascript",body=TOSS)); return g
    def login(g,mail,to): g.fill("#email",mail); g.click("button.btn"); g.fill("#code","123456"); g.wait_for_url(U+to)
    own,mk,guest=person(),person(),person()
    own.goto(U+"/login"); login(own,"owner@example.com","/admin"); own.goto(U+"/maker"); ok("주인에게는 심사 화면 안내", own.get_by_text("제작자 상품 심사하기").is_visible())
    # 제작자 등록
    guest.goto(U+"/"); ok("상점 아래 제작자 입구", guest.get_by_text("제작자로 함께 팔기").is_visible())
    mk.goto(U+"/maker"); mk.screenshot(path=D+"/maker0.png",full_page=True); mk.get_by_text("로그인하고 시작하기").click(); mk.wait_for_url("**/login?**"); login(mk,"maker@example.com","/maker")
    mk.click("form button.btn"); ok("빈 칸과 동의 안내", mk.locator(".err:not(:empty)").count()==2); mk.fill("#maker-name","판짜기공방 지점"); mk.check("#maker-agree"); mk.click("form button.btn"); ok("상점으로 오해할 이름 막음","오해" in mk.locator("#maker-name-err").inner_text())
    mk.fill("#maker-name","들판 스튜디오"); mk.screenshot(path=D+"/maker1.png",full_page=True); mk.click("form button.btn"); mk.wait_for_url(U+"/admin/items"); ok("제작자 메뉴 4개, 주인 단추 없음", mk.locator(".nav .tab").count()==4 and mk.locator(".goods-nav").count()==0)
    mk.goto(U+"/admin/plugins"); ok("주인 화면은 못 봄", mk.url==U+"/admin/items"); mk.goto(U+"/admin/review"); ok("심사 화면도 못 봄", mk.url==U+"/admin/items")
    mk.fill("#name","들꽃 찻집"); mk.get_by_role("button",name="등록",exact=True).click(); mk.locator(".item-card").click(); mk.wait_for_url("**/admin/items/*"); it=mk.url; iid=it.split("/")[-1]
    S=mk.locator("form",has=mk.locator("#summary")); ok("준비 전에는 심사 단추 없음", mk.get_by_text("심사를 요청하려면 아래를 마쳐야").is_visible() and S.get_by_text("심사 요청하기").count()==0 and S.get_by_text("견본으로 상점에").count()==0)
    urllib.request.urlopen(F+"/ready?name="+urllib.parse.quote("들꽃 찻집")); mk.reload(); go=S.get_by_text("저장하고 심사 요청하기"); go.click(); ok("Framer 주소 없이는 요청 못함","Framer에서 파는 주소" in mk.locator("#buyUrl-err").inner_text())
    S.get_by_text("내 사이트",exact=True).click(); go.click(); ok("값과 복사 링크 필요", mk.locator("#priceWon-err").inner_text()!="" and mk.locator("#copyUrl-err").inner_text()!=""); mk.fill("#priceWon","39,000"); mk.fill("#copyUrl","https://evil.com/x"); go.click(); ok("Framer가 아닌 복사 링크 막음","framer.com" in mk.locator("#copyUrl-err").inner_text())
    mk.fill("#copyUrl",SECRET); mk.fill("#summary","차 한 잔이 먼저 보이는 찻집 홈페이지"); mk.select_option("#field","카페·음식점"); mk.fill("#has","첫 화면\n메뉴"); mk.set_input_files("#cover",D+"/c.png"); go.click(); mk.get_by_text("심사를 요청했어요").wait_for(); mk.get_by_text("관리자가 살펴보고 있어요").wait_for(); ok("심사 요청",True); mk.screenshot(path=D+"/shelf.png",full_page=True)
    guest.goto(U+"/"); ok("승인 전에는 상점에 없음", guest.get_by_text("들꽃 찻집").count()==0)
    # 심사
    own.goto(U+"/admin"); ok("현황에 심사 요청", own.get_by_text("들판 스튜디오의 심사 요청이").is_visible()); own.goto(U+"/admin/items"); ok("제작자 단추에 개수", "제작자 1" in own.locator(".goods-nav").inner_text())
    own.locator(".goods-nav a",has_text="제작자").click(); own.wait_for_url("**/admin/review"); own.screenshot(path=D+"/review.png",full_page=True); ap=own.get_by_text("승인하고 상점에 내보내기"); ap.click(); ok("직접 보고 체크해야 승인", own.get_by_text("위 칸을 체크해 주세요").is_visible())
    own.locator(".tick input").check(); ap.click(); own.get_by_text("개인정보로 보이는 글이").wait_for(); ok("데모에 개인정보가 있으면 승인 못함",True)
    own.get_by_text("고칠 것을 적어 돌려보내기").click(); own.get_by_role("button",name="돌려보내기",exact=True).click(); own.get_by_text("무엇을 고치면 되는지").wait_for(); own.locator("textarea").fill("소개 쪽의 전화번호를 지워 주세요"); own.get_by_role("button",name="돌려보내기",exact=True).click(); own.get_by_text("돌려보낸 상품 1").wait_for(); ok("돌려보내기",True)
    mk.goto(U+"/admin"); mk.screenshot(path=D+"/makerhome.png",full_page=True); ok("제작자 현황에 보임", mk.get_by_text("고칠 것을 적어 돌려보냈어요").is_visible()); mk.goto(it); ok("까닭이 보임", mk.get_by_text("소개 쪽의 전화번호를").is_visible()); urllib.request.urlopen(F+"/fix"); go.click(); mk.get_by_text("관리자가 살펴보고 있어요").wait_for()
    own.reload(); own.locator(".tick input").check(); ap.click(); own.get_by_role("heading",name="승인한 상품 1").wait_for(); ok("고친 뒤 승인", own.locator(".chip.done",has_text="판매 중").count()==1)
    # 손님
    guest.goto(U+"/"); ok("상점에 제작자 이름과 값", "들판 스튜디오" in guest.locator(".goods",has_text="들꽃 찻집").inner_text() and "39,000원" in guest.locator(".goods",has_text="들꽃 찻집").inner_text()); guest.locator(".goods",has_text="들꽃 찻집").click(); guest.wait_for_url("**/t/*"); ok("복사 링크가 화면에 없음","SECRET1" not in guest.content()); guest.screenshot(path=D+"/item.png",full_page=True)
    guest.get_by_text("이 상품과 함께 바로 사기").click(); guest.wait_for_url("**/buy?**"); ok("묶음과 함께: 39,000+450,000", "489,000원" in guest.locator(".price").inner_text() and "50,000원" in guest.locator("form").inner_text()); guest.screenshot(path=D+"/buy.png",full_page=True)
    P=guest.locator("button.btn:not(.quiet)").last; P.click(); guest.locator("#email-err").wait_for(); ok("빈 칸 안내 3개", guest.locator(".field .err:not(:empty)").count()==3)
    for n in ("카드 결제","알림톡","지도·길 찾기","네이버 예약 버튼","카카오톡 문의 버튼","소개 영상"):
        x=guest.locator(".buy-list li",has_text=n).get_by_text("빼기",exact=True); x.click() if x.count() else None
    for x in guest.get_by_text("빼기",exact=True).all()[::-1]: x.click()
    ok("빼면 값이 바뀌고 가게 이름 칸도 사라짐", "39,000원" in guest.locator(".price").inner_text() and guest.locator("#shop").count()==0)
    guest.fill("#email","buyer@example.com"); guest.check("#agree"); guest.get_by_role("button",name="39,000원 결제하기").click()
    if PAY=="off": guest.get_by_text("낸 것으로 치고 계속하기").wait_for(); guest.screenshot(path=D+"/trial.png",full_page=True); guest.get_by_text("낸 것으로 치고 계속하기").click()
    guest.wait_for_url("**/bought/*"); t=guest.content(); ok("시험 결제: 손님에게 진짜 링크를 주지 않음","SECRET1" not in t and guest.get_by_text("시험 결제를 마쳤어요").is_visible()); got=guest.url; guest.screenshot(path=D+"/bought.png",full_page=True)
    own.goto(got); ok("주인에게는 링크가 보임", own.locator(f'a[href="{SECRET}"]').count()==1); mk.goto(got); ok("제작자에게도 안 보임","SECRET1" not in mk.content())
    ok("시험 결제는 가게를 만들지 않음", get("/shops")==[] and get("/buys")[0]["test"] is True)
    # 값이 바뀌면 멈춤
    guest.goto(U+"/buy?t="+iid); guest.fill("#email","buyer@example.com"); guest.check("#agree"); mk.goto(it); mk.fill("#summary","바꾼 소개"); S.get_by_role("button",name="저장",exact=True).click(); mk.get_by_text("저장했어요").wait_for(); mk.get_by_text("아직 심사를 요청하지 않았어요").wait_for(); ok("승인 뒤 고치면 풀림",True)
    guest.get_by_role("button",name="39,000원 결제하기").click(); guest.get_by_text("상품이나 값이 바뀌었어요").wait_for(); ok("그사이 내려가면 못 삼",True); ok("내려간 상품은 404", guest.goto(U+"/t/"+iid).status==404); guest.goto(U+"/buy?t="+iid); ok("사기 화면 안내", guest.get_by_text("지금은 팔지 않는 상품").is_visible()); guest.goto(got); ok("산 사람 화면은 그대로", guest.get_by_text("시험 결제를 마쳤어요").is_visible())
    go.click(); mk.get_by_text("관리자가 살펴보고 있어요").wait_for(); own.goto(U+"/admin/review"); own.locator(".tick input").check(); ap.click(); own.get_by_role("heading",name="승인한 상품 1").wait_for()
    # 무료로 받기: 설정형 플러그인은 가게 설정 주소, 부품은 코드
    guest.goto(U+"/plugins/map"); guest.get_by_text("직접 달기: 무료로 받기").click(); guest.wait_for_url("**/buy?**"); guest.fill("#email","shop@example.com"); guest.fill("#shop","예시 꽃집"); guest.check("#agree"); guest.get_by_role("button",name="무료로 받기").click(); guest.wait_for_url("**/bought/*"); guest.screenshot(path=D+"/free.png",full_page=True); guest.get_by_text("예시 꽃집 설정 화면 열기").click(); guest.wait_for_url("**/shop/*"); ok("무료 플러그인: 설정 화면이 바로 열림", "예시 꽃집" in guest.locator("main").inner_text() and "지도" in guest.locator("main").inner_text())
    guest.context.grant_permissions(["clipboard-read","clipboard-write"]); guest.goto(U+"/plugins/menu-tabs"); guest.get_by_text("코드 복사",exact=True).click(); guest.get_by_text("코드를 복사했어요").wait_for(); ok("무료 부품 코드 복사", guest.evaluate("navigator.clipboard.readText()")==open("../framer/free/MenuTabs.tsx").read()); guest.screenshot(path=D+"/part.png",full_page=True)
    # 예약 신청: 복사 링크를 넣으면 바로 살 수 있다
    guest.goto(U+"/plugins/booking"); ok("링크 전에는 의뢰만", guest.get_by_text("바로 사기").count()==0); own.goto(U+"/admin/plugins"); own.fill("#book-q","예약 신청"); c=own.locator("section.card",has_text="예약 신청").last; c.get_by_text("고치기").click(); own.fill("#booking-copy_url","framer.com/m/Booking-abc.js"); c.get_by_role("button",name="저장",exact=True).click(); c.get_by_text("저장했어요").wait_for(); guest.reload(); ok("넣으면 바로 사기가 나옴", guest.get_by_text("직접 달기: 바로 사기").is_visible() and "Booking-abc" not in guest.content())
    # 수익
    mk.goto(U+"/admin/sales"); t=mk.locator("main").inner_text(); ok("제작자 수익: 자기 것만, 시험은 따로", "들꽃 찻집 (시험 결제)" in t and "39,000원" in t and "지도" not in t and "buyer@" not in t); mk.screenshot(path=D+"/sales.png",full_page=True); own.goto(U+"/admin/sales"); ok("주인 수익: 모두", "들판 스튜디오 · 1건" in own.locator("main").inner_text())
    # 막기
    own.goto(U+"/admin/review"); own.screenshot(path=D+"/review2.png",full_page=True); own.get_by_role("button",name="막기").click(); own.get_by_role("group").get_by_text("막기",exact=True).click(); own.get_by_text("(막아 둠)").wait_for(); guest.goto(U+"/"); ok("막으면 상품이 내려감", guest.get_by_text("들꽃 찻집").count()==0); mk.goto(U+"/admin/items"); ok("제작자에게 알림", mk.get_by_text("판매를 멈춰 두었어요").is_visible()); own.get_by_role("button",name="다시 열기").click(); own.get_by_role("button",name="막기").wait_for()
    for w in (320,360,390,698,890,1280):
        for g,us in ((guest,("/","/maker","/t/"+iid,f"/buy?t={iid}&p=card-pay,alimtalk,map",got[len(U):],"/plugins/menu-tabs","/plugins/card-pay")),(own,("/admin/review","/admin/sales","/admin/items")),(mk,("/admin","/admin/items","/admin/items/"+iid,"/admin/settings","/admin/sales"))):
            g.set_viewport_size({"width":w,"height":844})
            for u in us:
                g.goto(U+u); x=g.evaluate("document.documentElement.scrollWidth-innerWidth"); ok(f"{w} {u} 넘침",False) if x>0 else None
                if w in (698,1280) and u.split("?")[0] in ("/buy","/admin/review","/maker"): g.screenshot(path=f"{D}/w{w}{u.split('?')[0].replace('/','_')}.png",full_page=True)
    ok("화면 오류 없음", not errs); print(errs[:3])
print("실패",bad) if bad else print("모두 통과"); sys.exit(bool(bad))
