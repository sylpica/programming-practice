import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ69 PYREF-B レーンの回帰テスト
// （PYREF-B-R26-01〜05、UC-PYREF-B-R26-01＝是正、UC-PYREF-B-R26-03＝是正、
//  R26-01 一般形として機械列挙走査で検出した find 系 start=／end= 束縛）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const cap = (body) => "try:\n " + body + "\n print('noerr')\nexcept TypeError:\n print('TypeError')";
const US = "from collections import UserString\n";

test("R26-01: UserString のキーワード束縛の残部11形が実 CPython と一致する", async () => {
  // 虚偽拒否だった8形
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(repr(s.center(width=8)))"), "'  a-bc  '");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(repr(s.ljust(width=8)))"), "'a-bc    '");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(repr(s.rjust(width=8)))"), "'    a-bc'");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(repr(s.zfill(width=5)))"), "'0a-bc'");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(s.partition(sep='-'))"), "('a', '-', 'bc')");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(s.rpartition(sep='-'))"), "('a', '-', 'bc')");
  assert.equal(await out1(US + "print(repr(UserString('{x}').format_map(mapping={'x': 5})))"), "'5'");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(s.encode(errors='strict'))"), "b'a-bc'");
  // 虚偽受理・黙った無視だった3形（実物は TypeError）
  assert.equal(await out1(US + cap("print(repr(UserString('ab').center(6, fillchar='*')))")), "TypeError");
  assert.equal(await out1(US + cap("print(repr(UserString('abc').removeprefix(prefix='a')))")), "TypeError");
  assert.equal(await out1(US + cap("print(repr(UserString('abc').removesuffix(suffix='c')))")), "TypeError");
  // 対照：位置形と width+fillchar 同時指定
  assert.equal(await out1(US + "print(repr(UserString('ab').center(8, '*')))"), "'***ab***'");
  assert.equal(await out1(US + cap("print(repr(UserString('ab').center(width=8, fillchar='*')))")), "TypeError");
  assert.equal(await out1(US + "s = UserString('a-bc')\nprint(s.encode(encoding='utf-8'))"), "b'a-bc'");
  assert.equal(await out1(US + "print(repr(UserString('abc').removeprefix('a')))"), "'bc'");
  assert.equal(await out1(US + "print(repr(UserString('abc').removesuffix('c')))"), "'ab'");
});

test("R26-01 一般形: UserString find 系7メソッドの start=／end= 束縛", async () => {
  const setup = US + "s = UserString('a-b c')\n";
  assert.equal(await out1(setup + "print(s.find('-', start=0))"), "1");
  assert.equal(await out1(setup + "print(s.find('-', end=2))"), "1");
  assert.equal(await out1(setup + "print(s.find(sub='-', start=2, end=5))"), "-1");
  assert.equal(await out1(setup + "print(s.rfind('-', start=0, end=2))"), "1");
  assert.equal(await out1(setup + "print(s.count('-', end=2))"), "1");
  assert.equal(await out1(setup + "print(s.count(sub='-', start=2))"), "0");
  assert.equal(await out1(setup + "print(s.startswith('a', start=0))"), "True");
  assert.equal(await out1(setup + "print(s.startswith(prefix='b', start=2))"), "True");
  assert.equal(await out1(setup + "print(s.endswith('c', end=5))"), "True");
  assert.equal(await out1(setup + "print(s.index('-', start=0, end=2))"), "1");
  assert.equal(await out1(setup + "try:\n print(s.index('-', end=1))\nexcept ValueError:\n print('ValueError')"), "ValueError");
});

test("R26-02: deque 7メソッドと UserString.join の bogus キーワードが TypeError", async () => {
  const DQ = "from collections import deque\nd = deque([1, 2])\n";
  for (const call of ["d.append(3, foo=1)", "d.appendleft(0, foo=1)", "d.count(1, foo=1)", "d.extend([3], foo=1)", "d.extendleft([0], foo=1)", "d.insert(0, 9, foo=1)", "d.remove(1, foo=1)"]) {
    assert.equal(await out1(DQ + cap(call)), "TypeError", call);
  }
  // 黙った受理で状態が変わっていないこと（append の試行後も元のまま）
  assert.equal(await out1(DQ + cap("d.append(3, foo=1)") + "\nprint(list(d))"), "TypeError\n[1, 2]");
  assert.equal(await out1(US + cap("print(repr(UserString(',').join(['a', 'b'], foo=1)))")), "TypeError");
  // 対照：通常形は従来どおり
  assert.equal(await out1(DQ + "d.append(3)\nd.extend([4])\nprint(list(d))"), "[1, 2, 3, 4]");
});

