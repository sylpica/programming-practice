// EXP3-Y6：JavaScript 残部の開拓——プロパティ記述子（データ記述子の
// 範囲）と Atomics.isLockFree／pause。期待値は実 Node v24.22.1
// （TZ=Asia/Tokyo・非 strict）で測定した値そのもの。
import assert from "node:assert/strict";
import test from "node:test";
import { getDefinition } from "../js/types/registry.js";

const d = getDefinition("javascript");
async function run(code) {
  return d.simulate(code, structuredClone(d.model.defaults));
}
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message);
const categories = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.category);
async function ok(code, expected) {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  if (expected)
    assert.deepEqual(r.paths[0].outputs.map((o) => o.text), expected, code);
  return r;
}
async function fails(code, pattern, category) {
  const r = await run(code);
  assert.ok(errors(r).length >= 1, code);
  if (pattern) assert.match(errors(r)[0], pattern, code);
  if (category) assert.equal(categories(r)[0], category, code);
  return r;
}

test("Y6 記述子：新規作成の既定属性と読み戻し", async () => {
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 5}); console.log(JSON.stringify(Object.getOwnPropertyDescriptor(o, 'x')));",
    ['{"value":5,"writable":false,"enumerable":false,"configurable":false}'],
  );
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 5}); o.x = 9; console.log(o.x, Object.keys(o).length, delete o.x, Object.hasOwn(o, 'x'), Object.getOwnPropertyDescriptor(o, 'x').enumerable);",
    ["5 0 false true false"],
  );
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 5, writable: true, enumerable: true, configurable: true}); o.x = 9; console.log(o.x, Object.keys(o).join(','), delete o.x, Object.hasOwn(o, 'x'));",
    ["9 x true false"],
  );
  // 汎用記述子は既存属性を変えない／空記述子の新規は undefined 値で作る
  await ok(
    "let o = {a: 1}; Object.defineProperty(o, 'a', {enumerable: false}); let d = Object.getOwnPropertyDescriptor(o, 'a'); console.log(d.value, d.writable, d.enumerable, d.configurable, Object.keys(o).length);",
    ["1 true false true 0"],
  );
  await ok(
    "let o = {}; Object.defineProperty(o, 'z', {}); let d = Object.getOwnPropertyDescriptor(o, 'z'); console.log(Object.hasOwn(o, 'z'), d.value, d.writable, d.enumerable, d.configurable);",
    ["true undefined false false false"],
  );
  await ok(
    "let o = {}; Object.defineProperty(o, 'w', {writable: true}); let d = Object.getOwnPropertyDescriptor(o, 'w'); console.log(d.value, d.writable, d.enumerable, d.configurable);",
    ["undefined true false false"],
  );
});

test("Y6 記述子：設定変更不可の不変条件（実 Node 照合）", async () => {
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); Object.defineProperty(o, 'x', {enumerable: true});",
    /設定変更できないプロパティ/, "TypeError");
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); Object.defineProperty(o, 'x', {configurable: true});",
    /設定変更できないプロパティ/, "TypeError");
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); Object.defineProperty(o, 'x', {writable: true});",
    /設定変更できないプロパティ/, "TypeError");
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); Object.defineProperty(o, 'x', {value: 2});",
    /設定変更できないプロパティ/, "TypeError");
  // 同一値（SameValue）は可。NaN 同士も可、-0 → +0 は不可。
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); Object.defineProperty(o, 'x', {value: 1}); console.log(o.x);",
    ["1"]);
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: NaN}); Object.defineProperty(o, 'x', {value: NaN}); console.log('ok');",
    ["ok"]);
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {value: -0}); Object.defineProperty(o, 'x', {value: 0});",
    /設定変更できないプロパティ/, "TypeError");
  // writable: false でも configurable: true なら値の再定義は可
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1, configurable: true}); Object.defineProperty(o, 'x', {value: 7}); console.log(o.x);",
    ["7"]);
  // writable: true → false への一方通行は可
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1, writable: true}); Object.defineProperty(o, 'x', {writable: false}); o.x = 5; console.log(o.x);",
    ["1"]);
});

