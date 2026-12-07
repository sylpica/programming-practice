import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ88 クラスタA2 LEDGER・表示スカラ化家族の固定テスト。
// 期待値は実 CPython 3.12.3 実測（全世界 True）で確定。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";

test("fix88-a2-disp format_map の値担体", async () => {
  assert.equal(await out1(S + "print('{a}'.format_map({'a': d}) == str(d))"), "True");
  assert.equal(await out1(S + "print('{a!r}'.format_map({'a': d}) == repr(d))"), "True");
});

test("fix88-a2-disp 組み込み format() の担体", async () => {
  assert.equal(await out1(S + "print(format(d) == str(d))"), "True");
  assert.equal(await out1(S + "print(format(d, '') == str(d))"), "True");
});

test("fix88-a2-disp str.format kwargs 経路", async () => {
  assert.equal(await out1(S + "print('{k}'.format(k=d) == str(d))"), "True");
  assert.equal(await out1(S + "print('{k!r}'.format(k=d) == repr(d))"), "True");
  // 相関スカラの kwargs も確定する（従来は未対応停止だった候補の解消）
  assert.equal(await out1(S + "print('{k}'.format(k=x) == str(x))"), "True");
  // 位置引数形は保持
  assert.equal(await out1(S + "print('{}'.format(d) == str(d))"), "True");
});

test("fix88-a2-disp f文字列 × dict リテラル担体／list 内包担体／集合担体変換子", async () => {
  assert.equal(await out1(S + "v = {x: 7}\nprint(f'{v}' == str(v))"), "True");
  assert.equal(await out1(S + "v = {x: 7}\nprint(f'{v!r}' == repr(v))"), "True");
  assert.equal(await out1(S + "v = [w for w in d]\nprint(f'{v}' == str(v))"), "True");
  assert.equal(await out1(S + "print(f'{d!r}' == repr(d))"), "True");
  assert.equal(await out1(S + "print(f'{d!s}' == str(d))"), "True");
});

test("fix88-a2-disp 未確定→誤値化チェック（__cwDicts 系は未確定のまま）", async () => {
  const r = await run(S + "m = {k: k * 10 for k in d}\nprint('{}'.format(m) == str(m))");
  assert.deepEqual(errors(r), []);
  const outs = (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
  assert.ok(outs.every((t) => t !== "False" && t !== "True"), outs.join("|"));
});
