import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 PYCORE-02: 型カテゴリが互いに素な具体リテラル
// 同士の is が未確定に残っていた（実 CPython は全て False）。
// compare の is 判定にリテラルカテゴリ（bool／int／float／complex／
// str／bytes）の互いに素判定を追加。同一カテゴリ内は未確定のまま。
// 期待値は実 CPython 3.12.3。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkText = (t) => t.includes("実行時に決まる");

test("PYCORE-02: 互いに素なリテラル間の is は全て False", async () => {
  const r = await run("print(1 is 'a', True is 1, 1 is 1.0, None is 0)");
  assert.deepEqual(texts(r), ["False False False False"]);
});

test("PYCORE-02: is not は True", async () => {
  const r = await run("print(1 is not 'a', 'x' is not 2.5)");
  assert.deepEqual(texts(r), ["True True"]);
});

test("PYCORE-02: bytes と str も互いに素", async () => {
  const r = await run("print(b'a' is 'a')");
  assert.deepEqual(texts(r), ["False"]);
});

test("未確定→誤値チェック: 同一カテゴリのリテラル is は未確定のまま", async () => {
  const r = await run("print(1 is 1)");
  assert.ok(texts(r).every(isUnkText), JSON.stringify(texts(r)));
  const r2 = await run("print(2.0 is 2.0)");
  assert.ok(texts(r2).every(isUnkText), JSON.stringify(texts(r2)));
});

test("対照: 同一オブジェクトの is は True のまま", async () => {
  const r = await run("x=[1]\nprint(x is x)");
  assert.deepEqual(texts(r), ["True"]);
  const r2 = await run("print(True is True)");
  assert.deepEqual(texts(r2), ["True"]);
});
