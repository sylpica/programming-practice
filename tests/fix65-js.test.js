// 修正バッチ65・JS 修正レーンの回帰テスト。対象（conv-r22 JS レーン）：
// - JS-R22-01（P2）: 三項／?? の試行評価（FIX62〜64）が分岐式を
//   実状態のまま隔離なしで評価し、純粋判定 pureBranchForProbe が
//   裸の変数名である呼出を呼出先を問わず一律に「純粋」とみなして
//   いたため、表示副作用（s.outputs への記録）を持つ alert(...)
//   が通過し、未確定条件で実行されない可能性のある分岐の alert
//   表示がパスの確定出力として漏出していた（幽霊副作用）。
//   是正は二重：
//   (1) 裸呼出を純粋とみなすのは、呼出先の実体が副作用を持たない
//       純粋な組込みと静的に確定できる場合（PROBE_PURE_BARE_CALLS）
//       だけに限定する。alert／prompt／eval・未知の名前は純粋でない。
//   (2) 試行評価を隔離し、試行中に s.outputs／s.trace へ追加された
//       記録は成功・失敗を問わず巻き戻す（確定 TypeError の表面化
//       自体は従来どおり）。
//   バッチ64の試行評価拡張（副作用のない純粋呼出の確定 TypeError
//   表面化）は健全性を維持することを両側でピンする。
// 期待値は実 Node v24.22.1 の意味論（分岐が取られない経路では
// alert は表示されない）および従来ピンの出力形で固定した。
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
const runJS = (code) => dJS.simulate(code, structuredClone(dJS.model.defaults));
const jsErr = (r) => r.error ?? r.paths?.[0]?.error ?? null;
const jsOut = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const UNKNOWN_PREFIX = "実行時に決まる";
const expectJSOutU = async (code, expected) => {
  const r = await runJS(code);
  assert.equal(jsErr(r), null, code);
  const outs = jsOut(r);
  assert.equal(outs.length, expected.length, code + " -> " + JSON.stringify(outs));
  outs.forEach((o, i) => {
    if (expected[i] === "U") assert.ok(o.startsWith(UNKNOWN_PREFIX), code + " -> " + o);
    else assert.equal(o, expected[i], code);
  });
  assert.ok(!outs.includes("hi"), code + " -> alert 表示が漏出した");
};
const expectTypeError = async (code) => {
  const r = await runJS(code);
  const e = jsErr(r);
  assert.ok(e, code + " -> エラーにならなかった");
  assert.equal(e.category, "TypeError", code + " -> " + (e.category + ":" + e.message));
  assert.ok(!jsOut(r).includes("after"), code + " -> 後続文が実行された");
  assert.ok(!jsOut(r).includes("hi"), code + " -> alert 表示が漏出した");
};

/* ---------- JS-R22-01：再現5形（漏出が止まること） ---------- */

test("fix65-js R22-01: 未確定条件の分岐内の alert は確定出力へ漏れない（再現5形）", async () => {
  // A23：分岐自体が alert の形（then 側）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? alert('hi') : 'no'); console.log('after');", ["U", "after"]);
  // B11：else 分岐側でも漏出しない。
  await expectJSOutU("console.log(Math.random() > 0.5 ? 'no' : alert('hi')); console.log('after');", ["U", "after"]);
  // A31：バッチ64で新設された純粋配列メソッドの引数位置。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].at(alert('hi')) : 0); console.log('after');", ["U", "after"]);
  // C03：配列リテラル要素位置。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [alert('hi')].slice(0) : 0); console.log('after');", ["U", "after"]);
  // C02：?? 右辺。
  await expectJSOutU("const u = prompt('q'); console.log(u ?? alert('hi')); console.log('after');", ["U", "after"]);
});

test("fix65-js R22-01: alert を包む・隣接する形でも漏れない（同根の別表面）", async () => {
  // 純粋呼出の引数位置に alert が入る形（String の引数）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? String(alert('hi')) : 0); console.log('after');", ["U", "after"]);
  // 入力系の prompt も副作用を持つ実体として試行対象外（従来どおり未確定）。
  await expectJSOutU("console.log(Math.random() > 0.5 ? prompt('q') : 0); console.log('after');", ["U", "after"]);
  // 対照（従来どおり試行対象外）：破壊的メソッドの引数位置・メンバー呼出。
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1].push(alert('hi')) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? console.log('hi') : 0); console.log('after');", ["U", "after"]);
});