test("Y6 記述子：拡張不可・凍結・封印との相互作用", async () => {
  await fails(
    "let o = {a: 1}; Object.preventExtensions(o); Object.defineProperty(o, 'b', {value: 2});",
    /拡張できないオブジェクト/, "TypeError");
  await ok(
    "let o = {a: 1}; Object.preventExtensions(o); Object.defineProperty(o, 'a', {value: 5}); console.log(o.a, Reflect.defineProperty(o, 'b', {value: 2}));",
    ["5 false"]);
  await ok(
    "let o = {a: 1}; Object.freeze(o); Object.defineProperty(o, 'a', {value: 1}); console.log(o.a);",
    ["1"]);
  await fails(
    "let o = {a: 1}; Object.freeze(o); Object.defineProperty(o, 'a', {value: 2});",
    /設定変更できないプロパティ/, "TypeError");
  await fails(
    "let o = {a: 1}; Object.freeze(o); Object.defineProperty(o, 'b', {value: 2});",
    /拡張できないオブジェクト/, "TypeError");
  await ok(
    "let o = {a: 1}; Object.seal(o); Object.defineProperty(o, 'a', {value: 9}); console.log(o.a, delete o.a);",
    ["9 false"]);
  await fails(
    "let o = {a: 1}; Object.seal(o); Object.defineProperty(o, 'a', {enumerable: false});",
    /設定変更できないプロパティ/, "TypeError");
  // delete 演算子も凍結・封印を尊重する（土台 6a12e5c ではマーカーを
  // 見ずに削除できていた乖離。存在しないキーの削除は true のまま）。
  await ok(
    "let o = {a: 1}; Object.freeze(o); console.log(delete o.a, Object.hasOwn(o, 'a'), delete o.b);",
    ["false true true"]);
  await ok(
    "let o = {a: 1}; Object.seal(o); console.log(delete o.a, Object.hasOwn(o, 'a'));",
    ["false true"]);
});

test("Y6 記述子：defineProperties の二相適用と Reflect の false 返し", async () => {
  await ok(
    "let o = {}; Object.defineProperties(o, {a: {value: 1, enumerable: true}, b: {value: 2}}); console.log(o.a, o.b, Object.keys(o).join(','));",
    ["1 2 a"]);
  // 途中で失敗すると先行分は適用済み、後続は未適用（実物どおり）。
  // 失敗後の状態は paths の vars で確認する。
  {
    const r = await run(
      "let o = {}; Object.defineProperty(o, 'lock', {value: 0}); Object.defineProperties(o, {ok1: {value: 1}, lock: {value: 9}, ok2: {value: 2}});");
    assert.equal(categories(r)[0], "TypeError");
    const o = r.paths[0].vars.o;
    assert.ok(o, "vars に o が残る");
    assert.equal(o.ok1, 1);
    assert.equal(o.lock, 0);
    assert.equal(Object.hasOwn(o, "ok2"), false);
  }
  await fails(
    "Object.defineProperties({}, {a: {value: 1}, b: 5});",
    /プロパティ記述子はオブジェクトでなければなりません/, "TypeError");
  await ok(
    "let o = {}; console.log(Reflect.defineProperty(o, 'x', {value: 3}), o.x, Reflect.defineProperty(o, 'x', {value: 4}), Reflect.defineProperty(o, 'x', {value: 3}));",
    ["true 3 false true"]);
  await fails("console.log(Reflect.defineProperty({}, 'x', 5));",
    /プロパティ記述子はオブジェクトでなければなりません/, "TypeError");
  await fails("console.log(Reflect.defineProperty(5, 'x', {value: 1}));",
    /対象はオブジェクトでなければなりません/, "TypeError");
  await fails("Object.defineProperty(5, 'x', {value: 1});",
    /対象はオブジェクトでなければなりません/, "TypeError");
});

test("Y6 記述子：境界（アクセサー記述子・モデル値は名指し停止）", async () => {
  await fails(
    "let o = {}; Object.defineProperty(o, 'x', {get: undefined});",
    /アクセサー記述子/, "未対応");
  await fails(
    "let m = new Map(); Object.defineProperty(m, 'x', {value: 1});",
    /モデル値/, "未対応");
  await fails(
    "let o = {}; Object.defineProperties(o, {a: {value: 1}, b: {set: undefined}});",
    /アクセサー記述子/, "未対応");
});

test("Y6 記述子：配列の添字と length", async () => {
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, '5', {value: 9, enumerable: true}); console.log(a.length, Object.hasOwn(a, '3'), a.join(','), Object.keys(a).join(','));",
    ["6 false 1,2,3,,,9 0,1,2,5"]);
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {value: 2}); console.log(a.join(','), a.length); Object.defineProperty(a, 'length', {value: 5}); console.log(a.length, Object.hasOwn(a, '4'));",
    ["1,2 2", "5 false"]);
  await fails("Object.defineProperty([1], 'length', {value: 2.5});",
    /配列の長さが不正です/, "RangeError");
  await fails("Object.defineProperty([1], 'length', {value: -1});",
    /配列の長さが不正です/, "RangeError");
  await fails("console.log(Reflect.defineProperty([1], 'length', {value: 2.5}));",
    /配列の長さが不正です/, "RangeError");
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {value: '1'}); console.log(a.length, a.join(','));",
    ["1 1"]);
  // 添字の非列挙は Object.keys から外れ、記述子読み戻しにも反映される
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, '1', {value: 9, enumerable: false}); let d = Object.getOwnPropertyDescriptor(a, '1'); console.log(a.join(','), Object.keys(a).join(','), d.value, d.enumerable);",
    ["1,9,3 0,2 9 false"]);
});

