import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ109 PYCORE-01（RG-1522 残余）：e.args 未接続17形＋値相違1形
// （mod-zero）の是正を固定する。期待値は全て実 CPython 3.12.3 の
// 実走出力（print(e.args) 等）と逐語突合済み（fix109 eargs 証跡）。
// 接続一致だった16形（dict KeyError 群・int/float 解析・raise 形等）も
// 回帰ピンとして併記する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const single = async (code, expect) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code + "\n" + JSON.stringify(r));
  assert.deepEqual(outTexts(r), [expect], code);
};
const argsOf = (body, exc) =>
  `try:\n    ${body.replace(/\n/g, "\n    ")}\nexcept ${exc} as e:\n    print(e.args)`;

// ---- 未接続17形 ----
const UNCONNECTED = [
  ["[1].pop(5)", "IndexError", "('pop index out of range',)"],
  ["[].pop()", "IndexError", "('pop from empty list',)"],
  ["[1].remove(9)", "ValueError", "('list.remove(x): x not in list',)"],
  ["'a'+1", "TypeError", "('can only concatenate str (not \"int\") to str',)"],
  ["1+'a'", "TypeError", "(\"unsupported operand type(s) for +: 'int' and 'str'\",)"],
  ["len(1)", "TypeError", "(\"object of type 'int' has no len()\",)"],
  ["undefined_name_xyz", "NameError", "(\"name 'undefined_name_xyz' is not defined\",)"],
  ["(1).nonexistent_attr_xyz", "AttributeError", "(\"'int' object has no attribute 'nonexistent_attr_xyz'\",)"],
  ["a,b=[1,2,3]", "ValueError", "('too many values to unpack (expected 2)',)"],
  ["a,b,c=[1]", "ValueError", "('not enough values to unpack (expected 3, got 1)',)"],
  ["next(iter([]))", "StopIteration", "()"],
  ["import math\nmath.sqrt(-1)", "ValueError", "('math domain error',)"],
  ["bytes([300])", "ValueError", "('bytes must be in range(0, 256)',)"],
  ["(1)()", "TypeError", "(\"'int' object is not callable\",)"],
  ["(1)[0]", "TypeError", "(\"'int' object is not subscriptable\",)"],
  ["len()", "TypeError", "('len() takes exactly one argument (0 given)',)"],
  ["'a'*'b'", "TypeError", "(\"can't multiply sequence by non-int of type 'str'\",)"],
];
for (const [body, exc, expect] of UNCONNECTED) {
  test(`fix109 eargs 未接続是正: ${body.split("\n").pop()}`, async () => {
    await single(argsOf(body, exc), expect);
  });
}

// ---- 値相違1形＋ゼロ除算ファミリー ----
const ZDIV = [
  ["1%0", "('integer modulo by zero',)"],
  ["1//0", "('integer division or modulo by zero',)"],
  ["1/0", "('division by zero',)"],
  ["True%0", "('integer modulo by zero',)"],
  ["1.0%0", "('float modulo',)"],
  ["1.0//0", "('float floor division by zero',)"],
  ["1%0.0", "('float modulo',)"],
  ["divmod(1,0)", "('integer division or modulo by zero',)"],
  ["divmod(1.0,0)", "('float divmod()',)"],
  ["(10**30)%0", "('integer modulo by zero',)"],
  ["(10**30)//0", "('integer division or modulo by zero',)"],
  ["0**-1", "('0.0 cannot be raised to a negative power',)"],
  ["(1j)/0", "('complex division by zero',)"],
];
for (const [body, expect] of ZDIV) {
  test(`fix109 eargs ゼロ除算: ${body}`, async () => {
    await single(argsOf(body, "ZeroDivisionError"), expect);
  });
}

