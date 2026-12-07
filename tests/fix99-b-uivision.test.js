// B99 クラスタB 家族 UV：F23-UV-1b（P2、store／prompt／sendKeys の
// Value 素オブジェクトで変数キー "[object Object]" を生成する）／
// F23-UV-1a（P3、§6-1 残存46形・一意42コマンド＋付随 open/Target の
// 素オブジェクト漏出）の是正。素オブジェクトは String() 化して表示・
// 照合・変数キーへ使わず、オブジェクトは指定できない旨を名指して
// 止める（verify 系は soft）。未確定オブジェクト形は未確認停止のまま。
import test from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const hooked = em.applyAdvancedEngine(d, merged);
      if (hooked && hooked !== d) {
        if (typeof hooked.scan === "function") d.scan = hooked.scan;
        if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}
const cmd = (Command, Target = "", Value = "") => ({ Command, Target, Value });
const OPEN = cmd("open", "https://example.test/form");
async function runUiv(cmds) {
  const d = await ready("uivision");
  const m = structuredClone(d.model.defaults);
  const page = m.pages["https://example.test/form"];
  Object.assign(page.elements, {
    "id=country": { tag: "select", value: "", options: [{ label: "日本", value: "jp" }, { label: "アメリカ", value: "us" }] },
    "id=msg": { tag: "div", text: "処理が完了しました" },
    "id=name": { tag: "input", value: "x" },
    "id=result": { tag: "div", text: "結果テキスト" },
    "id=chk": { tag: "input", type: "checkbox", checked: true },
  });
  m.csvs = { "data.csv": "a,b\n1,2" };
  return d.simulate(JSON.stringify({ Name: "m", Commands: cmds }), m);
}
const errOf = (r) => r.error?.message ?? r.paths?.[0]?.error?.message ?? null;
const PLAIN = { a: 1 };
const UNK = { kind: "unknown", source: "vb" };

test("B99 F23-UV-1b: store／prompt／sendKeys の Value=素オブジェクトで変数キーを作らない", async () => {
  const r1 = await runUiv([OPEN, cmd("store", "0", PLAIN)]);
  assert.ok(String(errOf(r1)).includes("store：保存先変数名にオブジェクトは指定できません"), String(errOf(r1)));
  assert.ok(!JSON.stringify(r1).includes("[object Object]"));
  assert.ok(!Object.keys(r1.paths[0].vars).includes("[object Object]"));
  const r2 = await runUiv([OPEN, cmd("prompt", "名前は？", PLAIN)]);
  assert.ok(String(errOf(r2)).includes("prompt：保存先にオブジェクトは指定できません"), String(errOf(r2)));
  assert.ok(!JSON.stringify(r2).includes("[object Object]"));
  const r3 = await runUiv([OPEN, cmd("sendKeys", "id=name", PLAIN)]);
  assert.ok(String(errOf(r3)).includes("sendKeys：値にオブジェクトは指定できません"), String(errOf(r3)));
  assert.ok(!JSON.stringify(r3).includes("[object Object]"));
  // 要素へも書き込まれていない
  assert.equal(r3.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "x");
});

