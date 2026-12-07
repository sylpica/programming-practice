import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ100 クラスタA1 PYCORE-01（部分是正）: 演算由来の例外は送出側
// が文字列を渡さないため、except ... as e の束縛が型情報ごと素 UNK
// に落ち、type(e)／isinstance が未確定だった。種別（kind）が既知なら
// 文字列・引数を未知（null）のまま例外値として束縛し、型と
// isinstance を確定させる。str／repr／args は未知のまま安全側
// （未確定表示）に残す＝残差として列挙済み。
// 期待値は実 CPython 3.12.3。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const texts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const isUnkText = (t) => t.includes("実行時に決まる");

test("PYCORE-01: 演算由来例外の type(e).__name__ が確定する", async () => {
  const r = await run("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(type(e).__name__)");
  assert.deepEqual(texts(r), ["ZeroDivisionError"]);
  const r2 = await run("try:\n    'a' + 1\nexcept TypeError as e:\n    print(type(e).__name__)");
  assert.deepEqual(texts(r2), ["TypeError"]);
  const r3 = await run("try:\n    [1][5]\nexcept IndexError as e:\n    print(type(e).__name__)");
  assert.deepEqual(texts(r3), ["IndexError"]);
});

test("PYCORE-01: isinstance が例外階層どおりに確定する", async () => {
  const code = "try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(isinstance(e, ZeroDivisionError), isinstance(e, ArithmeticError), isinstance(e, ValueError))";
  const r = await run(code);
  assert.deepEqual(texts(r), ["True True False"]);
});

test("PYCORE-01 残差: str／repr／args は捏造せず未確定表示のまま", async () => {
  /* バッチ105 A2（G01-PYCORE-01 是正）で残差は解消した：演算由来例外は
   * 送出側が CPython のメッセージ／args を渡すため、str／repr／args が
   * 実物どおり確定する。本テストは旧ピンを新挙動へ更新したもの */
  const r = await run("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(e)");
  assert.deepEqual(texts(r), ["division by zero"]);
  const r2 = await run("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(repr(e))");
  assert.deepEqual(texts(r2), ["ZeroDivisionError('division by zero')"]);
  assert.ok(!texts(r2).some((t) => t.includes("(null)")), JSON.stringify(texts(r2)));
  const r3 = await run("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(e.args)");
  assert.deepEqual(texts(r3), ["('division by zero',)"]);
});

test("対照: メッセージつき raise の束縛は従来どおり", async () => {
  const r = await run("try:\n    raise ValueError('x')\nexcept ValueError as e:\n    print(type(e).__name__, e)");
  assert.deepEqual(texts(r), ["ValueError x"]);
});
