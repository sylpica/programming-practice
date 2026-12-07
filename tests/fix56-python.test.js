import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ56 Python系レーンの回帰テスト（第12試行 PYENGINE R13-01〜03、
// PYREF-B R13-01〜08、difflib.Match の決着）。期待値はすべて実 CPython
// 3.12.3（/usr/bin/python3）の実走で裏付けた。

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

test("PYENGINE-R13-01: set／frozenset／bytearray サブクラスの表示は実クラス名", async () => {
  assert.equal(await out1("class BA(bytearray): pass\nprint(BA(b'ab'))"), "BA(b'ab')");
  assert.equal(await out1("class BA(bytearray): pass\nprint(BA(), [BA(b'ab')])"), "BA(b'') [BA(b'ab')]");
  assert.equal(await out1("class BA(bytearray): pass\nb = BA()\nb.append(65)\nprint(b)"), "BA(b'A')");
  assert.equal(await out1("class E(set): pass\nprint(E({1, 2}), E())"), "E({1, 2}) E()");
  assert.equal(await out1("class E(set): pass\nprint([E({1})], str(E({1})))"), "[E({1})] E({1})");
  assert.equal(await out1("class FS(frozenset): pass\nprint(FS([1, 2]), FS())"), "FS({1, 2}) FS()");
  // 演算結果は実物どおり基底型で返る
  assert.equal(await out1("class BA(bytearray): pass\nprint(BA(b'ab') + b'c', BA(b'ab') * 2)"), "bytearray(b'abc') bytearray(b'abab')");
  assert.equal(await out1("class E(set): pass\nprint(E({1}) | {2})"), "{1, 2}");
});

test("PYENGINE-R13-02／PYREF-B-R13-06: urllib 結果型のタプル表面（str／bytes 両形）", async () => {
  const sp = "from urllib.parse import urlsplit\np = urlsplit('https://example.com/path?q=1')\n";
  assert.equal(await out1(sp + "print(p.count('https'), p.index('https'), p.index(''), p.count('x'))"), "1 0 4 0");
  assert.equal(await out1(sp + "print(p + (99,), (99,) + p, p * 2, p * 0)"), "('https', 'example.com', '/path', 'q=1', '', 99) (99, 'https', 'example.com', '/path', 'q=1', '') ('https', 'example.com', '/path', 'q=1', '', 'https', 'example.com', '/path', 'q=1', '') ()");
  assert.equal(await out1(sp + "print('https' in p, 'x' in p, p < tuple(p) + (0,), p >= tuple(p), list(reversed(p)))"), "True False True True ['', 'q=1', '/path', 'example.com', 'https']");
  await errKind(sp + "print(p.count())", "TypeError");
  await errKind(sp + "print(p.index('https', 1))", "ValueError");
  await errKind(sp + "print(p < [1])", "TypeError");
  const pp = "from urllib.parse import urlparse\np = urlparse('https://example.com/path?q=1')\n";
  assert.equal(await out1(pp + "print(p.count('https'), p.index('q=1'), len(p))"), "1 4 6");
  assert.equal(await out1(pp + "print(p + (99,))"), "('https', 'example.com', '/path', '', 'q=1', '', 99)");
  const sb = "from urllib.parse import urlsplit\np = urlsplit(b'https://example.com/path?q=1')\n";
  assert.equal(await out1(sb + "print(p.count(b'https'), p.index(b'https'), p + (b'x',))"), "1 0 (b'https', b'example.com', b'/path', b'q=1', b'', b'x')");
  assert.equal(await out1(sb + "print(list(reversed(p)))"), "[b'', b'q=1', b'/path', b'example.com', b'https']");
  const pb = "from urllib.parse import urlparse\np = urlparse(b'https://example.com/path?q=1')\n";
  assert.equal(await out1(pb + "print(p.count(b'https'), p * 2 == tuple(p) * 2)"), "1 True");
  // 既存表面（geturl／属性／スライス）の固定も維持
  assert.equal(await out1(sp + "print(p.geturl(), p.scheme, p[0], p[1:])"), "https://example.com/path?q=1 https https ('example.com', '/path', 'q=1', '')");
});

test("PYENGINE-R13-03: doctest.TestResults のタプル表面", async () => {
  const s = "from doctest import TestResults\nt = TestResults(3, 1)\n";
  assert.equal(await out1(s + "print(t[0], t[1], t[-1], len(t), list(t))"), "3 1 1 2 [3, 1]");
  assert.equal(await out1(s + "print(t.count(3), t.count(9), t.index(1), t.index(3))"), "1 0 1 0");
  assert.equal(await out1(s + "print(t._replace(failed=9), t._asdict(), hasattr(t, '_replace'))"), "TestResults(failed=9, attempted=1) {'failed': 3, 'attempted': 1} True");
  assert.equal(await out1(s + "print(type(t)._make((5, 6)), t._fields)"), "TestResults(failed=5, attempted=6) ('failed', 'attempted')");
  assert.equal(await out1(s + "print(t + (9,), (9,) + t, t * 2, t + t)"), "(3, 1, 9) (9, 3, 1) (3, 1, 3, 1) (3, 1, 3, 1)");
  assert.equal(await out1(s + "print(3 in t, 9 in t, t < (3, 2), t == (3, 1), list(reversed(t)), t[True])"), "True False True True [1, 3] 1");
  await errKind(s + "print(t.count())", "TypeError");
});

