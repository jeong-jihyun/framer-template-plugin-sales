# 주문·결제: 사진 메뉴 → 옵션 → 장바구니 → 주문서 → 가짜 결제창 → 완료. 열쇠 없이 켜면 결제창 자리까지만 본다(인자 2: off). 켜기: TOSS_CLIENT_KEY=test_ck_fixture TOSS_SECRET_KEY=test_sk_fixture 로 next start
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

from PIL import Image
import io
buf = io.BytesIO(); Image.new("RGB", (480, 480), "#c9a27a").save(buf, "JPEG"); PIC = buf.getvalue()
OFF = len(sys.argv) > 2 and sys.argv[2] == "off"
confirms = lambda: len(json.load(urllib.request.urlopen("http://127.0.0.1:54400")))
def ok(c, m): print(("OK  " if c else "FAIL ") + m); assert c, m
with sync_playwright() as pw:
    br = pw.chromium.launch(); errs = []
    def new(w=390, h=844):
        c = br.new_context(viewport={"width": w, "height": h}, has_touch=w < 700); q = c.new_page(); q.set_default_timeout(9000); q.on("pageerror", lambda e: errs.append(str(e)))
        q.route("https://js.tosspayments.com/**", lambda r: r.fulfill(body=SDK, content_type="text/javascript")); q.route("https://images.unsplash.com/**", lambda r: r.fulfill(body=PIC, content_type="image/jpeg")); return q
    p = new(); B_ = lambda n, q=None: (q or p).get_by_role("button", name=n)
    def start(mode, who="지현", q=None):
        q = q or p; q.goto(B + "/demo/order"); q.evaluate("m=>{sessionStorage.clear();localStorage.clear();window.name=m}", mode); q.reload()
        q.locator(".list button", has_text="모퉁이 라테").click(); q.get_by_text("뜨겁게").click(); q.get_by_text("크게 +700원").click(); q.get_by_text("귀리 우유 +500원").click(); B_("6,700원 담기", q).click()
        q.locator(".list button", has_text="초코칩 쿠키").click(); B_("초코칩 쿠키 한 개 더", q).click(); B_("6,000원 담기", q).click(); B_("12,700원 장바구니 보기", q).click()
        B_("12,700원 주문하러 가기", q).click()
        if who: q.get_by_label("부를 이름").fill(who)
    shot = lambda n, q=None: ((q or p).wait_for_timeout(350), (q or p).screenshot(path=f"{OUT}/v2_{n}.png"))
    p.goto(B + "/demo/order"); p.locator(".best button").first.wait_for(); shot("menu")
    ok(p.locator(".list button", has_text="딸기 우유").is_disabled() and p.get_by_text("다 팔렸어요").count() == 1, "품절은 눌리지 않는다")
    B_("구운 것").click(); p.wait_for_timeout(900); ok(B_("구운 것").get_attribute("aria-pressed") == "true" and p.locator(".list button", has_text="버터 크루아상").bounding_box()["y"] < 700, "분류 탭으로 이동")
    p.locator(".list button", has_text="말차 라테").click(); shot("detail0"); ok(p.locator("dialog[open] .big").bounding_box()["height"] > 200 and p.locator("dialog[open] .body").evaluate("e=>e.scrollTop") == 0, "옵션 창은 사진부터 보인다"); p.get_by_text("뜨겁게").click(); shot("detail"); ok(B_("6,000원 담기").is_visible(), "옵션 창"); p.keyboard.press("Escape"); ok(p.locator("dialog[open]").count() == 0, "Esc로 닫기")
    start("ok", ""); B_("이전으로").click(); shot("cart"); t = p.locator("dialog[open]").inner_text(); ok("뜨겁게, 크게, 귀리 우유" in t and "초코칩 쿠키" in t, "장바구니에 고른 옵션이 보인다")
    B_("모퉁이 라테 옵션 바꾸기").click(); ok(p.get_by_label("뜨겁게").is_checked(), "바꿀 때 고른 값 그대로"); p.get_by_text("차갑게").click(); B_("6,700원 이렇게 바꾸기").click(); ok("차갑게, 크게" in p.locator("dialog[open]").inner_text(), "옵션 바꾸기")
    B_("초코칩 쿠키 한 개 빼기").click(); ok(B_("9,700원 주문하러 가기").is_visible(), "개수 바꾸면 합계가 바뀐다"); B_("초코칩 쿠키 빼기").click(); ok(B_("6,700원 주문하러 가기").is_visible(), "빼기"); p.reload(); B_("6,700원 장바구니 보기").click(); ok(True, "새로고침해도 담은 것이 남는다")
    B_("6,700원 주문하러 가기").click(); B_("6,700원 결제하기").click(); ok(p.get_by_text("부를 이름을 적어 주세요").is_visible(), "이름이 없으면 막는다"); shot("form")
    p.get_by_text("가게에서 결제").click(); p.get_by_label("부를 이름").fill("지현"); p.get_by_label("요청 사항").fill("빨대는 빼 주세요"); B_("6,700원 주문하기").click(); p.get_by_text("주문을 받았어요").wait_for(); shot("done"); t = p.locator("dialog[open]").inner_text(); ok("돈은 가게에서" in t and "빨대는 빼 주세요" in t and "전달되지 않아요" in t, "가게에서 결제로 끝까지")
    B_("새로 주문하기").click(); ok(B_("내 주문 내역 보기").is_visible(), "새로 주문하기를 눌러도 내역 단추가 남는다"); shot("history0")
    p.evaluate("sessionStorage.clear()"); p.reload(); B_("내 주문 내역 1건").click(); shot("list"); ok("모퉁이 라테 1개" in p.locator("dialog[open]").inner_text(), "탭을 닫았다 열어도 주문 내역이 남는다"); p.locator(".hist button").click(); ok("빨대는 빼 주세요" in p.locator("dialog[open]").inner_text(), "내역을 누르면 주문 내용"); B_("이전으로").click(); B_("닫기").click(); B_("지난번 그대로 주문하기").click(); ok(B_("6,700원 주문하러 가기").is_visible(), "지난번 그대로 다시 주문")
    if OFF:
        start("ok"); B_("12,700원 결제하기").click(); p.get_by_text("여기서 결제 회사의 결제창이 열려요").wait_for(); shot("window"); B_("결제했다고 치고 계속 보기").click(); p.get_by_text("주문을 받았어요").wait_for(); ok("결제도 끝났어요" not in p.locator("dialog[open]").inner_text(), "열쇠가 없어도 완료 화면까지, 결제했다고 적지 않는다")
    else:
        n = confirms(); start("ok"); B_("12,700원 결제하기").click(); p.get_by_text("결제도 끝났어요").wait_for(); ok(confirms() == n + 1 and "paymentKey" not in p.url, "카드 결제 승인 한 번"); p.reload(); B_("내 주문 내역 1건").click(); p.locator(".hist button").click(); p.get_by_text("결제도 끝났어요").wait_for(); ok(confirms() == n + 1, "새로고침해도 다시 승인하지 않는다")
        start("cancel"); B_("12,700원 결제하기").click(); p.get_by_text("결제를 그만뒀어요").wait_for(); ok(p.get_by_label("부를 이름").input_value() == "지현", "그만두면 주문서가 그대로")
        start("fail"); B_("12,700원 결제하기").click(); p.get_by_text("카드 정보를 확인해 주세요").wait_for(); ok(p.get_by_label("부를 이름").input_value() == "지현", "카드 실패도 주문서가 그대로")
        n = confirms(); start("cheap"); B_("12,700원 결제하기").click(); p.get_by_text("주문 내용이 결제 도중 바뀌어").wait_for(); ok(confirms() == n, "금액을 100원으로 바꾸면 승인하지 않는다")
        start("reject"); B_("12,700원 결제하기").click(); p.get_by_text("한도를 초과했습니다").wait_for(); start("down"); B_("12,700원 결제하기").click(); B_("다시 확인하기").click(); p.get_by_text("결제도 끝났어요").wait_for(); ok(True, "카드사 거절과 연결 끊김")
    start("ok", "둘째"); p.get_by_text("가게에서 결제").click(); B_("12,700원 주문하기").click(); p.get_by_text("주문을 받았어요").wait_for(); B_("이전으로").click(); B_("내역 모두 지우기").click(); ok(p.get_by_text("아직 주문한 내역이 없어요").is_visible(), "내역 지우기"); B_("새로 주문하기").click(); ok(B_("내 주문 내역 보기").count() == 0, "지우면 단추도 사라진다")
    for w, h in ((320, 640), (390, 844), (768, 900), (890, 900), (1280, 800)):
        q = new(w, h)
        for u in ("/demo/order", "/demo/cafe"):
            q.goto(B + u); q.locator(".list button").first.wait_for(); ok(q.evaluate("document.documentElement.scrollWidth<=innerWidth"), f"{w}px {u} 넘침 없음")
        start("ok", q=q); d = q.locator("dialog[open]"); bb = q.locator("dialog[open] .foot .btn").bounding_box(); ok(bb["y"] + bb["height"] <= h and d.evaluate("e=>e.scrollWidth<=e.clientWidth"), f"{w}px 주문서 버튼이 화면 안")
        if w in (768, 1280): shot(f"pc{w}", q)
    q = new(); q.route("**/api/pay/menu", lambda r: r.abort()); q.goto(B + "/demo/order"); q.get_by_text("메뉴를 불러오지 못했어요").wait_for(); q.unroute("**/api/pay/menu"); B_("다시 불러오기", q).click(); q.locator(".list button").first.wait_for(); ok(True, "메뉴를 못 불러오면 다시 불러오기")
    ok(not errs, f"화면 오류 없음 {errs}"); br.close()