// ---- 接続一致16形の回帰ピン（抜粋） ----
const KEEP = [
  ["d={}\nd['x']", "KeyError", "('x',)"],
  ["s={1}\ns.remove(9)", "KeyError", "(9,)"],
  ["[1,2][5]", "IndexError", "('list index out of range',)"],
  ["int('x')", "ValueError", "(\"invalid literal for int() with base 10: 'x'\",)"],
  ["raise ValueError('msg', 42)", "ValueError", "('msg', 42)"],
];
for (const [body, exc, expect] of KEEP) {
  test(`fix109 eargs 既存接続の保持: ${body.split("\n").pop()}`, async () => {
    await single(argsOf(body, exc), expect);
  });
}

// ---- 捕捉表面の直積（str／len／要素／等値） ----
test("fix109 eargs str(e) は CPython 文言と一致する（mod-zero）", async () => {
  await single("try:\n    1%0\nexcept ZeroDivisionError as e:\n    print(str(e))", "integer modulo by zero");
  await single("try:\n    [1].pop(5)\nexcept IndexError as e:\n    print(str(e))", "pop index out of range");
  await single("try:\n    set().pop()\nexcept KeyError as e:\n    print(str(e))", "'pop from an empty set'");
});
test("fix109 eargs len／要素アクセス／等値比較", async () => {
  await single("try:\n    'a'+1\nexcept TypeError as e:\n    print(len(e.args))", "1");
  await single("try:\n    'a'+1\nexcept TypeError as e:\n    print(e.args[0])", "can only concatenate str (not \"int\") to str");
  await single("try:\n    next(iter([]))\nexcept StopIteration as e:\n    print(len(e.args))", "0");
  await single("try:\n    1%0\nexcept ZeroDivisionError as e:\n    print(e.args == ('integer modulo by zero',))", "True");
  await single("try:\n    undefined_name_xyz\nexcept NameError as e:\n    print(e.args == (\"name 'undefined_name_xyz' is not defined\",))", "True");
});

// ---- 追加接続形（棚卸しで逐語確認できたもの） ----
const EXTRA = [
  ["bytearray([300])", "ValueError", "('byte must be in range(0, 256)',)"],
  ["bytes(-1)", "ValueError", "('negative count',)"],
  ["bytes(['a'])", "TypeError", "(\"'str' object cannot be interpreted as an integer\",)"],
  ["[1].index(9)", "ValueError", "('9 is not in list',)"],
  ["(1,).index(9)", "ValueError", "('tuple.index(x): x not in tuple',)"],
  ["'abc'.index('z')", "ValueError", "('substring not found',)"],
  ["set().pop()", "KeyError", "('pop from an empty set',)"],
  ["del undefined_name_xyz", "NameError", "(\"name 'undefined_name_xyz' is not defined\",)"],
  ["None.xyz_attr", "AttributeError", "(\"'NoneType' object has no attribute 'xyz_attr'\",)"],
  ["None[0]", "TypeError", "(\"'NoneType' object is not subscriptable\",)"],
  ["a,*b,c=[]", "ValueError", "('not enough values to unpack (expected at least 2, got 0)',)"],
  ["import math\nmath.comb(-1,0)", "ValueError", "('n must be a non-negative integer',)"],
  ["import math\nmath.comb(5,-1)", "ValueError", "('k must be a non-negative integer',)"],
  ["import math\nmath.perm(-1)", "ValueError", "('factorial() not defined for negative values',)"],
  ["import math\nmath.perm(5,-1)", "ValueError", "('k must be a non-negative integer',)"],
  ["import math\nmath.pow(0,-1)", "ValueError", "('math domain error',)"],
  ["import math\nmath.exp(1000)", "OverflowError", "('math range error',)"],
  ["from fractions import Fraction\nFraction(1,0)", "ZeroDivisionError", "('Fraction(1, 0)',)"],
  ["from fractions import Fraction\nFraction(1,2)%Fraction(0)", "ZeroDivisionError", "('integer modulo by zero',)"],
  ["def f():\n    print(local_xyz)\n    local_xyz=1\nf()", "UnboundLocalError", "(\"cannot access local variable 'local_xyz' where it is not associated with a value\",)"],
];
for (const [body, exc, expect] of EXTRA) {
  test(`fix109 eargs 追加接続: ${body.split("\n").pop()}`, async () => {
    await single(argsOf(body, exc), expect);
  });
}
