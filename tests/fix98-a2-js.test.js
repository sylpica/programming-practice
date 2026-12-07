// バッチ98 A2（F22-JS-01／02／03）：JS メンバー呼び出しの誤帰属是正。
// 期待値は実 Node の挙動（TypeError の種別と原因の帰属）との突合が根拠。
// 測定は本ツリー（土台 2ef587c＋家族1是正＋本是正）での参考値。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  return d;
}
const dJS = await makeDef("javascript");
const runJS = async (code) => await dJS.simulate(code, structuredClone(dJS.model.defaults));
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const errText = async (code) => {
  const e = jsErr(await runJS(code));
  return e ? e.category + ": " + e.message : null;
};

// ---- F22-JS-01: Promise の不存在メソッドは非同期に誤帰属しない ----
test("fix98-a2 JS-01: Promise.foo/zzz は名指し TypeError（実 Node: Promise.foo is not a function）", async () => {
  for (const m of ["foo", "zzz"]) {
    const t = await errText(`console.log(Promise.${m}());`);
    assert.ok(t && t.startsWith("TypeError:"), t);
    assert.ok(t.includes(`Promise.${m} は関数ではありません`), t);
    assert.ok(!t.includes("非同期"), t);
  }
});

test("fix98-a2 JS-01: 実在する Promise メソッドは従来どおり非同期の未対応文言を保持", async () => {
  for (const m of ["resolve(1)", "all([])", "race([])", "reject(1)", "try()"]) {
    const t = await errText(`console.log(Promise.${m});`);
    assert.ok(t && t.includes("非同期処理のため未対応"), m + " -> " + t);
  }
});

// ---- F22-JS-02: null/undefined レシーバ＋未知名は専用 TypeError ----
test("fix98-a2 JS-02: null/undefined 直接レシーバの未知名呼び出しは専用 TypeError", async () => {
  const cases = [
    "let x = null;\nconsole.log(x.foo());",
    "let x = null;\nx.foo();",
    "let y;\ny.push(1);",
    "console.log(null.foo());",
    "console.log(undefined.foo());",
  ];
  for (const code of cases) {
    const t = await errText(code);
    assert.ok(t && t.startsWith("TypeError:"), code + " -> " + t);
    assert.ok(t.includes("null / undefined のメソッドは呼び出せません"), code + " -> " + t);
    assert.ok(!t.includes("対応していません"), code + " -> " + t);
  }
});

test("fix98-a2 JS-02: 既知名の専用文言と、通常レシーバの汎用文言は不変", async () => {
  const known = await errText("let x = null;\nconsole.log(x.toString());");
  assert.ok(known && known.includes("null / undefined のメソッドは呼び出せません：toString"), known);
  // 未確定レシーバ（実行時に決まるオブジェクト）の未知名は未確定のまま
  // （是正の前後で誤値化していないことの確認は本文 §2 のプローブ記録）。
  const prop = await errText("let x = null;\nconsole.log(x.foo);");
  assert.ok(prop && prop.includes("プロパティは参照できません"), prop);
});

// ---- F22-JS-03: 対応済みグローバル関数の .foo() は虚偽 ReferenceError にしない ----
const GLOBAL_FNS = ["parseInt", "parseFloat", "isNaN", "isFinite", "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent"];
test("fix98-a2 JS-03: 対応済みグローバル関数8件の .foo() は名指し TypeError", async () => {
  for (const f of GLOBAL_FNS) {
    const t = await errText(`console.log(${f}.foo());`);
    assert.ok(t && t.startsWith("TypeError:"), f + " -> " + t);
    assert.ok(t.includes(`${f}.foo は関数ではありません`), f + " -> " + t);
    assert.ok(!t.includes("未定義の名前"), f + " -> " + t);
  }
});

test("fix98-a2 JS-03: グローバル関数の正答・typeof・継承メソッドは不変", async () => {
  const r = await runJS("console.log(parseInt(\"42\"));");
  assert.equal(jsErr(r), null);
  assert.deepEqual((r.paths[0].outputs || []).map((o) => o.text), ["42"]);
  const r2 = await runJS("console.log(typeof parseInt);");
  assert.deepEqual((r2.paths[0].outputs || []).map((o) => o.text), ["function"]);
  // Function.prototype 経由で実在する call は名指し TypeError にしない
  // （実在するが未対応、という正直な汎用文言のまま）。
  const t = await errText("console.log(parseInt.call(null, \"42\"));");
  assert.ok(t && t.includes("対応していません"), t);
  assert.ok(!t.includes("は関数ではありません"), t);
});
