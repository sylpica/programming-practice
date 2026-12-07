import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ105 クラスタA2 家族1: G01-PYCORE-01（演算由来例外のメッセージ／
// args／__context__）＋ G01-PYI2-08（traceback.format_exc）。
// 期待値は実 CPython 3.12.3 実走の文言。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const single = async (code, expect) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code);
  assert.deepEqual(outTexts(r), [expect], code);
};

test("fix105-a2 PYCORE-01 演算由来例外の str が CPython 文言になる", async () => {
  await single("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(type(e).__name__, e)", "ZeroDivisionError division by zero");
  await single("try:\n    1//0\nexcept ZeroDivisionError as e:\n    print(e)", "integer division or modulo by zero");
  await single("try:\n    1.5 % 0\nexcept ZeroDivisionError as e:\n    print(e)", "float modulo");
  await single("try:\n    1.0 / 0\nexcept ZeroDivisionError as e:\n    print(e)", "float division by zero");
  await single("try:\n    [][0]\nexcept IndexError as e:\n    print(type(e).__name__, e)", "IndexError list index out of range");
  await single("try:\n    (1, 2)[5]\nexcept IndexError as e:\n    print(e)", "tuple index out of range");
  await single("try:\n    'ab'[5]\nexcept IndexError as e:\n    print(e)", "string index out of range");
  await single("try:\n    int('x')\nexcept ValueError as e:\n    print(e)", "invalid literal for int() with base 10: 'x'");
  await single("try:\n    float('x')\nexcept ValueError as e:\n    print(e)", "could not convert string to float: 'x'");
  await single("try:\n    {}['k']\nexcept KeyError as e:\n    print(e)", "'k'");
});

test("fix105-a2 PYCORE-01 e.args が実引数タプルになる", async () => {
  await single("try:\n    1/0\nexcept ZeroDivisionError as e:\n    print(e.args)", "('division by zero',)");
  await single("try:\n    int('x')\nexcept ValueError as e:\n    print(e.args)", "(\"invalid literal for int() with base 10: 'x'\",)");
});

test("fix105-a2 PYCORE-01 __context__ が文脈例外を返す", async () => {
  await single("try:\n    try:\n        1/0\n    except ZeroDivisionError:\n        int('x')\nexcept ValueError as e:\n    print(type(e.__context__).__name__, e.__context__)", "ZeroDivisionError division by zero");
  await single("try:\n    int('x')\nexcept ValueError as e:\n    print(e.__context__)", "None");
});

test("fix105-a2 PYI2-08 traceback.format_exc の最終行が決定的になる", async () => {
  const r = await run("import traceback\ntry:\n    1/0\nexcept ZeroDivisionError:\n    print(traceback.format_exc())");
  const texts = outTexts(r);
  assert.ok(texts.some((t) => t === "ZeroDivisionError: division by zero"), JSON.stringify(texts));
  assert.ok(texts.some((t) => t === "Traceback (most recent call last):"), JSON.stringify(texts));
  const r2 = await run("import traceback\nprint(traceback.format_exc())");
  assert.deepEqual(outTexts(r2), ["NoneType: None", ""]);
});
