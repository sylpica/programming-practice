import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ71 PYREF-B レーンの回帰テスト
// （PYREF-B-R28-01〜03：format_map の残部）。期待値はすべて実 CPython
// 3.12.3 の実走で裏付けた。フィールド文法の全形（自動採番・位置・名前・
// 属性・添字・入れ子書式仕様・変換・書式仕様）×マッピング種別（素 dict／
// サブクラス／__missing__／__getitem__ のみ／組み込み特殊形）の機械列挙
// 720件（30形×12種×2レシーバ）を実 CPython と全件突合し差分0を確認済みで、
// ここでは欠陥の証拠形と一般形の代表点を固定する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const capE = (body, exc) => "try:\n " + body + "\nexcept " + exc + ":\n print('" + exc + "')";
const US = "from collections import UserString\n";
const MD = "class MD(dict):\n def __missing__(self, k):\n  return 42\n";

test("R28-01: format_map は位置フィールドを内容にかかわらず ValueError で拒否する（str／UserString）", async () => {
  assert.equal(await out1(capE("print('{}'.format_map({'': 5}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('a{}b'.format_map({'': 5}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('{x} {}'.format_map({'x': 1, '': 5}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('{0}'.format_map({'0': 9}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('{0}'.format_map({}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('{0.real}'.format_map({'0': 9}))", "ValueError")), "ValueError");
  assert.equal(await out1(capE("print('{x:{0}}'.format_map({'x': 5, '0': 3}))", "ValueError")), "ValueError");
  // 非マッピング引数でも位置フィールドが先に立つ（実測：'{}'.format_map(5) は ValueError）
  assert.equal(await out1(capE("print('{}'.format_map(5))", "ValueError")), "ValueError");
  assert.equal(await out1(US + capE("print(UserString('{}').format_map({'': 5}))", "ValueError")), "ValueError");
  assert.equal(await out1(US + capE("print(UserString('{0}').format_map({'0': 9}))", "ValueError")), "ValueError");
  assert.equal(await out1(US + capE("print(UserString('{0}').format_map({}))", "ValueError")), "ValueError");
  // 対照：通常の format() の位置フィールドは従来どおり動作する
  assert.equal(await out1("print('{}'.format(5))\nprint('{0} {1}'.format(1, 2))"), "5\n1 2");
  // 対照：'{-1}' は位置フィールドではなく文字列キーとして解決される
  assert.equal(await out1("print('{-1}'.format_map({'-1': 5}))"), "5");
});

test("R28-02: format_map は dict サブクラスの __missing__ を一般形で効かせる", async () => {
  assert.equal(await out1(MD + "print('a{z}b'.format_map(MD()))"), "a42b");
  assert.equal(await out1(US + MD + "print(UserString('a{z}b').format_map(MD()))"), "a42b");
  assert.equal(await out1(MD + "_f = 'a{z}b'.format_map\nprint(_f(MD()))\nprint(getattr('a{z}b', 'format_map')(MD()))"), "a42b\na42b");
  // 格納済みキーは __missing__ を発火せず、戻り値は挿入されない
  assert.equal(await out1(MD + "m = MD(x=1)\nprint('{x}'.format_map(m))\nprint('a{z}b'.format_map(m))\nprint('z' in m)"), "1\na42b\nFalse");
  // __missing__ が KeyError を送出すればそのまま KeyError、None を返せば 'None'
  assert.equal(await out1("class MK(dict):\n def __missing__(self, k):\n  raise KeyError(k)\n" + capE("print('{z}'.format_map(MK()))", "KeyError")), "KeyError");
  assert.equal(await out1("class MN(dict):\n def __missing__(self, k):\n  return None\nprint('{z}'.format_map(MN()))"), "None");
  // __missing__ を持たない素のサブクラスは従来どおり KeyError
  assert.equal(await out1("class PD(dict):\n pass\nprint('{x}'.format_map(PD(x=7)))\n" + capE("print('{z}'.format_map(PD()))", "KeyError")), "7\nKeyError");
  // __getitem__ 上書きもプロトコルどおり発火する（トップレベル・入れ子とも）
  assert.equal(await out1("class MG(dict):\n def __getitem__(self, k):\n  return 99\nprint('{x}'.format_map(MG(x=1)))\nprint('{m[q]}'.format_map({'m': MG()}))"), "99\n99");
  // 入れ子添字・入れ子書式仕様でも __missing__ が効く
  assert.equal(await out1(MD + "print('{m[q]}'.format_map({'m': MD()}))\nprint(len('{x:>{z}}'.format_map(MD(x=5))))"), "42\n42");
  // 対照（バッチ70是正の維持）：組み込み特殊形の副作用モデル
  assert.equal(await out1("from collections import defaultdict, Counter\ndd = defaultdict(int)\nprint('a{z}b'.format_map(dd))\nprint('z' in dd)\nc = Counter()\nprint('a{z}b'.format_map(c))\nprint('z' in c)"), "a0b\nTrue\na0b\nFalse");
});

test("R28-03: UserString.format_map が素の str と同一のフィールド解決意味論を持つ", async () => {
  assert.equal(await out1(US + "print(UserString('{x[y]}').format_map({'x': {'y': 3}}))"), "3");
  assert.equal(await out1(US + "print(UserString('{x[0]}').format_map({'x': [9]}))"), "9");
  assert.equal(await out1(US + "print(UserString('{x.real}').format_map({'x': 5}))"), "5");
  assert.equal(await out1(US + "print(repr(UserString('{x:>{w}}').format_map({'x': 5, 'w': 3})))"), "'  5'");
  assert.equal(await out1(US + "from collections import UserDict\nprint(repr(UserString('{x:>{w}}').format_map(UserDict({'x': 5, 'w': 3}))))"), "'  5'");
  const G = "class G:\n def __getitem__(self, k):\n  if k == 'x':\n   return 7\n  raise KeyError(k)\n";
  assert.equal(await out1(US + G + "print(UserString('a{x}b').format_map(G()))"), "a7b");
  assert.equal(await out1(US + G + capE("print(UserString('a{z}b').format_map(G()))", "KeyError")), "KeyError");
  const B = "class B:\n def __getitem__(self, k):\n  raise ValueError('boom')\n";
  assert.equal(await out1(US + B + capE("print(UserString('a{x}b').format_map(B()))", "ValueError")), "ValueError");
  // 戻り値は素の str（UserString ではない）
  assert.equal(await out1(US + "print(type(UserString('a{x}b').format_map({'x': 5})).__name__)"), "str");
  // 対照（維持）：素の str 側の同一形、非マッピングの懶惰な受理
  assert.equal(await out1("print('a{x}b'.format_map({'x': 5}))\nprint('abc'.format_map(999999))"), "a5b\nabc");
  assert.equal(await out1(US + "print(UserString('abc').format_map(999999))"), "abc");
});

test("R28 一般形の隣接是正：書式フィールドの添字は数字のみが整数・それ以外は文字列キー", async () => {
  // 実 CPython では '{lst[-1]}' の -1 は文字列キー扱いで list には TypeError
  assert.equal(await out1(capE("print('{lst[-1]}'.format_map({'lst': [9, 8]}))", "TypeError")), "TypeError");
  assert.equal(await out1("print('{d[-1]}'.format_map({'d': {'-1': 4}}))"), "4");
  // 添字不可の値への入れ子添字は TypeError（format() 経路でも同じ）
  assert.equal(await out1(capE("print('{x[missing]}'.format_map({'x': 5}))", "TypeError")), "TypeError");
  assert.equal(await out1(capE("print('{0[missing]}'.format(5))", "TypeError")), "TypeError");
});
