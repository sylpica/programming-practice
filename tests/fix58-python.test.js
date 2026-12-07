import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ58 Pythonレーンの回帰テスト（第14試行 PYREF-B-R15-01/02/04〜09/11/12、
// PYREF-A-R15-01、PYENGINE-R15-01〜06、UC-R15-01、行列洗い直しの eq 同根残存）。
// 期待値はすべて実 CPython 3.12.3（/usr/bin/python3）の実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code, kind) => {
  const r = await run(code);
  const es = errors(r);
  assert.ok(es.length > 0, "must stop: " + code);
  assert.match(es[0].message, new RegExp("^" + kind + "："), es[0].message);
};

test("R15-04/05/09 Iso分: IsoCalendarDate の tuple 表面", async () => {
  const pre = "import datetime\np = datetime.date(2024, 1, 2).isocalendar()\n";
  assert.equal(await out1(pre + "print(p, type(p), len(p), list(p))"), "datetime.IsoCalendarDate(year=2024, week=1, weekday=2) <class 'datetime.IsoCalendarDate'> 3 [2024, 1, 2]");
  assert.equal(await out1(pre + "print(p.count(2024), p.index(2), 2024 in p, 9 in p)"), "1 2 True False");
  assert.equal(await out1(pre + "print(p + (9,), p * 2, list(reversed(p)))"), "(2024, 1, 2, 9) (2024, 1, 2, 2024, 1, 2) [2, 1, 2024]");
  assert.equal(await out1(pre + "print(p == (2024, 1, 2), p == [2024, 1, 2], p < (2024, 1, 3), p >= (2024, 1, 2))"), "True False True True");
  assert.equal(await out1(pre + "print(p[True], isinstance(p, tuple))"), "1 True");
  await errKind(pre + "p.count()", "TypeError");
  await errKind(pre + "p.index(99)", "ValueError");
  // namedtuple ではない（実物どおり _fields は無い）
  await errKind(pre + "print(p._fields)", "AttributeError");
});

test("R15-06/07/08/09 LR分: LinearRegression の tuple 表面と直接構築", async () => {
  const pre = "import statistics\np = statistics.linear_regression([1, 2, 3], [2, 4, 6])\n";
  assert.equal(await out1(pre + "print(p, p.count(2.0), p.index(0.0), 2.0 in p)"), "LinearRegression(slope=2.0, intercept=0.0) 1 1 True");
  assert.equal(await out1(pre + "print(p._fields, p._field_defaults, p._asdict(), p._replace(slope=1.5))"), "('slope', 'intercept') {} {'slope': 2.0, 'intercept': 0.0} LinearRegression(slope=1.5, intercept=0.0)");
  assert.equal(await out1(pre + "print(statistics.LinearRegression._make((3.0, 1.0)), p + (9,), list(reversed(p)))"), "LinearRegression(slope=3.0, intercept=1.0) (2.0, 0.0, 9) [0.0, 2.0]");
  assert.equal(await out1(pre + "print(p == (2.0, 0.0), p == [2.0, 0.0], p < (2.0, 1.0))"), "True False True");
  // 直接構築は int を int のまま保持する（実物どおり）
  assert.equal(await out1("import statistics\nprint(statistics.LinearRegression(2, 0), statistics.LinearRegression(slope=2, intercept=0))"), "LinearRegression(slope=2, intercept=0) LinearRegression(slope=2, intercept=0)");
  await errKind("import statistics\nstatistics.LinearRegression(1)", "TypeError");
});

test("PYENGINE-R15-02: difflib.Match が全経路で返る", async () => {
  assert.equal(await out1("import difflib\nprint(difflib.SequenceMatcher(None, 'abcd', 'bcde').find_longest_match())"), "Match(a=1, b=0, size=3)");
  assert.equal(await out1("import difflib\nprint(difflib.SequenceMatcher(None, 'abcd', 'bcde').get_matching_blocks())"), "[Match(a=1, b=0, size=3), Match(a=4, b=4, size=0)]");
  assert.equal(await out1("import difflib\nm = difflib.Match(1, 2, 3)\nprint(m, type(m), m._fields, m._field_defaults, m.count(2), m == (1, 2, 3), m == [1, 2, 3])"), "Match(a=1, b=2, size=3) <class 'difflib.Match'> ('a', 'b', 'size') {} 1 True False");
});

test("R15-01/02: _field_defaults の横断是正（urllib 6種・DecimalTuple・inspect 2種）", async () => {
  assert.equal(await out1("from urllib.parse import urlsplit, urlparse, urldefrag\nprint(type(urlsplit('https://e.com/'))._field_defaults, type(urlparse('https://e.com/'))._field_defaults, type(urldefrag('https://e.com/#f'))._field_defaults)"), "{} {} {}");
  assert.equal(await out1("from urllib.parse import urlsplit, urlparse, urldefrag\nprint(type(urlsplit(b'https://e.com/'))._field_defaults, type(urlparse(b'https://e.com/'))._field_defaults, type(urldefrag(b'https://e.com/#f'))._field_defaults)"), "{} {} {}");
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('2.5').as_tuple()\nprint(type(t)._field_defaults, t.sign, t.digits, t.exponent)"), "{} 0 (2, 5) -1");
  assert.equal(await out1("from inspect import FullArgSpec, ArgInfo\nprint(FullArgSpec._field_defaults, ArgInfo._field_defaults)"), "{} {}");
});

test("PYREF-B-R15-11/PYREF-A-R15-01: as_tuple は名前付きタプル（文面是正と対）", async () => {
  assert.equal(await out1("from decimal import Decimal\nt = Decimal('-3.14').as_tuple()\nprint(t, t.sign, t == (1, (3, 1, 4), -2), t == [1, (3, 1, 4), -2])"), "DecimalTuple(sign=1, digits=(3, 1, 4), exponent=-2) 1 True False");
});

