# 주문·결제: 담기 → 주문서 → 가짜 결제창 → 승인. 켜기: TOSS_CLIENT_KEY=test_ck_fixture TOSS_SECRET_KEY=test_sk_fixture 로 next start
import json, sys, urllib.request
from playwright.sync_api import sync_playwright
B, OUT = "http://127.0.0.1:3111", sys.argv[1] if len(sys.argv) > 1 else "/tmp"
SDK = """window.TossPayments=Object.assign(()=>({payment:()=>({requestPayment:async(o)=>{
 const m=window.name||'ok'; if(m==='cancel')throw Object.assign(new Error('x'),{code:'USER_CANCEL'});
 if(m==='fail'){location.href=o.failUrl+'?code=REJECT_CARD_COMPANY&message='+encodeURIComponent('카드 정보를 확인해 주세요');return new Promise(()=>{})}
 const k='pay_'+Math.random().toString(36).slice(2,12);
 const p={paymentKey:k,status:'IN_PROGRESS',orderId:o.orderId,orderName:o.orderName,totalAmount:m==='cheap'?100:o.amount.value,metadata:o.metadata,reject:m==='reject',down:m==='down'};
 await fetch('http://127.0.0.1:54400',{method:'POST',body:JSON.stringify(p)});
 location.href=o.successUrl+'&paymentType=NORMAL&orderId='+o.orderId+'&paymentKey='+k+'&amount='+p.totalAmount;return new Promise(()=>{})}})}),{ANONYMOUS:'ANONYMOUS'})"""
confirms = lambda: len(json.load(urllib.request.urlopen("http://127.0.0.1:54400")))
def ok(c, m): print(("OK  " if c else "FAIL ") + m); assert c, m
with sync_playwright() as pw:
    br = pw.chromium.launch(); cx = br.new_context(viewport={"width": 390, "height": 844}, has_touch=True); p = cx.new_page(); errs = []
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.route("https://js.tosspayments.com/**", lambda r: r.fulfill(body=SDK, content_type="text/javascript"))
    def start(mode, who="지현"):
        p.goto(B + "/demo/order"); p.evaluate("m=>{sessionStorage.clear();window.name=m}", mode); p.reload()
        p.get_by_role("button", name="모퉁이 라테 담기").click(); p.get_by_role("button", name="모퉁이 라테 한 개 더").click(); p.get_by_role("button", name="오늘의 쿠키 담기").click()
        if who: p.get_by_label("부를 이름").fill(who)
        p.get_by_role("button", name="14,000원 결제하기").click()
    start("ok", ""); ok(p.get_by_text("부를 이름을 적어 주세요").is_visible(), "이름이 없으면 막는다"); p.screenshot(path=f"{OUT}/o_form.png", full_page=True)
    n = confirms(); start("ok"); p.get_by_text("주문을 받았어요").wait_for(); ok(confirms() == n + 1, "승인 한 번")
    ok("paymentKey" not in p.url and p.get_by_text("14,000원").is_visible(), "완료 화면과 주소 정리"); p.wait_for_timeout(900); ok(0 <= p.get_by_text("주문을 받았어요").bounding_box()["y"] < 500, "주문 번호가 화면 안에 보인다"); p.screenshot(path=f"{OUT}/o_done.png")
    p.reload(); p.get_by_text("주문을 받았어요").wait_for(); ok(confirms() == n + 1, "새로고침해도 다시 승인하지 않고 주문 번호가 남는다")
    p.get_by_role("button", name="새로 주문하기").click(); ok(p.get_by_text("주문을 받았어요").count() == 0, "새로 주문하기")
    p.get_by_role("button", name="모퉁이 라테 담기").click(); p.evaluate("scrollTo(0,0)"); b = p.get_by_role("button", name="주문서 보기"); b.wait_for(); p.wait_for_timeout(200); p.screenshot(path=f"{OUT}/o_bar.png"); b.click(); p.wait_for_timeout(900); ok(p.get_by_label("부를 이름").bounding_box()["y"] < 844, "주문서 보기 막대")
    start("cancel"); p.get_by_text("결제를 그만뒀어요").wait_for(); ok(p.get_by_role("button", name="14,000원 결제하기").is_enabled(), "그만두면 담은 것이 남는다")
    start("fail"); p.get_by_text("카드 정보를 확인해 주세요").wait_for(); ok(p.get_by_role("button", name="14,000원 결제하기").is_visible(), "카드 실패도 담은 것이 남는다")
    n = confirms(); start("cheap"); p.get_by_text("주문 내용이 결제 도중 바뀌어").wait_for(); ok(confirms() == n, "금액을 100원으로 바꾸면 승인하지 않는다")
    start("reject"); p.get_by_text("한도를 초과했습니다").wait_for(); ok(True, "카드사 거절 안내")
    start("down"); p.get_by_role("button", name="다시 확인하기").click(); p.get_by_text("주문을 받았어요").wait_for(); ok(True, "연결이 끊겨도 다시 확인하면 이어진다")
    for w in (320, 390, 768, 890, 1280):
        p.set_viewport_size({"width": w, "height": 800}); start("cancel"); p.get_by_text("결제를 그만뒀어요").wait_for()
        ok(p.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{w}px 넘침 없음")
    p.screenshot(path=f"{OUT}/o_pc.png", full_page=True)
    p.route("**/api/pay/menu", lambda r: r.abort()); p.reload(); p.get_by_text("메뉴를 불러오지 못했어요").wait_for(); p.unroute("**/api/pay/menu"); p.get_by_role("button", name="다시 불러오기").click(); p.get_by_role("button", name="유자차 담기").wait_for(); ok(True, "메뉴를 못 불러오면 다시 불러오기")
    p.goto(B + "/"); ok(p.get_by_text("주문·결제 받기").first.is_visible(), "상점에 새 상품"); p.goto(B + "/t/order"); ok(p.get_by_text("시험 결제라").first.is_visible(), "상품 설명")
    for s, vw, vh in (("order", 1280, 800), ("order-phone", 390, 760)):
        c = br.new_context(viewport={"width": vw, "height": vh}); q = c.new_page(); q.goto(B + "/demo/order"); q.get_by_role("button", name="모퉁이 라테 담기").click(); q.get_by_role("button", name="자두 에이드 담기").click(); q.wait_for_timeout(500); q.evaluate("scrollTo(0,0)"); q.screenshot(path=f"{OUT}/{s}.png")
    ok(not errs, f"화면 오류 없음 {errs}"); br.close()
