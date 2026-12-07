import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ78 pytype レーンの回帰テスト
// （PYENGINE-TYPE F3-01：バッチ77 が新設した collections.abc.Callable
// 添字検証が、実 CPython が受理する先頭形3種を虚偽 TypeError で拒否
// していた宣言範囲内の回帰の是正）。期待値はすべて実 CPython 3.12.3
// の定義分離実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const TE = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";

test("F3-01(1): abc.Callable の空タプル先頭形 Callable[(), int] を受理しリスト形へ正規化する", async () => {
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(), int]))"), "collections.abc.Callable[[], int]");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[(), int].__args__)"), "(<class 'int'>,)");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[(), int] == collections.abc.Callable[[], int])"), "True");
});

test("F3-01(2): abc.Callable のタプル先頭形 Callable[(int, str), int] を受理しリスト形へ正規化する", async () => {
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(int, str), int]))"), "collections.abc.Callable[[int, str], int]");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[(int, str), int].__args__)"), "(<class 'int'>, <class 'str'>, <class 'int'>)");
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(int,), int]))"), "collections.abc.Callable[[int], int]");
  assert.equal(await out1("import collections.abc\nprint(collections.abc.Callable[(int, str), int] == collections.abc.Callable[[int, str], int])"), "True");
  // 変数経由のタプル値・from import 形も同型（実物実測）
  assert.equal(await out1("import collections.abc\nt = (int, str)\nprint(repr(collections.abc.Callable[t, int]))"), "collections.abc.Callable[[int, str], int]");
  assert.equal(await out1("from collections.abc import Callable\nprint(repr(Callable[(int, str), int]))"), "collections.abc.Callable[[int, str], int]");
  // タプル要素の妥当性は実物も検証しない（非型要素でも受理）
  assert.equal(await out1("import collections.abc\nprint(repr(collections.abc.Callable[(5, str), int]), collections.abc.Callable[(5, str), int].__args__)"), "collections.abc.Callable[[5, str], int] (5, <class 'str'>, <class 'int'>)");
  assert.equal(await out1("import collections.abc, typing\nprint(typing.get_args(collections.abc.Callable[(int, str), int]))"), "([<class 'int'>, <class 'str'>], <class 'int'>)");
});

test("F3-01(3): abc.Callable の Concatenate 先頭形を受理する（エラー文面の自己矛盾の解消）", async () => {
  const pre = "import collections.abc\nfrom typing import Concatenate, ParamSpec\nP = ParamSpec('P')\n";
  assert.equal(await out1(pre + "print(repr(collections.abc.Callable[Concatenate[int, P], int]))"), "collections.abc.Callable[typing.Concatenate[int, ~P], int]");
  assert.equal(await out1(pre + "print(collections.abc.Callable[Concatenate[int, P], int].__args__)"), "(typing.Concatenate[int, ~P], <class 'int'>)");
  // 一般形：ParamSpec 単独形・Ellipsis 末尾形も実物どおり受理
  assert.equal(await out1(pre + "print(repr(collections.abc.Callable[Concatenate[P], int]))"), "collections.abc.Callable[typing.Concatenate[~P], int]");
  assert.equal(await out1(pre + "print(repr(collections.abc.Callable[Concatenate[int, ...], int]))"), "collections.abc.Callable[typing.Concatenate[int, ...], int]");
  // 戻り値に TypeVar を使う形（F3 証跡 C02 と同型）
  assert.equal(await out1("import collections.abc\nfrom typing import Concatenate, ParamSpec, TypeVar\nP = ParamSpec('P')\nT = TypeVar('T')\nprint(repr(collections.abc.Callable[Concatenate[int, P], T]))"), "collections.abc.Callable[typing.Concatenate[int, ~P], ~T]");
});

test("F3-01 保持: バッチ77 F2-02 の拒否側は維持される（実物が拒否する形は引き続き TypeError）", async () => {
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int, str]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[int, str, bytes]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[5, int]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[None, int]")), "TypeError");
  // 単独タプル添字は実物では (int, str) の2要素として解釈され先頭 int で拒否
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[(int, str)]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[()]")), "TypeError");
  assert.equal(await out1("import collections.abc\n" + TE("x = collections.abc.Callable[(int, str), int, bytes]")), "TypeError");
  // Concatenate の末尾が ParamSpec／Ellipsis でない形は実物では構築時に TypeError
  assert.equal(await out1("import collections.abc\nfrom typing import Concatenate, ParamSpec\nP = ParamSpec('P')\n" + TE("x = collections.abc.Callable[Concatenate[int, str], int]")), "TypeError");
  assert.equal(await out1("import collections.abc\nfrom typing import Concatenate, ParamSpec\nP = ParamSpec('P')\n" + TE("x = collections.abc.Callable[Concatenate[int, P, str], int]")), "TypeError");
  assert.equal(await out1("import collections.abc\nfrom typing import Concatenate\n" + TE("x = collections.abc.Callable[Concatenate[int], int]")), "TypeError");
  assert.equal(await out1("import collections.abc\nfrom typing import Concatenate, ParamSpec\nP = ParamSpec('P')\n" + TE("x = collections.abc.Callable[Concatenate[int, P]]")), "TypeError");
  // 保持（対照）：リスト形・Ellipsis 形・ParamSpec 形の正規形は従来どおり
  assert.equal(await out1("import collections.abc\nfrom typing import ParamSpec\nP = ParamSpec('P')\nprint(repr(collections.abc.Callable[[int], str]), repr(collections.abc.Callable[..., int]), repr(collections.abc.Callable[P, int]))"), "collections.abc.Callable[[int], str] collections.abc.Callable[..., int] collections.abc.Callable[~P, int]");
});
