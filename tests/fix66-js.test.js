// 修正バッチ66・JS 修正レーンの回帰テスト。対象（conv-r23 JS レーン）：
// - JS-R23-01（P2）: バッチ65の試行評価隔離（probeIsolated）は
//   s.outputs／s.trace は巻き戻すが、二項演算フックが実状態へ書き込む
//   s.jsComparisonModes（未確定値の型変換モード記録）を巻き戻さなかった。
//   実行されない可能性のある分岐内の変換付き比較（prompt 由来値の
//   Number(p) == 1 等）が幽霊記録を残し、後続の正当な未変換比較
//   p == 'x' が「未確認：型変換前後の未確定値を組み合わせた条件」で
//   虚偽停止していた。是正：probeIsolated の巻き戻し対象に
//   s.jsComparisonModes を加える（試行前に浅い複製を退避し試行後に戻す）。
//   あわせて同型の漏れとして s.pendingRefs／s.inputCount も巻き戻す。
//   バッチ65の表示副作用（alert）隔離と、実際に実行された比較への
//   モード混在停止（設計どおりの正当な停止）は維持することを両側でピンする。
// 期待値は実 Node v24.22.1 の意味論（未実行分岐の式は評価されず
// いかなる状態も残さない）および従来ピンの出力形で固定した。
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
  assert.equal(jsErr(r), null, code + " -> " + JSON.stringify(jsErr(r)));
  const outs = jsOut(r);
  assert.equal(outs.length, expected.length, code + " -> " + JSON.stringify(outs));
  outs.forEach((o, i) => {
    if (expected[i] === "U") assert.ok(o.startsWith(UNKNOWN_PREFIX), code + " -> " + o);
    else assert.equal(o, expected[i], code);
  });
};

/* ---------- JS-R23-01：幽霊記録の再現ケース（隔離後に正当な比較が通る） ---------- */

test("fix66-js R23-01: ?? 右辺の変換付き比較が幽霊記録を残さず、後続の未変換比較が通る（H3）", async () => {
  await expectJSOutU(
    "const p = prompt('q'); console.log(p ?? (Number(p) == 1)); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
});

test("fix66-js R23-01: 三項分岐内の変換付き比較が幽霊記録を残さない（C5・変換の種類）", async () => {
  // Number 変換。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? Number(p) == 1 : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
  // String 変換（C9）。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? String(p) == 'x' : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
  // Boolean 変換（C10）。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? Boolean(p) == true : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
});

test("fix66-js R23-01: 関係演算形（p < 1）でも幽霊記録を残さない（H6／C7）", async () => {
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? (p < 1) : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
  await expectJSOutU(
    "const p = prompt('q'); console.log(p ?? (p < 1)); console.log(p < 'y'); console.log('after');",
    ["U", "U", "after"],
  );
});

test("fix66-js R23-01: 幽霊記録だけでは表面化せず、実在の記録との混在も誤発動しない", async () => {
  // 漏出形だけ（後続の未変換比較なし）では従来どおり完走する（C6）。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? Number(p) == 1 : false); console.log('after');",
    ["U", "after"],
  );
  // 実評価で raw が先に記録された後に試行評価が来ても、後続の raw 比較は通る。
  await expectJSOutU(
    "const p = prompt('q'); console.log(p == 'a'); console.log(Math.random() > 0.5 ? Number(p) == 1 : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "U", "after"],
  );
  // 試行評価を繰り返しても（両分岐とも変換付き）幽霊記録は蓄積しない。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? Number(p) == 1 : String(p) == 'z'); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
});

/* ---------- 対照：実際に実行された比較へのモード混在停止は設計どおり維持 ---------- */

test("fix66-js R23-01 対照: 実際に実行される変換付き比較と未変換比較の混在は従来どおり未確認停止する（行き過ぎなし）", async () => {
  // 直接形（C2）：変換付き比較が実際に実行される位置にある。
  const r = await runJS("const p = prompt('q'); console.log(Number(p) == 1); console.log(p == 'x'); console.log('after');");
  const e = jsErr(r);
  assert.ok(e, "未確認停止しなかった");
  assert.equal(e.category, "未確認");
  assert.ok(e.message.includes("型変換前後の未確定値を組み合わせた条件"), e.message);
  assert.ok(!jsOut(r).includes("after"));
  // 確定条件で分岐が実際に実行される形（C8）でも停止は正当。
  const r2 = await runJS("const p = prompt('q'); console.log(1 > 0.5 ? Number(p) == 1 : false); console.log(p == 'x'); console.log('after');");
  const e2 = jsErr(r2);
  assert.ok(e2 && e2.category === "未確認", JSON.stringify(e2));
  assert.ok(!jsOut(r2).includes("after"));
  // 単独の未変換比較は従来どおり通る（C1）。
  await expectJSOutU("const p = prompt('q'); console.log(p == 'x'); console.log('after');", ["U", "after"]);
});

/* ---------- バッチ65の隔離健全性の維持 ---------- */

test("fix66-js 健全性: バッチ65の alert 隔離と純粋呼出の確定 TypeError 表面化は維持される", async () => {
  // alert は確定出力へ漏れない（fix65-js のピン）。
  const r = await runJS("console.log(Math.random() > 0.5 ? alert('hi') : 'no'); console.log('after');");
  assert.equal(jsErr(r), null);
  assert.ok(!jsOut(r).includes("hi"));
  assert.ok(jsOut(r).includes("after"));
  // 純粋呼出の確定 TypeError は従来どおり表面化する。
  const r2 = await runJS("console.log(Math.random() > 0.5 ? [1,2].join([Symbol('a')]) : 0); console.log('after');");
  const e2 = jsErr(r2);
  assert.ok(e2 && e2.category === "TypeError", JSON.stringify(e2));
  assert.ok(!jsOut(r2).includes("after"));
  // TypeError を表面化させる試行評価の後でも幽霊記録は残らない
  // （TypeError で止まるため後続は無いが、別プログラムの対照として
  // 変換付き比較を含む純粋呼出が未確定へ畳まれる形で確認する）。
  await expectJSOutU(
    "const p = prompt('q'); console.log(Math.random() > 0.5 ? [1,2].slice(0).length == Number(p) : false); console.log(p == 'x'); console.log('after');",
    ["U", "U", "after"],
  );
});
