import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ109 adj レーン：
// 項目1 W-FMT-6（消費者台帳で唯一の APP-ERROR）の是正ピン。
// 項目2 RG-1107 H 家族2セル（保持）の現行値ピン。
// 項目4 精度残余の裁定確認（hash 4セル／bisect／to_bytes／Decimal R-6／
//        floor R-1／括弧200）。期待値は全て実 CPython 3.12.3 実走。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => String(e.message || e));
const UNK = "実行時に決まる";

test("fix109-adj W-FMT-6: UNK 要素を含む差集合の % 書式が停止せず未確定へ退避する", async () => {
  const code = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\nprint(f'{d}' == '{}'.format(d), ('%s' % d) == str(d))";
  const r = await run(code);
  assert.deepEqual(errs(r), [], code);
  const o = outs(r);
  assert.equal(o.length, 1, code);
  assert.ok(!o[0].includes("[object Object]"), o[0]);
  assert.ok(o[0].includes(UNK), o[0]); // 第2成分は未確定へ退避（誤値なし）
});

test("fix109-adj W-FMT-6 行列: % 経路 × 担体種 × UNK 位置（全形で停止せず・生オブジェクト文字列化なし）", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\n";
  const cases = [
    pre + "d = {1, 2, 3} - {x}\nprint('%s' % d)", // 集合・要素
    pre + "print('%s' % [x])", // リスト・要素
    pre + "print('%s' % (x, 1))", // タプル・要素
    pre + "print('%s' % {x: 1})", // 辞書・キー
    pre + "print('%s' % {'k': x})", // 辞書・値
    pre + "print('%(k)s' % {'k': {1, 2, 3} - {x}})", // マッピング形・値（集合）
    pre + "print('%s' % frozenset({1, 2, 3} - {x}))", // frozenset・要素
    pre + "print('%s' % [[x]])", // 入れ子リスト・深部要素
  ];
  for (const code of cases) {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    const o = outs(r);
    assert.equal(o.length, 1, code);
    assert.ok(o[0].includes(UNK), code + " -> " + o[0]);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), code);
  }
});

test("fix109-adj W-FMT-6 行列: format 経路 × 担体種 × UNK 位置（従来どおり未確定・停止なし）", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\n";
  const cases = [
    pre + "d = {1, 2, 3} - {x}\nprint('{}'.format(d))",
    pre + "print('{}'.format([x]))",
    pre + "print('{}'.format((x, 1)))",
    pre + "print('{}'.format({x: 1}))",
    pre + "print('{}'.format({'k': x}))",
    pre + "print('{!r}'.format({1, 2, 3} - {x}))",
  ];
  for (const code of cases) {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    const o = outs(r);
    assert.equal(o.length, 1, code);
    assert.ok(o[0].includes(UNK), code + " -> " + o[0]);
    assert.ok(!JSON.stringify(r).includes("[object Object]"), code);
  }
});

test("fix109-adj W-FMT-6 境界: 完全に確定した引数の % 書式は従来どおり未対応で停止する（fix96-a2 ピン不変）", async () => {
  for (const code of ["print('%d' % 5)", "print('%s' % {1, 2})", "print('%d' % (2**64))"]) {
    const r = await run(code);
    assert.ok(errs(r).some((e) => e.includes("未対応")), code + " -> " + errs(r).join());
  }
});

test("fix109-adj RG-1107 H 家族2セル（保持）: 値は実 CPython 一致・__hash__ 非計数の現行値を固定", async () => {
  const head = "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n    def __hash__(self):\n        C.n += 1\n        return 42\n    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n    def __repr__(self):\n        return 'C' + str(self.v)\nfrom collections import OrderedDict, UserDict, ChainMap, Counter, defaultdict\nfrom types import MappingProxyType\ndef SV(s): return sorted(x.v for x in s)\ndef KV(d): return sorted((k.v, v) for k, v in d.items())\nk = C(1)\nd = {k: 5}\nC.n = 0\nC.e = 0\n";
  // 実 CPython 3.12.3 は (1, 0, 5) / (1, 0, True)。アプリは identity-hit で
  // __hash__ を計数しない保持裁定（INTEGRATION-77）のため (0, 0, ...) を固定。
  assert.deepEqual(outs(await run(head + "r = d.get(k)\nprint(C.n, C.e, r)")), ["0 0 5"]);
  assert.deepEqual(outs(await run(head + "r = k in d\nprint(C.n, C.e, r)")), ["0 0 True"]);
});

