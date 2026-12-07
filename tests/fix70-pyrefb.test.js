import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ70 PYREF-B レーンの回帰テスト
// （PYREF-B-R27-01〜04）。期待値はすべて実 CPython 3.12.3（python3、
// Unicode 15.0.0）の実走で裏付けた。ケース変換は修正時に全コード
// ポイント走査（lower／upper／swapcase／casefold 各 1,112,064 点＋
// title／capitalize のペア照合）で差分ゼロを確認済みで、ここでは
// その代表点と文脈依存形（Final_Sigma 等）を固定する。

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

test("R27-01: UserString.title() が実物の単語境界・小文字化アルゴリズムと一致する", async () => {
  const cases = [
    ["aB c-d", "Ab C-D"],
    ["they're bill's", "They'Re Bill'S"],
    ["a1b C2d", "A1B C2D"],
    ["HELLO world", "Hello World"],
    ["hello_world x", "Hello_World X"],
    ["o'brien o''brien", "O'Brien O''Brien"],
    ["123abc def", "123Abc Def"],
  ];
  const code = US + cases.map(([inp], i) => `print(repr(UserString(${JSON.stringify(inp)}).title()))`).join("\n");
  // repr は単一引用符を含む文字列を二重引用符で囲む（実 CPython の repr 規則）
  assert.equal(await out1(code), ["'Ab C-D'", "\"They'Re Bill'S\"", "'A1B C2D'", "'Hello World'", "'Hello_World X'", "\"O'Brien O''Brien\"", "'123Abc Def'"].join("\n"));
  // 束縛変数経由・getattr 経由でも同一
  assert.equal(await out1(US + "s = UserString('aB c-d')\nf = s.title\nprint(repr(f()))\nprint(repr(getattr(s, 'title')()))"), "'Ab C-D'\n'Ab C-D'");
  // 対照：素の str の title と同じ結果になること
  assert.equal(await out1(US + "print(repr('aB c-d'.title()))\nprint(repr(UserString('aB c-d').title()))"), "'Ab C-D'\n'Ab C-D'");
});

test("R27-02: format_map がマッピングプロトコル一般を受理する（str）", async () => {
  const setup = "from collections import UserDict, Counter, OrderedDict, defaultdict, ChainMap\n";
  assert.equal(await out1(setup + "print('a{x}b'.format_map(UserDict({'x': 5})))\nprint('a{x}b'.format_map(Counter({'x': 5})))\nprint('a{x}b'.format_map(OrderedDict([('x', 5)])))\nprint('a{x}b'.format_map(defaultdict(int, {'x': 5})))\nprint('a{x}b'.format_map(ChainMap({'x': 5})))"), "a5b\na5b\na5b\na5b\na5b");
  // __missing__ の意味論：defaultdict は生成、Counter は 0
  assert.equal(await out1(setup + "print('a{z}b'.format_map(defaultdict(int)))\nprint('a{z}b'.format_map(Counter()))"), "a0b\na0b");
  // ユーザー定義マッピング（keys＋__getitem__）
  assert.equal(await out1("class M:\n def keys(self):\n  return ['x']\n def __getitem__(self, k):\n  return {'x': 7}[k]\nprint('a{x}b'.format_map(M()))"), "a7b");
  // mappingproxy
  assert.equal(await out1("from types import MappingProxyType\nprint('a{x}b'.format_map(MappingProxyType({'x': 9})))"), "a9b");
  // 欠落キーは KeyError、フィールド有り＋非マッピングは TypeError、フィールド無し＋非マッピングは受理（従来どおり）
  assert.equal(await out1(setup + "try:\n print('a{z}b'.format_map(ChainMap({'x': 5})))\nexcept KeyError:\n print('KeyError')"), "KeyError");
  assert.equal(await out1(cap("'a{x}b'.format_map(999999)")), "TypeError");
  assert.equal(await out1("print('abc'.format_map(999999))"), "abc");
});

test("R27-02: format_map がマッピングプロトコル一般を受理する（UserString）", async () => {
  const setup = "from collections import UserString, ChainMap, defaultdict, Counter\n";
  assert.equal(await out1(setup + "print(repr(UserString('a{x}b').format_map(ChainMap({'x': 5}))))"), "'a5b'");
  assert.equal(await out1(setup + "print(repr(UserString('a{z}b').format_map(defaultdict(int))))\nprint(repr(UserString('a{z}b').format_map(Counter())))"), "'a0b'\n'a0b'");
  assert.equal(await out1("class M:\n def keys(self):\n  return ['x']\n def __getitem__(self, k):\n  return {'x': 7}[k]\nfrom collections import UserString\nprint(repr(UserString('a{x}b').format_map(M())))"), "'a7b'");
});

test("R27-03: OrderedDict.popitem の位置＋同名キーワード重複が TypeError", async () => {
  const OD = "from collections import OrderedDict\nod = OrderedDict([('a', 1), ('b', 2)])\n";
  assert.equal(await out1(OD + cap("od.popitem(False, last=False)")), "TypeError");
  assert.equal(await out1(OD + cap("od.popitem(True, last=True)")), "TypeError");
  // 重複でない形は従来どおり動作する
  assert.equal(await out1(OD + "print(od.popitem(last=False))\nprint(od.popitem(False))\nprint(list(od))"), "('a', 1)\n('b', 2)\n[]");
  assert.equal(await out1(OD + cap("od.popitem(foo=1)")), "TypeError");
  // 同機構の横断対照（バッチ69是正済みの重複形が維持されていること）
  const CD = "from collections import Counter, OrderedDict\n";
  assert.equal(await out1(CD + "c = Counter([1, 1, 2])\n" + cap("c.most_common(1, n=1)")), "TypeError");
  assert.equal(await out1(OD + cap("od.move_to_end('a', True, last=False)")), "TypeError");
  assert.equal(await out1("d = {'a': 1}\n" + cap("d.get('a', 'x', default='y')") ), "TypeError");
});