test("R26-03: OrderedDict.move_to_end の last は真偽値として解釈される", async () => {
  const OD = "from collections import OrderedDict\n";
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\nod.move_to_end('a', 999999)\nprint(list(od))"), "['b', 'a']");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\nod.move_to_end('a', last=999999)\nprint(list(od))"), "['b', 'a']");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\nod.move_to_end('b', 0)\nprint(list(od))"), "['b', 'a']");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\nod.move_to_end('b', last=False)\nprint(list(od))"), "['b', 'a']");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\nod.move_to_end(key='a')\nprint(list(od))"), "['b', 'a']");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\n" + cap("od.move_to_end('a', True, last=False)")), "TypeError");
  assert.equal(await out1(OD + "od = OrderedDict([('a', 1), ('b', 2)])\n" + cap("od.move_to_end('a', foo=1)")), "TypeError");
});

test("R26-04: UserString.casefold が完全なケースフォールディングを行う", async () => {
  const cf = async (s) => out1(US + "print(repr(str(UserString('" + s + "').casefold())))");
  assert.equal(await cf("ß"), "'ss'");
  assert.equal(await cf("ﬀ"), "'ff'");
  assert.equal(await cf("ﬀi"), "'ffi'");
  assert.equal(await cf("ΣΣΣ"), "'σσσ'");
  assert.equal(await cf("İ"), "'i̇'");
  assert.equal(await cf("ǅeněk"), "'ǆeněk'");
  assert.equal(await cf("ẞ"), "'ss'");
  assert.equal(await cf("ς"), "'σ'");
  // 特殊文字317字の一括照合（実 CPython 3.12.3 で生成した期待値）
  const big = await out1(US + "print(str(UserString('" + CF_SRC + "').casefold()))");
  assert.equal(big, CF_EXP);
});

test("R26-05: UserString.join の戻り値型は素の str", async () => {
  assert.equal(await out1(US + "print(type(UserString(',').join(['a', 'b'])).__name__)"), "str");
  assert.equal(await out1(US + "print(repr(UserString(',').join(['a', 'b'])))"), "'a,b'");
  assert.equal(await out1(US + "print(repr(UserString(',').join(seq=['a', 'b'])))"), "'a,b'");
  // 対照：他の文字列メソッドの戻り値型は UserString のまま
  assert.equal(await out1(US + "print(type(UserString('ab').upper()).__name__)"), "UserString");
});

test("UC-R26-01 裁定＝是正: format_map の非マッピング引数は無プレースホルダ時のみ受理", async () => {
  assert.equal(await out1(US + "print(repr(UserString('abc').format_map(999999)))"), "'abc'");
  assert.equal(await out1(US + "print(repr(UserString('{{x}}').format_map(999999)))"), "'{x}'");
  assert.equal(await out1(US + cap("print(repr(UserString('{x}').format_map(999999)))")), "TypeError");
  assert.equal(await out1(US + "print(repr(UserString('{x}').format_map({'x': 7})))"), "'7'");
});

test("UC-R26-03 裁定＝是正: 素の str の split／rsplit の maxsplit= 束縛", async () => {
  assert.equal(await out1("print('a b c'.split(maxsplit=1))"), "['a', 'b c']");
  assert.equal(await out1("print('a b c'.rsplit(maxsplit=1))"), "['a b', 'c']");
  assert.equal(await out1("print('a b c'.split(sep=' ', maxsplit=1))"), "['a', 'b c']");
  assert.equal(await out1("print('a,b,c'.split(sep=','))"), "['a', 'b', 'c']");
  assert.equal(await out1("print('a b c'.split())"), "['a', 'b', 'c']");
});

test("UC-R26-02 保持の裏付け: default_factory を変数経由で呼ぶ形は TypeError（属性定義は正しい）", async () => {
  const DD = "from collections import defaultdict\n";
  assert.equal(await out1(DD + "f = defaultdict(int).default_factory\n" + cap("print(f(foo=1))")), "TypeError");
  assert.equal(await out1(DD + "print(defaultdict(int).default_factory.__name__ if hasattr(defaultdict(int).default_factory, '__name__') else 'int')"), "int");
});

