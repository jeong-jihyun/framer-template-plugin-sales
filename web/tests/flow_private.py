# 손님 화면에서 관리 화면으로 이어지지 않는지. 가짜 DB와 서버를 켠 뒤 실행
import re, sys, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
U="http://127.0.0.1:3111"; bad=[]
def ok(n,c): print(("OK  " if c else "FAIL"),n); bad.append(n) if not c else None
def code(u,h={}):
    try: r=urllib.request.urlopen(urllib.request.Request(U+u,headers=h)); return r.status,r.read().decode(),r.url
    except urllib.error.HTTPError as e: return e.code,e.read().decode(),e.url
for u in ("/admin","/admin/items","/admin/sales","/admin/sales/import","/admin/orders","/admin/settings","/admin/review","/admin/plugins","/admin/playbook","/items","/sales","/settings"):
    for h in ({},{"cookie":"sb-x-auth-token=bad"},{"rsc":"1"},{"rsc":"1","cookie":"sb-x-auth-token=bad"}):
        s,t,w=code(u,h); ok(f"{u} {'위조 쿠키' if 'cookie' in h else ''}{' 조각' if 'rsc' in h else ''} {s}", s==404 and "예시 데이터" not in t and "목표" not in t)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_context().new_page(); seen,todo=set(),["/"]; before=len(bad)
    while todo and len(seen)<140:
        u=todo.pop(); seen.add(u); g.goto(U+u); 
        for h in g.eval_on_selector_all("a[href]","l=>l.map(a=>a.getAttribute('href'))"):
            ok(f"{u} 안에 관리 링크 {h}",False) if "/admin" in h else None
            if h.startswith("/") and not h.startswith(("/demo","/parts","/w/")) and h.split("#")[0] not in seen|set(todo): todo.append(h.split("#")[0])
        if "/admin" in g.content(): ok(f"{u} 글 속에 /admin",False)
    ok(f"손님 화면 {len(seen)}곳을 돌아도 관리 링크 없음", len(bad)==before)
    def login(mail): 
        q=b.new_context().new_page(); q.goto(U+"/login"); q.fill("#email",mail); q.click("button.btn"); q.fill("#code","123456"); return q
    o=login("owner@example.com"); o.wait_for_url(U+"/admin"); ok("주인은 /login으로 들어감", o.locator(".nav .tab").count()==5)
    for w in (320,390,890,1280):
        o.set_viewport_size({"width":w,"height":800}); o.goto(U+"/"); k=o.locator(".own-bar a"); r=k.bounding_box()
        ok(f"주인에게 관리 버튼 {w}px", k.count()==1 and r["height"]>=44 and o.evaluate("document.documentElement.scrollWidth<=innerWidth")); o.screenshot(path=f"/tmp/own{w}.png")
    k.click(); o.wait_for_url(U+"/admin"); ok("버튼으로 관리 화면 열림", True)
    x=login("someone@example.com"); x.wait_for_url(U+"/maker"); ok("아무나 로그인하면 제작자 안내로", True); x.goto(U+"/"); ok("주인이 아니면 버튼 없음", "/admin" not in x.content() and "관리 화면 열기" not in x.content()); x.goto(U+"/admin/sales"); ok("관리 화면으로 못 감", x.url==U+"/maker")
print("실패",bad) if bad else print("모두 통과"); sys.exit(bool(bad))
