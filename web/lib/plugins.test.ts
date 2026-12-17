import free from "../supabase/free.seed.json";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import seed from "../supabase/plugins.seed.json";
import { PLAYBOOK } from "./playbook";
import { FREE_ART } from "../components/freeArt";
import { FIELDS } from "./order";
import { makerErrors, sellErrors } from "./validate";
import { billOf, canBuy, cleanCopyUrl, findPlugins, openPack, packCart, partOf, pluginErrors, rowsOf, toWon, type Catalog, type Plugin } from "./plugins";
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
    const t = { name: "가", price: "0", monthly: "0", summary: "나", detail: "", does: "다", todo: "라", vendor_cost: "", note: "", src_url: "", basis: "", copy_url: "" };
    expect(pluginErrors(t)).toEqual({}); expect(Object.keys(pluginErrors({ ...t, name: "", price: "-1", todo: "", src_url: "http://a.b" }))).toEqual(["name", "price", "todo", "src_url"]);
  });
});

describe("무료 부품 60개", () => {
  const list = free as unknown as Plugin[];
  it("등록 규칙, 견본 파일, 그림이 모두 있다", () => {
    expect(list.length).toBe(60); expect(new Set([...list, ...(seed.plugins as Plugin[])].map((p) => p.slug)).size).toBe(70);
    for (const p of list) {
      expect(pluginErrors({ name: p.name, price: "0", monthly: "0", summary: p.summary, detail: p.detail, does: p.does.join("\n"), todo: p.todo.join("\n"), vendor_cost: p.vendor_cost, note: p.note, src_url: "", basis: "", copy_url: "" }), p.slug).toEqual({});
      expect(p.fields.length && p.fields.every((f) => [...FIELDS, "꽃배달"].includes(f as never)), p.slug).toBeTruthy();
      expect(p.demo).toBe(`/parts/view.html?p=${p.slug}`); expect(existsSync(`public/parts/${p.slug}.js`), p.slug).toBe(true); expect(FREE_ART[p.slug], p.slug).toBeTruthy();
    }
  });
  it("찾기: 띄어쓰기가 달라도 찾고, 이름에 있는 것이 먼저", () => {
    expect(findPlugins(list, "영업 시간", "")[0].slug).toBe("hours-table"); expect(findPlugins(list, "qr", "")[0].slug).toBe("qr-code");
    expect(findPlugins(list, "", "병원").every((p) => p.fields.includes("병원"))).toBe(true); expect(findPlugins(list, "없는낱말임", "")).toEqual([]);
  });
});
describe("바로 사기", () => {
  const all = [...c.plugins, ...(free as unknown as Plugin[])], by = (s: string) => all.find((p) => p.slug === s)!;
  it("설정형은 늘, 나머지 유료는 복사 링크가 있을 때만 살 수 있다", () => {
    expect(canBuy(by("card-pay")) && canBuy(by("map"))).toBe(true); expect(canBuy(by("booking"))).toBe(false); expect(canBuy({ ...by("booking"), has_copy: true })).toBe(true); expect(canBuy(by("menu-tabs"))).toBe(false);
    expect(packCart(c.packages[0], all)).toContain("card-pay"); expect(packCart({ field: "x", plugins: ["card-pay", "booking"], price: 1 }, all)).toBeNull();
  });
  it("무료 부품 60개 모두 복사할 코드가 있다", () => { for (const p of free as unknown as Plugin[]) expect(existsSync(`public/parts/src/${partOf(p)}.txt`), p.slug).toBe(true); expect(existsSync("public/parts/src/layout-bench-plugin.txt")).toBe(true); });
  it("복사 링크는 Framer 것만", () => {
    expect(cleanCopyUrl("framer.com/projects/new?duplicate=a")).toBe("https://framer.com/projects/new?duplicate=a"); expect(cleanCopyUrl("")).toBe("");
    for (const x of ["https://framer.com.evil.com/a", "https://evil.com/framer.com", "javascript:alert(1)", "https://framer.com", "https://a@framer.com/x"]) expect(cleanCopyUrl(x)).toBeNull();
    expect(sellErrors("Framer", true, { priceWon: "", copyUrl: "" })).toEqual({}); expect(Object.keys(sellErrors("둘 다", true, { priceWon: "50", copyUrl: "" }))).toEqual(["priceWon", "copyUrl"]); expect(makerErrors({ name: "Framer 공식", intro: "" }).name).toBeTruthy();
  });
});
