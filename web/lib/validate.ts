// 입력 규칙. 화면과 서버가 같은 함수를 쓴다. (기능정의서 4장)
export function itemNameError(name: string): string | null {
  const n = [...name.trim()].length;
  if (n === 0) return "상품 이름을 적어 주세요";
  if (n > 40) return "상품 이름을 40자 안으로 적어 주세요";
  return null;
}
export function goalError(v: string): string | null {
  return /^\d{1,6}$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 100000 ? null : "목표는 1부터 100,000 사이 숫자로 적어 주세요";
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 로그인 뒤 돌아갈 곳. 우리 사이트 안 주소만 허용한다. */
export const safeNext = (n: string | null | undefined) => (n && /^\/(?![/\\])/.test(n) ? n : "/");