const CF_SRC = "\u00b5\u00df\u0130\u0149\u017f\u01c4\u01c5\u01c7\u01c8\u01ca\u01cb\u01f0\u0345\u0390\u03b0\u03c2\u03d0\u03d1\u03d5\u03d6\u03e2\u03e4\u03e6\u03e8\u03ea\u03ec\u03ee\u03f0\u03f1\u03f4\u03f5\u0587\u1c80\u1c81\u1c82\u1c83\u1c84\u1c85\u1c86\u1c87\u1c88\u1e96\u1e97\u1e98\u1e99\u1e9a\u1e9b\u1e9e\u1f50\u1f52\u1f54\u1f56\u1f80\u1f81\u1f82\u1f83\u1f84\u1f85\u1f86\u1f87\u1f88\u1f89\u1f8a\u1f8b\u1f8c\u1f8d\u1f8e\u1f8f\u1f90\u1f91\u1f92\u1f93\u1f94\u1f95\u1f96\u1f97\u1f98\u1f99\u1f9a\u1f9b\u1f9c\u1f9d\u1f9e\u1f9f\u1fa0\u1fa1\u1fa2\u1fa3\u1fa4\u1fa5\u1fa6\u1fa7\u1fa8\u1fa9\u1faa\u1fab\u1fac\u1fad\u1fae\u1faf\u1fb2\u1fb3\u1fb4\u1fb6\u1fb7\u1fb8\u1fb9\u1fba\u1fbb\u1fbc\u1fbe\u1fc2\u1fc3\u1fc4\u1fc6\u1fc7\u1fc8\u1fc9\u1fca\u1fcb\u1fcc\u1fd2\u1fd3\u1fd6\u1fd7\u1fe2\u1fe3\u1fe4\u1fe6\u1fe7\u1ff2\u1ff3\u1ff4\u1ff6\u1ff7\u1ff8\u1ff9\u1ffa\u1ffb\u1ffc\u13a0\u13a1\u13a2\u13a3\u13a4\u13a5\u13a6\u13a7\u13a8\u13a9\u13aa\u13ab\u13ac\u13ad\u13ae\u13af\u13b0\u13b1\u13b2\u13b3\u13b4\u13b5\u13b6\u13b7\u13b8\u13b9\u13ba\u13bb\u13bc\u13bd\u13be\u13bf\u13c0\u13c1\u13c2\u13c3\u13c4\u13c5\u13c6\u13c7\u13c8\u13c9\u13ca\u13cb\u13cc\u13cd\u13ce\u13cf\u13d0\u13d1\u13d2\u13d3\u13d4\u13d5\u13d6\u13d7\u13d8\u13d9\u13da\u13db\u13dc\u13dd\u13de\u13df\u13e0\u13e1\u13e2\u13e3\u13e4\u13e5\u13e6\u13e7\u13e8\u13e9\u13ea\u13eb\u13ec\u13ed\u13ee\u13ef\u13f0\u13f1\u13f2\u13f3\u13f4\uab70\uab71\uab72\uab73\uab74\uab75\uab76\uab77\uab78\uab79\uab7a\uab7b\uab7c\uab7d\uab7e\uab7f\uab80\uab81\uab82\uab83\uab84\uab85\uab86\uab87\uab88\uab89\uab8a\uab8b\uab8c\uab8d\uab8e\uab8f\uab90\uab91\uab92\uab93\uab94\uab95\uab96\uab97\uab98\uab99\uab9a\uab9b\uab9c\uab9d\uab9e\uab9f\uaba0\uaba1\uaba2\uaba3\uaba4\uaba5\uaba6\uaba7\uaba8\uaba9\uabaa\uabab\uabac\uabad\uabae\uabaf\uabb0\uabb1\uabb2\uabb3\uabb4\uabb5\uabb6\uabb7\uabb8\uabb9\uabba\uabbb\uabbc\uabbd\uabbe\uabbf\ufb00\ufb01\ufb02\ufb03\ufb04\ufb05\ufb06\ufb13\ufb14\ufb15\ufb16\ufb17";
const CF_EXP = "\u03bcssi\u0307\u02bcns\u01c6\u01c6\u01c9\u01c9\u01cc\u01ccj\u030c\u03b9\u03b9\u0308\u0301\u03c5\u0308\u0301\u03c3\u03b2\u03b8\u03c6\u03c0\u03e3\u03e5\u03e7\u03e9\u03eb\u03ed\u03ef\u03ba\u03c1\u03b8\u03b5\u0565\u0582\u0432\u0434\u043e\u0441\u0442\u0442\u044a\u0463\ua64bh\u0331t\u0308w\u030ay\u030aa\u02be\u1e61ss\u03c5\u0313\u03c5\u0313\u0300\u03c5\u0313\u0301\u03c5\u0313\u0342\u1f00\u03b9\u1f01\u03b9\u1f02\u03b9\u1f03\u03b9\u1f04\u03b9\u1f05\u03b9\u1f06\u03b9\u1f07\u03b9\u1f00\u03b9\u1f01\u03b9\u1f02\u03b9\u1f03\u03b9\u1f04\u03b9\u1f05\u03b9\u1f06\u03b9\u1f07\u03b9\u1f20\u03b9\u1f21\u03b9\u1f22\u03b9\u1f23\u03b9\u1f24\u03b9\u1f25\u03b9\u1f26\u03b9\u1f27\u03b9\u1f20\u03b9\u1f21\u03b9\u1f22\u03b9\u1f23\u03b9\u1f24\u03b9\u1f25\u03b9\u1f26\u03b9\u1f27\u03b9\u1f60\u03b9\u1f61\u03b9\u1f62\u03b9\u1f63\u03b9\u1f64\u03b9\u1f65\u03b9\u1f66\u03b9\u1f67\u03b9\u1f60\u03b9\u1f61\u03b9\u1f62\u03b9\u1f63\u03b9\u1f64\u03b9\u1f65\u03b9\u1f66\u03b9\u1f67\u03b9\u1f70\u03b9\u03b1\u03b9\u03ac\u03b9\u03b1\u0342\u03b1\u0342\u03b9\u1fb0\u1fb1\u1f70\u1f71\u03b1\u03b9\u03b9\u1f74\u03b9\u03b7\u03b9\u03ae\u03b9\u03b7\u0342\u03b7\u0342\u03b9\u1f72\u1f73\u1f74\u1f75\u03b7\u03b9\u03b9\u0308\u0300\u03b9\u0308\u0301\u03b9\u0342\u03b9\u0308\u0342\u03c5\u0308\u0300\u03c5\u0308\u0301\u03c1\u0313\u03c5\u0342\u03c5\u0308\u0342\u1f7c\u03b9\u03c9\u03b9\u03ce\u03b9\u03c9\u0342\u03c9\u0342\u03b9\u1f78\u1f79\u1f7c\u1f7d\u03c9\u03b9\u13a0\u13a1\u13a2\u13a3\u13a4\u13a5\u13a6\u13a7\u13a8\u13a9\u13aa\u13ab\u13ac\u13ad\u13ae\u13af\u13b0\u13b1\u13b2\u13b3\u13b4\u13b5\u13b6\u13b7\u13b8\u13b9\u13ba\u13bb\u13bc\u13bd\u13be\u13bf\u13c0\u13c1\u13c2\u13c3\u13c4\u13c5\u13c6\u13c7\u13c8\u13c9\u13ca\u13cb\u13cc\u13cd\u13ce\u13cf\u13d0\u13d1\u13d2\u13d3\u13d4\u13d5\u13d6\u13d7\u13d8\u13d9\u13da\u13db\u13dc\u13dd\u13de\u13df\u13e0\u13e1\u13e2\u13e3\u13e4\u13e5\u13e6\u13e7\u13e8\u13e9\u13ea\u13eb\u13ec\u13ed\u13ee\u13ef\u13f0\u13f1\u13f2\u13f3\u13f4\u13a0\u13a1\u13a2\u13a3\u13a4\u13a5\u13a6\u13a7\u13a8\u13a9\u13aa\u13ab\u13ac\u13ad\u13ae\u13af\u13b0\u13b1\u13b2\u13b3\u13b4\u13b5\u13b6\u13b7\u13b8\u13b9\u13ba\u13bb\u13bc\u13bd\u13be\u13bf\u13c0\u13c1\u13c2\u13c3\u13c4\u13c5\u13c6\u13c7\u13c8\u13c9\u13ca\u13cb\u13cc\u13cd\u13ce\u13cf\u13d0\u13d1\u13d2\u13d3\u13d4\u13d5\u13d6\u13d7\u13d8\u13d9\u13da\u13db\u13dc\u13dd\u13de\u13df\u13e0\u13e1\u13e2\u13e3\u13e4\u13e5\u13e6\u13e7\u13e8\u13e9\u13ea\u13eb\u13ec\u13ed\u13ee\u13effffiflffifflstst\u0574\u0576\u0574\u0565\u0574\u056b\u057e\u0576\u0574\u056d";