test("fix109-adj hash 精度4セル: 安全整数域外の正確ハッシュは未確定（誤値なし）・境界は正確値", async () => {
  const unkCases = [
    "print(hash(2**61 - 2))", // BH-R02（実 2305843009213693950）
    "print(hash(2**61 - 3))", // BH-B01（実 2305843009213693949）
    "print(hash((2**61 - 1,)))", // BH-B06（実 -8753497827991233192）
    "class A:\n    def __hash__(self):\n        return 2**61 - 1\nprint(hash(A()))", // BH-U03（実 2305843009213693951）
    "print(hash(2**53 + 1))", // 境界 2^53+1（実 9007199254740993）
  ];
  for (const code of unkCases) {
    const r = await run(code);
    assert.deepEqual(errs(r), [], code);
    assert.ok(outs(r)[0].includes(UNK), code + " -> " + outs(r)[0]);
  }
  const exactCases = [
    ["print(hash(2**53 - 1))", "9007199254740991"],
    ["print(hash(2**61 - 1))", "0"],
    ["print(hash(2**61))", "1"],
    ["print(hash(2**64 - 1))", "7"],
    ["print(hash(2**64 + 1))", "9"],
    ["print(hash(-(2**61)))", "-2"],
    ["print(hash(-(2**61) - 1))", "-2"],
  ];
  for (const [code, want] of exactCases) assert.deepEqual(outs(await run(code)), [want], code);
});

test("fix109-adj bisect lo/hi 巨大整数: 正確値・IndexError・OverflowError が実 CPython と一致（無限ループなし）", async () => {
  const exact = [
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 2**53 + 1))", "9007199254740993"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 2**62))", "4611686018427387904"],
    ["import bisect\nprint(bisect.bisect_right([1,2,3], 2, 0, 3))", "2"],
  ];
  for (const [code, want] of exact) assert.deepEqual(outs(await run(code)), [want], code);
  const errCases = [
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 100))", "IndexError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**53 + 1))", "IndexError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**61))", "IndexError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**63 - 1))", "IndexError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**63))", "OverflowError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**64))", "OverflowError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, -(2**64)))", "OverflowError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, 0, 2**100))", "OverflowError"],
    ["import bisect\na = [1,2,3]\nbisect.insort(a, 4, 0, 2**64)\nprint(a)", "OverflowError"],
    ["import bisect\nprint(bisect.bisect_left([1,2,3], 2, -1))", "ValueError"],
  ];
  for (const [code, kind] of errCases) {
    const r = await run(code);
    assert.ok(errs(r).some((e) => e.startsWith(kind)), code + " -> " + errs(r).join());
  }
  const ins = await run("import bisect\na = [1,2,3]\nbisect.insort(a, 4, 0, 3)\nprint(a)");
  assert.deepEqual(outs(ins), ["[1, 2, 3, 4]"]);
  const insErr = await run("import bisect\na = [1,2,3]\nbisect.insort(a, 4, 0, 100)\nprint(a)");
  assert.ok(errs(insErr).some((e) => e.startsWith("IndexError")), errs(insErr).join());
});

test("fix109-adj A2観測(3) to_bytes: キーワード形は実一致・位置引数の過剰受理は結果が正しい形で保持", async () => {
  assert.deepEqual(outs(await run("print((255).to_bytes(2, 'big', signed=True))")), ["b'\\x00\\xff'"]);
  // 実 CPython は TypeError（signed はキーワード専用）。アプリは過剰受理するが
  // 返すバイト列は正しい（精度残余として保持裁定済み・fref1）。
  assert.deepEqual(outs(await run("print((255).to_bytes(2, 'big', True))")), ["b'\\x00\\xff'"]);
  assert.deepEqual(outs(await run("print((-255).to_bytes(2, 'big', True))")), ["b'\\xff\\x01'"]);
  const r = await run("print((-1).to_bytes(2, 'big'))");
  assert.ok(errs(r).some((e) => e.startsWith("OverflowError")), errs(r).join());
});

test("fix109-adj R-6/R-1 解消確認: Decimal int 経由 as_integer_ratio と math.floor/ceil 巨大 int が正確値", async () => {
  const cases = [
    ["from decimal import Decimal\nprint(Decimal(2**53 + 1).as_integer_ratio())", "(9007199254740993, 1)"],
    ["from decimal import Decimal\nprint(Decimal(10**20).as_integer_ratio())", "(100000000000000000000, 1)"],
    ["from decimal import Decimal\nprint(Decimal(-(2**53) - 1).as_integer_ratio())", "(-9007199254740993, 1)"],
    ["import math\nprint(math.floor(2**53))", "9007199254740992"],
    ["import math\nprint(math.floor(2**64 + 1))", "18446744073709551617"],
    ["import math\nprint(math.ceil(-(2**60)))", "-1152921504606846976"],
  ];
  for (const [code, want] of cases) assert.deepEqual(outs(await run(code)), [want], code);
});

test("fix109-adj cexec精度残余3: Python 括弧200は名指し停止（実 CPython も SyntaxError で停止）", async () => {
  const code = "print(" + "(".repeat(200) + "1" + ")".repeat(200) + ")";
  const r = await run(code);
  assert.ok(errs(r).some((e) => e.includes("入れ子が深すぎて")), errs(r).join());
  const ok = await run("print(" + "(".repeat(60) + "1" + ")".repeat(60) + ")");
  assert.deepEqual(outs(ok), ["1"]);
});
