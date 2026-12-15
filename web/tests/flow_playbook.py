# 업종별 기준: 목록 → 상세 → 프롬프트 복사, 의뢰 화면에서 업종을 바꾸면 기본 화면과 기준이 따라온다
import sys
from playwright.sync_api import sync_playwright
B = "http://127.0.0.1:3111"
def ok(c, m): print(("OK  " if c else "FAIL ") + m); assert c, m
with sync_playwright() as pw:
    br = pw.chromium.launch(); cx = br.new_context(viewport={"width": 390, "height": 844}); cx.grant_permissions(["clipboard-read", "clipboard-write"]); p = cx.new_page(); errs = []
    p.on("pageerror", lambda e: errs.append(str(e))); p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    p.goto(B + "/admin/orders"); p.get_by_role("link", name="업종별 기준").click(); p.wait_for_url("**/admin/playbook"); ok(p.locator(".play").count() == 10, "업종 10개")
    slugs = [a.get_attribute("href") for a in p.locator(".play").all()]
    p.locator(".play").first.click(); p.get_by_text("프롬프트 복사").click(); p.wait_for_timeout(300); t = p.evaluate("navigator.clipboard.readText()"); ok("장바구니" in t and "승인받기 전에는" in t, "프롬프트 복사")
    for s in ["/admin/playbook", "/order"] + slugs:
        for w in (320, 390, 698, 890, 1280):
            p.set_viewport_size({"width": w, "height": 844}); p.goto(B + s); sw = p.evaluate("document.documentElement.scrollWidth")
            if sw > w: ok(False, f"넘침 {s} {w} {sw}")
    ok(True, "모든 화면 320~1280 넘침 없음")
    p.set_viewport_size({"width": 390, "height": 844}); p.goto(B + "/order"); ok(p.get_by_label("주문·장바구니").is_checked(), "카페는 주문·장바구니가 미리 골라짐")
    p.select_option("#field", "병원"); ok(p.get_by_label("예약", exact=True).is_checked() and not p.get_by_label("주문·장바구니").is_checked(), "병원으로 바꾸면 예약이 골라짐")
    p.locator(".trade summary").click(); ok(p.get_by_text("오늘 진료 시간과 전화 버튼").is_visible(), "업종 기본 항목 보기"); p.screenshot(path="/tmp/pb_order.png", full_page=True)
    p.goto(B + "/admin/playbook/cafe"); p.screenshot(path="/tmp/pb_cafe390.png", full_page=True); p.set_viewport_size({"width": 1280, "height": 900}); p.goto(B + "/admin/playbook/cafe"); p.screenshot(path="/tmp/pb_cafe.png", full_page=True); p.goto(B + "/admin/playbook"); p.screenshot(path="/tmp/pb_list.png", full_page=True)
    p.set_viewport_size({"width": 760, "height": 900})
    for s in slugs: p.goto(B + s); p.locator(".sketches").screenshot(path=f"/tmp/sk_{s.split('/')[-1]}.png")
    ok(not errs, f"오류 없음 {errs[:3]}"); br.close()