test("PYREF-B-R13-01／02: index の start／stop と count の引数個数（是正が届かなかった家族）", async () => {
  const coll = "from collections import namedtuple\nP = namedtuple('P', ['x','y','z'])\np = P(1, 2, 2)\n";
  assert.equal(await out1(coll + "print(p.index(2, 2), p.index(2, -1), p.index(2, 0, -1), p.index(2, -100, 100))"), "2 2 1 1");
  await errKind(coll + "print(p.index(2, 0, 1))", "ValueError");
  await errKind(coll + "print(p.index(1, 1))", "ValueError");
  await errKind(coll + "print(p.count())", "TypeError");
  await errKind(coll + "print(p.count(1, 2))", "TypeError");
  const tcls = "from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\n    y: int\n    z: int\np = P(1, 2, 2)\n";
  assert.equal(await out1(tcls + "print(p.index(2, 2))"), "2");
  await errKind(tcls + "print(p.index(2, 0, 1))", "ValueError");
  await errKind(tcls + "print(p.count())", "TypeError");
  const ci = "from functools import lru_cache\n@lru_cache(maxsize=None)\ndef f(x):\n    return x\nf(1)\nf(1)\np = f.cache_info()\n";
  assert.equal(await out1(ci + "print(p.index(1, 1), p.index(1, -1))"), "1 3");
  await errKind(ci + "print(p.count())", "TypeError");
  await errKind(ci + "print(p.count(1, 1))", "TypeError");
  const os6 = "import os\ns = os.stat_result((1,2,3,4,5,6,7,8,9,10))\n";
  await errKind(os6 + "print(s.index(1, 1))", "ValueError");
  await errKind(os6 + "print(s.index(10, 0, 9))", "ValueError");
  await errKind(os6 + "print(s.count())", "TypeError");
  await errKind(os6 + "print(s.count(1, 1))", "TypeError");
  assert.equal(await out1("import os\nprint(os.times_result((1.0,2.0,3.0,4.0,5.0)).index(5.0, -1), os.terminal_size((80,24)).index(24, 1), os.uname_result(('a','b','c','d','e')).index('e', -1), os.statvfs_result((1,2,3,4,5,6,7,8,9,10)).index(10, -1), os.sched_param((5,)).index((5,)))"), "4 1 4 9 0");
  await errKind("import os\nprint(os.sched_param((5,)).index((5,), 1))", "ValueError");
  // RG-887 是正済み家族（sys 群・struct_time・typing 関数形式・DecimalTuple）の固定も維持
  assert.equal(await out1("import sys\nprint(sys.version_info.index(3, 1), sys.version_info.count(3))"), "2 2");
  await errKind("import sys\nprint(sys.version_info.count(3, 1))", "TypeError");
});

test("PYREF-B-R13-03／04／05: tuple サブクラス全種の包含・順序比較・reversed()", async () => {
  const setups = [
    "from collections import namedtuple\nP = namedtuple('P', ['x','y','z'])\np = P(1, 2, 2)",
    "from typing import NamedTuple\nP = NamedTuple('P', [('x', int), ('y', int), ('z', int)])\np = P(1, 2, 2)",
    "from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\n    y: int\n    z: int\np = P(1, 2, 2)",
    "from decimal import Decimal\np = Decimal('2.5').as_tuple()",
    "from functools import lru_cache\n@lru_cache(maxsize=None)\ndef f(x):\n    return x\nf(1)\nf(1)\np = f.cache_info()",
    "import sys\np = sys.version_info",
    "import sys\np = sys.float_info",
    "import sys\np = sys.int_info",
    "import sys\np = sys.thread_info",
    "import time\np = time.struct_time((2024,1,2,3,4,5,0,2,-1))",
    "import os\np = os.stat_result((1,2,3,4,5,6,7,8,9,10))",
    "import os\np = os.statvfs_result((1,2,3,4,5,6,7,8,9,10))",
    "import os\np = os.times_result((1.0,2.0,3.0,4.0,5.0))",
    "import os\np = os.terminal_size((80,24))",
    "import os\np = os.uname_result(('a','b','c','d','e'))",
    "import os\np = os.sched_param((5,))",
    "from urllib.parse import urlsplit\np = urlsplit('https://example.com/path?q=1')",
    "from urllib.parse import urlparse\np = urlparse('https://example.com/path?q=1')",
    "from doctest import TestResults\np = TestResults(3, 1)",
    "from difflib import Match\np = Match(1, 2, 3)",
  ];
  for (const setup of setups) {
    assert.equal(await out1(setup + "\nprint(p[0] in p, 424242 in p)"), "True False", setup);
    assert.equal(await out1(setup + "\nprint(p < tuple(p) + (0,), p >= tuple(p), p == tuple(p))"), "True True True", setup);
    assert.equal(await out1(setup + "\nprint(list(reversed(p)) == list(tuple(p))[::-1])"), "True", setup);
    await errKind(setup + "\nprint(p < [1])", "TypeError");
  }
  // hash_info は modulus が宣言済みプレースホルダのため、順序比較は未確定に倒れる（虚偽 TypeError にはしない）
  assert.equal(await out1("import sys\nprint(64 in sys.hash_info, 'siphash13' in sys.hash_info)"), "True True");
  // sorted／min／max も実物どおり
  assert.equal(await out1("from collections import namedtuple\nP = namedtuple('P', ['x','y'])\nprint(sorted([P(2,1), P(1,5)]), min(P(2,1), P(1,5)))"), "[P(x=1, y=5), P(x=2, y=1)] P(x=1, y=5)");
});