test("R27-04: Unicode 16 のケースペアを適用しない（str／UserString、全メソッド）", async () => {
  // U+1C89（大）↔U+1C8A（小）、U+A7CB 群、U+10D50 群、U+16EA0 群は CPython 3.12 では未割り当て＝無変換
  const chars = "\u1c89\u1c8a\ua7cb\u0264\u019b\ua7dc";
  const code = "s = '" + chars + "'\nprint(repr(s.lower()))\nprint(repr(s.upper()))\nprint(repr(s.swapcase()))\nprint(repr(s.casefold()))\n" +
    "t = '\\U00010d50\\U00010d70\\U00016ea0\\U00016ebb'\nprint(repr(t.lower()))\nprint(repr(t.upper()))\nprint(repr(t.swapcase()))\nprint(repr(t.casefold()))";
  // バッチ73 G06-R29-C01 是正に伴う期待値の訂正：ケース変換が無変換である点は不変だが、
  // これらの文字は CPython 3.12（Unicode 15）では Cn＝非印字のため、実物の repr は
  // エスケープ表記になる（従来の期待値は生文字表記で誤った repr を固定していた。
  // U+0264／U+019B は印字可（Ll）のため生文字のまま）。実 CPython 3.12.3 で裏付け済み。
  const line1 = "'\\u1c89\\u1c8a\\ua7cb\u0264\u019b\\ua7dc'";
  const line2 = "'\\U00010d50\\U00010d70\\U00016ea0\\U00016ebb'";
  assert.equal(await out1(code), [line1, line1, line1, line1, line2, line2, line2, line2].join("\n"));
  assert.equal(await out1(US + "s = UserString('\\u1c89\\ua7dc\\U00010d50')\nprint(repr(s.lower()))\nprint(repr(s.upper()))\nprint(repr(s.swapcase()))\nprint(repr(s.casefold()))"), "'\\u1c89\\ua7dc\\U00010d50'\n'\\u1c89\\ua7dc\\U00010d50'\n'\\u1c89\\ua7dc\\U00010d50'\n'\\u1c89\\ua7dc\\U00010d50'");
});

test("R27-04: swapcase のタイトルケース（Lt）文字は無変換（str／UserString）", async () => {
  const lt = "\u01c5\u01c8\u01cb\u01f2\u1f88\u1fbc\u1fcc\u1ffc";
  assert.equal(await out1("print(repr('" + lt + "'.swapcase()))"), "'" + lt + "'");
  assert.equal(await out1(US + "print(repr(UserString('" + lt + "').swapcase()))"), "'" + lt + "'");
  // 通常の swapcase は従来どおり（ß→SS を含む）
  assert.equal(await out1("print(repr('aBc\\u00df\\u1f88x'.swapcase()))"), "'AbCSS\u1f88X'");
  assert.equal(await out1(US + "print(repr(UserString('aBc').swapcase()))"), "'AbC'");
});

test("R27-04: title／capitalize のタイトルケース写像（ß→'Ss'、合字）と Final_Sigma", async () => {
  assert.equal(await out1("print(repr('ß'.title()))\nprint(repr('ßabc'.capitalize()))\nprint(repr('\\u01c4'.title()))\nprint(repr('\\u01c6abc'.capitalize()))\nprint(repr('ﬀ'.title()))"), "'Ss'\n'Ssabc'\n'\u01c5'\n'\u01c5abc'\n'Ff'");
  assert.equal(await out1(US + "print(repr(UserString('ßabc').title()))\nprint(repr(UserString('ßabc').capitalize()))"), "'Ssabc'\n'Ssabc'");
  // Final_Sigma：語末の Σ は ς（lower／capitalize／title／swapcase 共通）
  assert.equal(await out1("print(repr('\\u039f\\u03a3'.lower()))\nprint(repr('\\u0391\\u03a3'.capitalize()))\nprint(repr('\\u039f\\u03a3 \\u0391'.title()))\nprint(repr('\\u039f\\u03a3'.swapcase()))\nprint(repr('\\u039f\\u03a3\\u0391'.lower()))"), "'\u03bf\u03c2'\n'\u0391\u03c2'\n'\u039f\u03c2 \u0391'\n'\u03bf\u03c2'\n'\u03bf\u03c3\u03b1'");
});

test("UC-R27-01（保持の固定）: 非束縛の型メソッド呼び出しは一様に正直な未対応停止", async () => {
  // 実 CPython では正常だが、アプリでは虚偽の値を返さず「未対応」で
  // 停止する現行挙動を保持裁定として固定する（欠陥ではない）
  for (const code of ["print(str.join(',', ['a', 'b']))", "print(str.upper('ab'))", "print(list.append([1], 2))"]) {
    const r = await run(code);
    const msgs = (r.paths || []).map((p) => (p.error && p.error.message) || "").join(" ");
    assert.ok(msgs.includes("未対応"), code + " -> " + msgs);
  }
});
