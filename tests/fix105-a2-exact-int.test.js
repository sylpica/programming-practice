import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ105 クラスタA2 家族2：G01-N3（正確な巨大整数）＋
// G01-N2（決定論的値の未知化）。期待値は実 CPython 3.12.3 実走。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allText = (r) => JSON.stringify(r);
const single = async (code, expect) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code + "\n" + allText(r));
  assert.deepEqual(outTexts(r), Array.isArray(expect) ? expect : [expect], code);
};

test("fix105-a2 N3 factorial(20) は正確な値そのもの", async () => {
  await single("import math\nprint(math.factorial(20))", "2432902008176640000");
});

test("fix105-a2 N3 isqrt(10**30) は正確な値そのもの", async () => {
  await single("import math\nprint(math.isqrt(10**30))", "1000000000000000");
});

test("fix105-a2 N3 2**100 と巨大整数リテラルが正確", async () => {
  await single("print(2**100)\nprint(1267650600228229401496703205376)", [
    "1267650600228229401496703205376",
    "1267650600228229401496703205376",
  ]);
});

test("fix105-a2 N3 正確整数の演算・比較・単項・dict キー・int(str)", async () => {
  const code = [
    "a = 2**100",
    "print(a + 1)",
    "print(a > 2**99)",
    "print(a == 1267650600228229401496703205376)",
    "print(-a)",
    "print(a // 2**50)",
    "d = {a: 'big'}",
    "print(d[2**100])",
    "print(int('123456789012345678901234567890') + 1)",
  ].join("\n");
  await single(code, [
    "1267650600228229401496703205377",
    "True",
    "True",
    "-1267650600228229401496703205376",
    "1125899906842624",
    "big",
    "123456789012345678901234567891",
  ]);
});

test("fix105-a2 N3 説明文が値の位置に出ない", async () => {
  const r = await run("import math\nprint(math.factorial(25))");
  assert.deepEqual(outTexts(r), ["15511210043330985984000000"]);
  assert.ok(!allText(r).includes("とても大きな整数"), allText(r));
});

test("fix105-a2 N2 sys.maxsize の比較と表示が確定する", async () => {
  await single("import sys\nprint(sys.maxsize > 2**32)\nprint(sys.maxsize)", ["True", "9223372036854775807"]);
});

test("fix105-a2 N2 secrets の決定的側面（長さ・候補所属）", async () => {
  await single("import secrets\nprint(len(secrets.token_hex(4)))\nprint(secrets.choice([10, 20, 30]) in (10, 20, 30))", ["8", "True"]);
});

test("fix105-a2 N2 weakref.ref のデリファレンスは対象そのもの", async () => {
  await single("import weakref\nclass A:\n    pass\na = A()\nprint(weakref.ref(a)() is a)", "True");
});

test("fix105-a2 N2 localtime(0) の年は候補集合で確定する", async () => {
  await single("import time\nprint(time.localtime(0)[0] in (1969, 1970))", "True");
});

test("fix105-a2 N2 get_type_hints は注釈辞書そのものを返す", async () => {
  await single(
    "import typing\ndef f(a: int, b: str) -> bool:\n    return True\nprint(typing.get_type_hints(f))",
    "{'a': <class 'int'>, 'b': <class 'str'>, 'return': <class 'bool'>}",
  );
});