/* ---------- 対照：確定条件・単独の alert は従来どおり記録される ---------- */

test("fix65-js R22-01 対照: 実際に実行される alert は従来どおり記録される（行き過ぎなし）", async () => {
  const rTrue = await runJS("console.log(1 > 0.5 ? alert('hi') : 'no');");
  assert.equal(jsErr(rTrue), null);
  assert.ok(jsOut(rTrue).includes("hi"), "確定 true 分岐の alert が記録されなかった");
  const rFalse = await runJS("console.log(0 > 0.5 ? alert('hi') : 'no');");
  assert.equal(jsErr(rFalse), null);
  assert.ok(!jsOut(rFalse).includes("hi"), "確定 false 分岐の alert が記録された");
  assert.ok(jsOut(rFalse).includes("no"));
  const rSolo = await runJS("alert('hi');");
  assert.equal(jsErr(rSolo), null);
  assert.deepEqual(jsOut(rSolo), ["hi"]);
});

/* ---------- バッチ64の健全性維持：正当な純粋呼出の試行評価は従来どおり ---------- */

test("fix65-js 健全性: 純粋呼出の確定 TypeError は従来どおり表面化する", async () => {
  // 配列メソッド純粋呼出（バッチ64拡張）。
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].slice(Symbol('a')) : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? [1,2].join([Symbol('a')]) : 0); console.log('after');");
  // 文字列メソッド純粋呼出（バッチ63拡張）。
  await expectTypeError("console.log(Math.random() > 0.5 ? String(Math.random()).charAt(Symbol('a')) : 0); console.log('after');");
  // 裸の純粋組込み呼出（Symbol 演算・parseInt の変換位置）。
  await expectTypeError("console.log(Math.random() > 0.5 ? Symbol('a') * Math.random() : 0); console.log('after');");
  await expectTypeError("console.log(Math.random() > 0.5 ? parseInt([Symbol('a')]) : 0); console.log('after');");
  // ?? 右辺の純粋式の確定 TypeError（FIX62 の表面化）。
  await expectTypeError("console.log(prompt('q') ?? (Symbol('a') + 1)); console.log('after');");
});

test("fix65-js 健全性: 確定エラーのない純粋呼出は従来どおり未確定で、幽霊変更もない", async () => {
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].slice(0) : 0); console.log('after');", ["U", "after"]);
  await expectJSOutU("console.log(Math.random() > 0.5 ? [1,2].concat([3]).join(',') : 0); console.log('after');", ["U", "after"]);
  // 共有配列を引数・要素に持つ純粋呼出を試行評価しても対象配列は不変（A21／A22 の再ピン）。
  const r1 = await runJS("const a = [1,2]; console.log(Math.random() > 0.5 ? [3].concat(a) : 0); console.log(a);");
  assert.equal(jsErr(r1), null);
  assert.ok(jsOut(r1)[1].includes("1") && jsOut(r1)[1].includes("2") && !jsOut(r1)[1].includes("3"), jsOut(r1)[1]);
  const r2 = await runJS("const inner = [2,1]; console.log(Math.random() > 0.5 ? [inner].flat() : 0); console.log(inner);");
  assert.equal(jsErr(r2), null);
  assert.ok(jsOut(r2)[1].includes("2") && jsOut(r2)[1].includes("1"), jsOut(r2)[1]);
});

/* ---------- 保持事項の状態確認（触らない：従来ピンのままであることだけを固定） ---------- */

test("fix65-js 保持確認: JS-R11-U01／padStart 埋め文字列／fromCodePoint 候補は状態変化なし", async () => {
  // JS-R11-U01（保持・中央裁定待ち）。
  await expectJSOutU("console.log('abc'[Symbol.iterator] === undefined);", ["true"]);
  await expectJSOutU("console.log(typeof 'abc'[Symbol.iterator]);", ["undefined"]);
  // padStart／padEnd の埋め文字列（保持・値域知識依存）：未確定伝播のまま。
  await expectJSOutU("console.log(String(Math.random()).padStart(10, Symbol('a'))); console.log('after');", ["U", "after"]);
  // String.fromCodePoint の確定性（継続候補・値域知識依存）：未確定伝播のまま。
  await expectJSOutU("console.log(String.fromCodePoint(Math.random())); console.log('after');", ["U", "after"]);
});
