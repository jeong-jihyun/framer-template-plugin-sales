import { describe, expect, it } from "vitest";
import seed from "../supabase/plugins.seed.json";
import { PLAYBOOK } from "./playbook";
import { billOf, openPack, pluginErrors, rowsOf, toWon, type Catalog } from "./plugins";
const c = seed as Catalog;
describe("플러그인", () => {
  it("등록 자료 10개: 유료 6, 무료 4, 빈칸 없음", () => {
    expect(c.plugins.filter((p) => p.price).length).toBe(6); expect(c.plugins.filter((p) => !p.price).length).toBe(4);
    for (const p of c.plugins) { expect(p.does.length && p.todo.length).toBeTruthy(); if (p.state === "바로 개통") { expect(p.vendor_cost).toBeTruthy(); expect(p.price > 0).toBe(p.monthly > 0); } else expect(p.demo).toBe(`/demo/${p.slug}`); }
    for (const k of c.packages) { expect(openPack(k, c.plugins)).not.toBeNull(); for (const s of k.plugins) expect(c.plugins.find((p) => p.slug === s)!.fields).toContain(k.field); }
    for (const f of new Set(c.plugins.flatMap((p) => p.fields))) expect(f === "꽃배달" || PLAYBOOK.some((p) => p.field === f)).toBe(true);
  });
  it("카페 묶음: 따로 50만, 함께 45만, 달마다 2만", () => {
    expect(openPack(c.packages[0], c.plugins)).toMatchObject({ apart: 500000, price: 450000, saved: 50000, monthly: 20000 });
    expect(billOf(c.packages[0].plugins, c)).toMatchObject({ sum: 500000, total: 450000, monthly: 20000, pack: "카페·음식점" });
    expect(billOf(["card-pay", "alimtalk"], c).total).toBe(450000);
    expect(billOf(["card-pay", "map"], c)).toMatchObject({ total: 300000, pack: "" });
  });
  it("가장 많이 깎이는 묶음 하나만, 묶음 밖은 더한다", () => {
    expect(billOf(["card-pay", "alimtalk", "tracking"], c)).toMatchObject({ total: 540000, pack: "쇼핑몰" });
    expect(billOf(["card-pay", "alimtalk", "tracking", "fax-order"], c)).toMatchObject({ sum: 750000, total: 680000, pack: "꽃배달" });
    expect(billOf([], c)).toMatchObject({ total: 0, monthly: 0 }); expect(billOf(["없는것"], c).picked).toEqual([]);
  });
  it("숨긴 플러그인이 낀 묶음은 안 보이고, 묶음 값이 따로 값보다 클 수 없다", () => {
    expect(openPack(c.packages[0], c.plugins.filter((p) => p.slug !== "map"))).toBeNull();
    expect(openPack({ field: "x", plugins: ["tracking"], price: 900000 }, c.plugins)).toMatchObject({ price: 100000, saved: 0 });
  });
  it("입력 규칙", () => {
    expect(toWon("300,000원")).toBe(300000); expect(toWon("삼만")).toBeNaN(); expect(rowsOf("1. 하나\n\n- 둘")).toEqual(["하나", "둘"]); expect(rowsOf("3번 보내기")).toEqual(["3번 보내기"]);
    const t = { name: "가", price: "0", monthly: "0", summary: "나", detail: "", does: "다", todo: "라", vendor_cost: "", note: "", src_url: "", basis: "" };
    expect(pluginErrors(t)).toEqual({}); expect(Object.keys(pluginErrors({ ...t, name: "", price: "-1", todo: "", src_url: "http://a.b" }))).toEqual(["name", "price", "todo", "src_url"]);
  });
});
