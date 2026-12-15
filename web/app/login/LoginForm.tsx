"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { EMAIL_RE } from "@/lib/validate";

export function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (step === "code") codeRef.current?.focus(); }, [step]);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setErr("");
    if (!EMAIL_RE.test(email.trim())) return setErr("이메일 주소를 다시 확인해 주세요");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } }).catch(() => ({ error: { status: 0 } }));
    setBusy(false);
    if (error) return setErr(error.status === 429 ? "요청이 너무 잦아요. 1분 뒤에 다시 눌러 주세요" : "인증번호를 보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요");
    setStep("code"); setCode(""); setWait(60);
  }

  async function verify(token: string) {
    if (token.length !== 6 || busy) return;
    setErr(""); setBusy(true);
    const { error } = await supabaseBrowser().auth.verifyOtp({ email: email.trim(), token, type: "email" }).catch(() => ({ error: { status: 0 } }));
    // 서버가 새 로그인 쿠키로 처음부터 그리도록 통째로 이동한다.
    if (!error) return window.location.assign(next);
    setBusy(false); setCode("");
    setErr(error.status === 0 ? "인터넷 연결을 확인하고 다시 입력해 주세요" : "인증번호가 맞지 않거나 시간이 지났어요. 가장 최근 메일의 번호를 입력해 주세요");
    codeRef.current?.focus();
  }

  return (
    <section className="card form narrow">
      {step === "email" ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="email">이메일</label>
          <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} aria-describedby="login-err" />
          <p id="login-err" className="err" role="alert">{err}</p>
          <button className="btn" disabled={busy}>{busy ? "보내는 중…" : "인증번호 받기"}</button>
          <p className="meta">처음이면 바로 가입돼요. 비밀번호는 없어요.</p>
        </form>
      ) : (
        <form noValidate onSubmit={(e) => { e.preventDefault(); verify(code); }}>
          <label htmlFor="code">인증번호 6자리</label>
          <p className="meta">{email.trim()}로 보냈어요. 안 보이면 스팸함도 확인해 주세요.</p>
          <input id="code" ref={codeRef} className="code" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} readOnly={busy}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); if (v.length === 6) verify(v); }} aria-invalid={!!err} aria-describedby="login-err" />
          <p id="login-err" className="err" role="alert">{err}</p>
          <button className="btn" disabled={busy || code.length !== 6}>{busy ? "확인 중…" : "로그인"}</button>
          <div className="pair">
            <button type="button" className="link" onClick={() => { setStep("email"); setErr(""); }}>이메일 바꾸기</button>
            <button type="button" className="link" disabled={wait > 0 || busy} onClick={send}>{wait > 0 ? `다시 보내기 ${wait}초` : "다시 보내기"}</button>
          </div>
        </form>
      )}
    </section>
  );
}
