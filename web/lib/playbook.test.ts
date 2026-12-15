import { describe, expect, it } from "vitest";
import { buildBrief, buildChecks, FIELDS, MOODS, PAGES, quoteErrors, type Needs } from "./order";
import { PLAYBOOK, playOf, playPrompt } from "./playbook";
const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
it("의뢰 화면의 업종마다 기준이 하나씩 있다", () => expect(PLAYBOOK.map((p) => p.field)).toEqual([...FIELDS]));
describe.each(PLAYBOOK)("$field", (p) => {
  it("화면 이름이 의뢰 화면에 있고 분위기 셋이 다 있다", () => { expect(p.pages.filter((x) => !(PAGES as readonly string[]).includes(x))).toEqual([]); expect(p.looks.map((l) => l.mood)).toEqual(MOODS.slice(0, 3)); expect(p.screens).toHaveLength(4); expect(p.src.length).toBeGreaterThan(0); });
  it("글자가 또렷하다", () => { for (const { colors: [bg, ink, accent, on, sub] } of p.looks) { expect(ratio(bg, ink)).toBeGreaterThan(5); expect(ratio(accent, on)).toBeGreaterThan(4.5); expect(ratio(sub, ink)).toBeGreaterThan(4.5); } });
  it("가장 긴 의뢰도 요청서 한도와 시험 항목 한도를 넘지 않는다", () => {
    const needs: Needs = { kind: "홈페이지", field: p.field, like: "모퉁이 커피", goal: "가".repeat(500), pages: [...PAGES], must: Array.from({ length: 12 }, (_, i) => `${i}`.padEnd(100, "나")), mood: "알아서 해 주세요", due: "" };
    const checks = buildChecks(needs);
    expect(quoteErrors({ amount: "0", deposit: "0", due: "2027-01-01", revisions: "1", payNote: "", checks: checks.map((c) => c.text).join("\n") }, "2026-12-16")).toEqual({});
    expect(buildBrief({ title: "가".repeat(40), needs, checks: Array.from({ length: 30 }, (_, i) => ({ text: `${i}`.padEnd(120, "다"), state: "" as const, note: "" })), due: "2027-01-01", round: 0 }).length).toBeLessThan(12000);
  });
  it("프롬프트에 순서와 법규, 승인 단계가 들어간다", () => { const t = playPrompt(p); for (const x of [p.flow[0], p.law[0], p.must[0], "승인받기 전에는 만들지 않는다"]) expect(t).toContain(x); });
});
it("고른 분위기의 색만 들어가고, 수정 요청에는 기획을 되풀이하지 않는다", () => {
  const needs: Needs = { kind: "홈페이지", field: "병원", like: "", goal: "예약", pages: ["예약"], must: [], mood: "차분하게", due: "" }, p = playOf("병원");
  const b = buildBrief({ title: "가", needs, checks: buildChecks(needs), due: "", round: 0 });
  expect(b).toContain(p.looks[1].name); expect(b).not.toContain(p.looks[2].name); expect(b).toContain("의료법 제56조");
  expect(buildBrief({ title: "가", needs, checks: [{ text: "예약", state: "fix", note: "안 눌려요" }], due: "", round: 1 })).not.toContain("업종 이해");
});