test("B99 F23-UV-1a: §6-1 残存46形＋open/Target は全形漏出せず名指しで止まる", async () => {
  const forms = [
    ["click", "T"], ["type", "T"], ["store", "V"], ["assertText", "T"], ["addSelection", "T"],
    ["removeSelection", "T"], ["assert", "T"], ["verify", "T"], ["assertChecked", "T"], ["assertNOTChecked", "T"],
    ["verifyChecked", "T"], ["verifyNOTChecked", "T"], ["assertEditable", "T"], ["assertNOTEditable", "T"],
    ["verifyEditable", "T"], ["verifyNOTEditable", "T"], ["verifyText", "T"], ["assertValue", "T"], ["verifyValue", "T"],
    ["check", "T"], ["uncheck", "T"], ["clickAndWait", "T"], ["clickAt", "T"], ["clickAt", "V"],
    ["csvRead", "T"], ["csvReadArray", "T"], ["csvsave", "T"], ["csvsaveArray", "T"],
    ["dragAndDropToObject", "T"], ["dragAndDropToObject", "V"], ["editContent", "T"], ["highlight", "T"],
    ["mouseOver", "T"], ["prompt", "T"], ["prompt", "V"], ["select", "T"], ["selectAndWait", "T"],
    ["sendKeys", "T"], ["sendKeys", "V"], ["storeChecked", "V"], ["storeTitle", "V"], ["storeXpathCount", "V"],
    ["ThrowError", "T"], ["waitForElementPresent", "T"], ["waitForElementToLoad", "T"], ["waitForVisible", "T"],
    ["open", "T"],
  ];
  assert.equal(forms.length, 47);
  for (const [name, slot] of forms) {
    const c = slot === "T" ? cmd(name, PLAIN, "v") : cmd(name, "id=name", PLAIN);
    const cmds = name === "open" ? [c] : [OPEN, c];
    const r = await runUiv(cmds);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), `${name}/${slot}`);
    assert.ok(JSON.stringify(r).includes("オブジェクトは指定できません"), `${name}/${slot} => ${JSON.stringify(r).slice(0, 200)}`);
    assert.ok(!Object.keys(r.paths?.[0]?.vars ?? {}).includes("[object Object]"), `${name}/${slot}`);
  }
});

test("B99 F23-UV 同根拡張: 相手スロットが有効な形でも変数キー生成・要素書換えをしない", async () => {
  const r1 = await runUiv([OPEN, cmd("executeScript_Sandbox", "return 1+1;", PLAIN)]);
  assert.ok(String(errOf(r1)).includes("保存先変数名にオブジェクトは指定できません"), String(errOf(r1)));
  assert.ok(!Object.keys(r1.paths[0].vars).includes("[object Object]"));
  const r2 = await runUiv([OPEN, cmd("storeEval", "return 1+1;", PLAIN)]);
  assert.ok(String(errOf(r2)).includes("storeEval：保存先にオブジェクトは指定できません"), String(errOf(r2)));
  const r3 = await runUiv([OPEN, cmd("editContent", "id=editor", PLAIN)]);
  assert.ok(String(errOf(r3)).includes("editContent：値にオブジェクトは指定できません"), String(errOf(r3)));
  assert.equal(r3.paths[0].model.pages["https://example.test/form"].elements["id=editor"].text, "");
  const r4 = await runUiv([OPEN, cmd("storeAttribute", "id=name@value", PLAIN)]);
  assert.ok(String(errOf(r4)).includes("storeAttribute：保存先にオブジェクトは指定できません"), String(errOf(r4)));
});

test("B99 F23-UV 隣接保持: 未確定オブジェクト形は未確認停止のまま、通常形は従来どおり", async () => {
  let r = await runUiv([OPEN, cmd("store", "0", UNK)]);
  assert.ok(String(errOf(r)).includes("未確認：storeの保存先変数名が確定していません"), String(errOf(r)));
  r = await runUiv([OPEN, cmd("click", UNK, "")]);
  assert.ok(String(errOf(r)).includes("未確定ロケーターの要素は説明できません"), String(errOf(r)));
  r = await runUiv([OPEN, cmd("sendKeys", "id=name", UNK)]);
  assert.ok(String(errOf(r)).includes("未確認"), String(errOf(r)));
  assert.ok(!JSON.stringify(r).includes("オブジェクトは指定できません"), "未確定形を素オブジェクト扱いしない");
  // 通常形
  r = await runUiv([OPEN, cmd("store", "5", "cnt"), cmd("type", "id=name", "hello")]);
  assert.equal(errOf(r), null, String(errOf(r)));
  assert.equal(r.paths[0].vars.cnt, "5");
  assert.equal(r.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "hello");
  // 数値・配列の文字列化は従来どおり（是正対象外）
  r = await runUiv([OPEN, cmd("type", "id=name", [1, 2])]);
  assert.equal(errOf(r), null, String(errOf(r)));
  assert.equal(r.paths[0].model.pages["https://example.test/form"].elements["id=name"].value, "1,2");
});