test("Y6 記述子：長さ固定（writable: false な length）", async () => {
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.length = 1; console.log(a.length, a.join(','));",
    ["3 1,2,3"]);
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.push(4);",
    /長さが固定された配列です/, "TypeError");
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.pop();",
    /長さが固定された配列です/, "TypeError");
  await fails(
    "let a = []; Object.defineProperty(a, 'length', {writable: false}); a.pop();",
    /長さが固定された配列です/, "TypeError");
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.splice(0, 1);",
    /長さが固定された配列です/, "TypeError");
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.shift();",
    /長さが固定された配列です/, "TypeError");
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); a.unshift(0);",
    /長さが固定された配列です/, "TypeError");
  // 既存添字の再定義は可、添字 == length の新規定義は不可
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); Object.defineProperty(a, '0', {value: 9}); console.log(a.join(','));",
    ["9,2,3"]);
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {writable: false}); Object.defineProperty(a, '3', {value: 4});",
    /長さが固定された配列には要素を追加できません/, "TypeError");
  // 縮小と固定の同時指定は縮小が先
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, 'length', {value: 2, writable: false}); console.log(a.length, a.join(','));",
    ["2 1,2"]);
});

test("Y6 記述子：切詰めの遮断（設定変更できない要素）", async () => {
  await fails(
    "let a = [1,2,3]; Object.defineProperty(a, '2', {configurable: false}); Object.defineProperty(a, 'length', {value: 1});",
    /設定変更できない要素があるため長さを変更できません/, "TypeError");
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, '2', {configurable: false}); a.length = 1; console.log(a.length, a.join(','), Object.hasOwn(a, '1'));",
    ["3 1,2,3 true"]);
  await ok(
    "let a = [1,2,3]; Object.defineProperty(a, '1', {configurable: false}); a.length = 0; console.log(a.length, a.join(','));",
    ["2 1,2"]);
});

test("Y6 記述子：列挙・代入系との相互作用", async () => {
  await ok(
    "let o = {}; Object.defineProperty(o, 'h', {value: 1}); let p = {...o, v: 2}; console.log(Object.keys(p).join(','), JSON.stringify(o), Object.getOwnPropertyNames(o).join(','));",
    ["v {} h"]);
  await ok(
    "let o = {}; Object.defineProperty(o, 'h', {value: 1}); let {h, ...rest} = o; console.log(h, Object.keys(rest).length);",
    ["1 0"]);
  await fails(
    "let t = {}; Object.defineProperty(t, 'x', {value: 1}); Object.assign(t, {x: 2});",
    /読み取り専用プロパティ/, "TypeError");
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); console.log(Reflect.set(o, 'x', 2), o.x, Reflect.deleteProperty(o, 'x'), Object.hasOwn(o, 'x'));",
    ["false 1 false true"]);
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); o.x += 5; console.log(o.x);",
    ["1"]);
  // delete 演算子も設定変更不可を尊重する
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 1}); console.log(delete o.x, Object.hasOwn(o, 'x'));",
    ["false true"]);
});

test("Y6 記述子：表示にモデル内部マーカーを出さない", async () => {
  await ok("let o = {a: 1}; Object.freeze(o); console.log(o);", ['{\n  "a": 1\n}']);
  await ok(
    "let o = {}; Object.defineProperty(o, 'x', {value: 5}); console.log(o);",
    ['{\n  "x": 5\n}']);
});

test("Y6 Atomics.isLockFree（実 Node 照合表）", async () => {
  await ok(
    "console.log(Atomics.isLockFree(0), Atomics.isLockFree(1), Atomics.isLockFree(2), Atomics.isLockFree(3), Atomics.isLockFree(4), Atomics.isLockFree(5), Atomics.isLockFree(8), Atomics.isLockFree(16), Atomics.isLockFree(-1), Atomics.isLockFree(4.5), Atomics.isLockFree('4'), Atomics.isLockFree(), Atomics.isLockFree(null));",
    ["false true true false true false true false false false true false false"]);
  await fails("console.log(Atomics.isLockFree(10n));", /数値へ変換できません/, "TypeError");
});

test("Y6 Atomics.pause（引数検証と undefined 返し）", async () => {
  await ok(
    "console.log(Atomics.pause(), Atomics.pause(3), Atomics.pause(-1), Atomics.pause(9007199254740992));",
    ["undefined undefined undefined undefined"]);
  await fails("Atomics.pause(1.5);", /undefined または整数でなければなりません/, "TypeError");
  await fails("Atomics.pause('x');", /undefined または整数でなければなりません/, "TypeError");
  await fails("Atomics.pause(null);", /undefined または整数でなければなりません/, "TypeError");
  await fails("Atomics.pause(10n);", /undefined または整数でなければなりません/, "TypeError");
});