test("PYENGINE-R15-06: posix 接頭辞と os.times_result の実型", async () => {
  assert.equal(await out1("import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t, type(t), type(t).__module__)"), "posix.times_result(user=1, system=2, children_user=3, children_system=4, elapsed=5) <class 'posix.times_result'> posix");
  assert.equal(await out1("import os\nprint(os.times_result, os.uname_result, os.sched_param, os.stat_result)"), "<class 'posix.times_result'> <class 'posix.uname_result'> <class 'posix.sched_param'> <class 'os.stat_result'>");
  assert.equal(await out1("import os\nprint(os.times_result((1, 2, 3, 4, 5)) == [1, 2, 3, 4, 5])"), "False");
});

test("PYENGINE-R15-05: sys.flags の構造と値非依存エラー", async () => {
  assert.equal(await out1("import sys\nf = sys.flags\nprint(type(f), len(f), type(f).n_fields, type(f).n_sequence_fields, type(f).n_unnamed_fields, isinstance(f, tuple))"), "<class 'sys.flags'> 18 18 18 0 True");
  assert.equal(await out1("import sys\nprint(sys.flags.count(424242), sys.flags == list(sys.flags))"), "0 False");
  await errKind("import sys\nsys.flags.count()", "TypeError");
  await errKind("import sys\nsys.flags.index(424242)", "ValueError");
  await errKind("import sys\nprint(sys.flags._fields)", "AttributeError");
});

test("PYENGINE-R15-03: サブクラス可能な型の巻き戻し（class 文・type() 形）", async () => {
  assert.equal(await out1("class P(property): pass\nclass C(classmethod): pass\nclass S(staticmethod): pass\nclass U(super): pass\nclass E(enumerate): pass\nclass Z(zip): pass\nclass R(reversed): pass\nclass M(map): pass\nclass F(filter): pass\nprint(P, C, S, U, E, Z, R, M, F)"), "<class '__main__.P'> <class '__main__.C'> <class '__main__.S'> <class '__main__.U'> <class '__main__.E'> <class '__main__.Z'> <class '__main__.R'> <class '__main__.M'> <class '__main__.F'>");
  assert.equal(await out1("from urllib.parse import SplitResult\nclass Q(SplitResult): pass\nprint(Q)"), "<class '__main__.Q'>");
  assert.equal(await out1("E = type('E', (enumerate,), {})\nprint(E)"), "<class '__main__.E'>");
  // 禁止側の境界は維持（実物でも不可のもの）
  for (const t of ["bool", "range", "slice", "memoryview"]) {
    await errKind("class X(" + t + "): pass", "TypeError");
  }
});

test("PYENGINE-R15-04: 動的基底・structseq 基底の禁止", async () => {
  assert.equal(await out1("try:\n    class X(type({}.keys())): pass\n    print('defined')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  await errKind("class X(type(iter([]))): pass", "TypeError");
  await errKind("X = type('X', (type(iter({}.values())),), {})", "TypeError");
  await errKind("import sys\nclass X(type(sys.flags)): pass", "TypeError");
  await errKind("import sys\nclass X(sys.version_info): pass", "TypeError");
  await errKind("import os\nclass X(os.stat_result): pass", "TypeError");
  await errKind("import time\nclass X(time.struct_time): pass", "TypeError");
});

test("PYENGINE-R15-06: ユーザー namedtuple のモジュール表示", async () => {
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x'])\nprint(P, P(1))"), "<class '__main__.P'> P(x=1)");
  assert.equal(await out1("import typing\nclass P(typing.NamedTuple):\n    x: int\nprint(P)"), "<class '__main__.P'>");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x'])\nclass Q(P): pass\nprint(Q)"), "<class '__main__.Q'>");
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x'], module='mymod')\nprint(P)"), "<class 'mymod.P'>");
});

test("UC-R15-01: ネイティブサブクラスの特殊メソッド上書きが効く", async () => {
  assert.equal(await out1("class L(list):\n    def __repr__(self):\n        return 'CUSTOM'\nprint(L([1, 2]), str(L([1, 2])), [L([1, 2])])"), "CUSTOM CUSTOM [CUSTOM]");
  assert.equal(await out1("class L(list):\n    def __len__(self):\n        return 99\nprint(len(L([1, 2])))"), "99");
  assert.equal(await out1("class L(list):\n    def __bool__(self):\n        return False\nprint(bool(L([1])))"), "False");
  assert.equal(await out1("class D(dict):\n    def __str__(self):\n        return 'S'\nprint(str(D()), repr(D()))"), "S {}");
});

test("行列洗い直し: tuple 家族の eq は list と等しくならない（同根残存の是正）", async () => {
  assert.equal(await out1("import sys\nprint(sys.version_info == list(sys.version_info), sys.float_info == list(sys.float_info), sys.hash_info == list(sys.hash_info))"), "False False False");
  assert.equal(await out1("import os, time\nprint(os.stat_result((1, 2, 3, 4, 5, 6, 7, 8, 9, 10)) == [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], time.struct_time((2024, 1, 2, 3, 4, 5, 0, 2, -1)) == [2024, 1, 2, 3, 4, 5, 0, 2, -1])"), "False False");
  assert.equal(await out1("import sys\nh = sys.hash_info\nprint(type(h), len(h), type(h).n_fields, h.count(64), h.algorithm)"), "<class 'sys.hash_info'> 9 9 2 siphash13");
});

test("R15-12残件: re.error が例外として捕捉できる", async () => {
  assert.equal(await out1("import re\ntry:\n    re.compile('(')\nexcept re.error as e:\n    print(e.msg)"), "missing ), unterminated subpattern");
});
