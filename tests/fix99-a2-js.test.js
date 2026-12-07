// バッチ99 A2（F23-JS-01／02／03）：存在判定なしゲートと非メソッド表面の虚偽表示是正。
// 期待値は実 Node v24.22.1 の挙動（own プロパティ集合・length／name の実値）が根拠。
// 測定は本ツリー（土台 281ebfd＋本是正）での参考値。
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
const outText = async (code) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  return (r.paths[0].outputs || []).map((o) => o.text);
};

// ---- F23-JS-01: Atomics／Iterator の不存在メソッドは実在前提の理由で説明しない ----
test("fix99-a2 JS-01: Atomics.foo／Iterator.foo は名指し TypeError", async () => {
  for (const [root, m] of [["Atomics", "foo"], ["Atomics", "zzz"], ["Iterator", "foo"], ["Iterator", "zzz"]]) {
    const t = await errText(`${root}.${m}();`);
    assert.ok(t && t.startsWith("TypeError:"), `${root}.${m} -> ${t}`);
    assert.ok(t.includes(`${root}.${m} は関数ではありません`), t);
    assert.ok(!t.includes("共有メモリ上の原子操作はこのモデルでは再現しません") || root !== "Atomics", t);
    assert.ok(!t.includes("未対応です"), t);
  }
});

test("fix99-a2 JS-01: 実在メソッドは従来どおり名指し停止を保持（隣接形の不変確認）", async () => {
  const t1 = await errText("console.log(Atomics.add(new Uint8Array(1), 0, 1));");
  assert.ok(t1 && t1.includes("共有メモリ上の原子操作"), t1);
  const t2 = await errText("console.log(Iterator.from([1]));");
  assert.ok(t2 && t2.includes("反復子オブジェクトは値として"), t2);
  // 継承で実在する toString も従来の停止のまま（TypeError に倒していない）
  const t3 = await errText("Atomics.toString();");
  assert.ok(t3 && t3.includes("未対応"), t3);
  assert.ok(!t3.startsWith("TypeError:"), t3);
  // バッファ不要の実在2件は従来どおり実行できる
  assert.deepEqual(await outText("console.log(Atomics.isLockFree(4));"), ["true"]);
});

// ---- F23-JS-02: eval／escape／unescape／Function の .foo() は虚偽 ReferenceError にしない ----
test("fix99-a2 JS-02: 定義済み名4件の .foo() は名指し TypeError", async () => {
  for (const f of ["eval", "escape", "unescape", "Function"]) {
    const t = await errText(`${f}.foo();`);
    assert.ok(t && t.startsWith("TypeError:"), f + " -> " + t);
    assert.ok(t.includes(`${f}.foo は関数ではありません`), t);
    assert.ok(!t.includes("未定義の名前"), t);
  }
});

test("fix99-a2 JS-02: 直接呼び出しと継承メソッドの扱いは不変", async () => {
  const tEval = await errText('eval("1");');
  assert.ok(tEval && tEval.includes("動的コード実行"), tEval);
  const tFn = await errText('Function("return 1");');
  assert.ok(tFn && tFn.includes("コード生成"), tFn);
  // Function.prototype 経由で実在する call は名指し TypeError にしない
  const tCall = await errText("eval.call(null);");
  assert.ok(tCall && tCall.includes("対応していません"), tCall);
  assert.ok(!tCall.includes("は関数ではありません"), tCall);
  assert.deepEqual(await outText("console.log(typeof Function, typeof eval);"), ["function function"]);
});

// ---- F23-JS-03: 対応済みグローバル関数8件の非メソッド表面（全数） ----
const GLOBAL_FNS = [
  ["parseInt", 2], ["parseFloat", 1], ["isNaN", 1], ["isFinite", 1],
  ["encodeURI", 1], ["decodeURI", 1], ["encodeURIComponent", 1], ["decodeURIComponent", 1],
];
test("fix99-a2 JS-03: 8件×.length 参照は実 Node の実値を返す", async () => {
  for (const [f, len] of GLOBAL_FNS) {
    assert.deepEqual(await outText(`console.log(${f}.length);`), [String(len)], f);
    assert.deepEqual(await outText(`console.log(${f}.name);`), [f], f);
  }
});

test("fix99-a2 JS-03: 8件×変数代入は typeof が function と答える（虚偽 ReferenceError なし）", async () => {
  for (const [f] of GLOBAL_FNS) {
    assert.deepEqual(await outText(`let g = ${f};\nconsole.log(typeof g);`), ["function"], f);
  }
});

test("fix99-a2 JS-03: 未収録プロパティ参照と既存表面は不変", async () => {
  const t = await errText("console.log(parseInt.foo);");
  assert.ok(t && t.includes("このJavaScriptプロパティは説明に対応していません：parseInt.foo"), t);
  assert.ok(!t.includes("未定義の名前"), t);
  assert.deepEqual(await outText('console.log(parseInt("42"));'), ["42"]);
  const t2 = await errText("console.log(parseInt.foo());");
  assert.ok(t2 && t2.startsWith("TypeError:") && t2.includes("parseInt.foo は関数ではありません"), t2);
});