test("PYREF-B-R13-07: typing NamedTuple の bool インデックス", async () => {
  assert.equal(await out1("from typing import NamedTuple\nP = NamedTuple('P', [('x', int), ('y', int), ('z', int)])\nprint(P(1, 2, 2)[True], P(1, 2, 2)[False])"), "2 1");
  assert.equal(await out1("from typing import NamedTuple\nclass P(NamedTuple):\n    x: int\n    y: int\nprint(P(1, 2)[True], P(1, 2)[False])"), "2 1");
});

test("PYREF-B-R13-08: structseq 型属性 n_fields／n_sequence_fields／n_unnamed_fields", async () => {
  assert.equal(await out1("import sys\nprint(type(sys.version_info).n_fields, type(sys.version_info).n_sequence_fields, type(sys.version_info).n_unnamed_fields)"), "5 5 0");
  assert.equal(await out1("import sys\nprint(type(sys.float_info).n_fields, type(sys.int_info).n_fields, type(sys.hash_info).n_fields, type(sys.thread_info).n_fields)"), "11 4 9 3");
  assert.equal(await out1("import sys\nprint(sys.version_info.n_fields)"), "5");
  assert.equal(await out1("import time\nt = time.struct_time((2024,1,2,3,4,5,0,2,-1))\nprint(type(t).n_fields, type(t).n_sequence_fields, type(t).n_unnamed_fields)"), "11 9 0");
  assert.equal(await out1("import os\nprint(os.stat_result.n_fields, os.stat_result.n_sequence_fields, os.stat_result.n_unnamed_fields)"), "19 10 3");
  assert.equal(await out1("import os\nprint(os.statvfs_result.n_fields, os.statvfs_result.n_sequence_fields, os.statvfs_result.n_unnamed_fields)"), "11 10 0");
  assert.equal(await out1("import os\nprint(os.times_result.n_fields, os.terminal_size.n_fields, os.uname_result.n_fields, os.sched_param.n_fields)"), "5 2 5 1");
  // 実 CPython 3.12.3 に n_sequence という属性は存在しない（アプリも AttributeError で一致）
  assert.equal(await out1("import sys, os\nprint(hasattr(type(sys.version_info), 'n_sequence'), hasattr(os.stat_result, 'n_sequence'))"), "False False");
});

test("difflib.Match: 実 CPython に実在する namedtuple として決着（欠陥として是正）", async () => {
  assert.equal(await out1("import difflib\nprint(difflib.Match(1, 2, 3), difflib.Match._fields)"), "Match(a=1, b=2, size=3) ('a', 'b', 'size')");
  assert.equal(await out1("from difflib import Match\nm = Match(1, 2, 3)\nprint(m.a, m.b, m.size, m[0], m[True], m.count(1), m.index(3))"), "1 2 3 1 2 1 2");
  assert.equal(await out1("from difflib import Match\nprint(Match(1,2,3)._replace(size=9), Match._make((4,5,6)), Match(1,2,3)._asdict())"), "Match(a=1, b=2, size=9) Match(a=4, b=5, size=6) {'a': 1, 'b': 2, 'size': 3}");
  assert.equal(await out1("from difflib import Match\nm = Match(1, 2, 3)\nprint(m + (4,), m * 2, 1 in m, m < (1, 2, 4), list(reversed(m)), m[::-1])"), "(1, 2, 3, 4) (1, 2, 3, 1, 2, 3) True True [3, 2, 1] (3, 2, 1)");
  await errKind("from difflib import Match\nprint(Match())", "TypeError");
  // 戻り値も実 CPython どおり Match（バッチ58 PYENGINE-R15-02 で是正。従来の素タプル単純化は解消）
  assert.equal(await out1("from difflib import SequenceMatcher\nprint(SequenceMatcher(None, 'abc', 'abd').find_longest_match())"), "Match(a=0, b=0, size=2)");
});
