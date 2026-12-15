// 데모 글에서 개인정보 형식을 찾는다. 찾은 값은 가려서만 돌려준다. (템플릿에 개인정보 삽입 금지: 예외 없음)
export type Found = { kind: "전화번호" | "이메일" | "주민등록번호"; masked: string };

// 누구의 것도 아닌, 자리만 채우는 값. 개인정보가 아니므로 찾지 않는다.
const FAKE_MAIL = /@(?:[\w-]+\.)*(?:example\.(?:com|org|net)|example|test|invalid)$/i;
const FILE_TLD = /\.(?:png|jpe?g|gif|svg|webp|avif|js|css|woff2?)$/i;
const CORP = "1544|1566|1577|1588|1599|1600|1644|1661|1666|1668|1670|1800|1811|1833|1855|1877|1899";

function maskDigits(s: string) {
  const total = s.replace(/\D/g, "").length;
  let n = 0;
  return s.replace(/\d/g, (d) => (++n <= 3 || n > total - 2 ? d : "*"));
}
const maskMail = (m: string) => { const [a, b] = m.split("@"); return `${a.slice(0, 1)}***@${b}`; };

export function scanDemoForPersonalData(text: string): Found[] {
  const out = new Map<string, Found>();
  const add = (kind: Found["kind"], raw: string, masked: string) => out.set(`${kind}${raw.replace(/\s/g, "").toLowerCase()}`, { kind, masked });
  let t = text.normalize("NFKC").replace(/[‐-―−]/g, "-");

  t = t.replace(/(?<!\d)(\d{2})(\d{2})(\d{2})\s?-\s?([1-8])\d{6}(?!\d)/g, (m, _y, mo, d) => {
    if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return m;
    add("주민등록번호", m, m.replace(/\s/g, "").slice(0, 2) + "****-*******");
    return " ";
  });
  for (const [m] of t.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
    const mail = m.replace(/[.-]+$/, "");
    if (!FAKE_MAIL.test(mail) && !FILE_TLD.test(mail)) add("이메일", mail, maskMail(mail));
  }
  const phones = [
    /(?<![\d.+])0(?:2|1[016-9]|[3-6]\d|70|80|50\d)[\s.)-]{0,2}\d{3,4}[\s.-]?\d{4}(?![\d])/g,
    /(?<!\d)\+\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,4}(?!\d)/g,
    /(?<![\d+])\(?[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g,
    new RegExp(`(?<!\\d)(?:${CORP})-\\d{4}(?!\\d)`, "g"),
  ];
  for (const re of phones) {
    t = t.replace(re, (m) => {
      const d = m.replace(/\D/g, "");
      const zeros = /^0{7}$/.test(d.slice(-7)); // 010-0000-0000
      const fiction = /555\D?01\d\d$/.test(m.trim()); // 미국 가상 번호 555-0100~0199
      if (!zeros && !fiction) add("전화번호", d, maskDigits(m.trim()));
      return " ";
    });
  }
  return [...out.values()];
}
