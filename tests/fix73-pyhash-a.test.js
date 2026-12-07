import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ73「fix73-pyhash-a」の回帰テスト
// （PYENGINE-HASH-R30-01／R30-02／R30-04＝G05-R30-01 と同一機構）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走（値／例外型／
// __hash__ 回数を分けて測定）で裏付けた。__hash__ 回数はフィクスチャ
// H のカウンタを構築後にリセットし、キーは変数経由で渡して測る
// （式内リテラル構築の挿入ハッシュを数えないため）。
// 例外は try/except で型名を印字して突合する。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const H = "class H:\n    n = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o): return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\nimport copy\n";
const P = H + IMP;

test("R30-01: mappingproxy の検索系（添字／get／in）がラップ元の意味論で引ける（値と回数）", async () => {
  // 平 dict ラップ（従来は ID 照合で虚偽 KeyError だった）
  assert.equal(await out1(P + "src = MappingProxyType({H(1): 5})\nk = H(1)\nH.n = 0\nprint(src[k], H.n)"), "5 1");
  assert.equal(await out1(P + "src = MappingProxyType({H(1): 5})\nk = H(3)\nH.n = 0\ntry:\n    src[k]\n    print(H.n, 'noerr')\nexcept KeyError:\n    print(H.n, 'KeyError')"), "1 KeyError");
  assert.equal(await out1(P + "src = MappingProxyType({H(1): 5})\nk = H(1)\nH.n = 0\nprint(src.get(k), H.n)"), "5 1");
  assert.equal(await out1(P + "src = MappingProxyType({H(1): 5})\nk = H(3)\nH.n = 0\nprint(k in src, H.n)"), "False 1");
  // Counter ラップ（get／in が無言の誤値だった）
  assert.equal(await out1(P + "src = MappingProxyType(Counter({H(1): 5, H(9): 7}))\nk = H(1)\nH.n = 0\nprint(src.get(k), H.n)"), "5 1");
  assert.equal(await out1(P + "src = MappingProxyType(Counter({H(1): 5, H(9): 7}))\nk = H(1)\nH.n = 0\nprint(k in src, H.n)"), "True 1");
  assert.equal(await out1(P + "src = MappingProxyType(Counter({H(1): 5, H(9): 7}))\nk = H(3)\nH.n = 0\nprint(k in src, H.n)"), "False 1");
  // OrderedDict ラップ
  assert.equal(await out1(P + "src = MappingProxyType(OrderedDict({H(1): 5, H(9): 7}))\nk = H(1)\nH.n = 0\nprint(src[k], H.n)"), "5 1");
  // ChainMap ラップ（第2マップのヒットは探索2回、get は所属＋引きで4回）
  assert.equal(await out1(P + "src = MappingProxyType(ChainMap({H(9): 7}, {H(1): 5}))\nk = H(1)\nH.n = 0\nprint(src[k], H.n)"), "5 2");
  assert.equal(await out1(P + "src = MappingProxyType(ChainMap({H(9): 7}, {H(1): 5}))\nk = H(1)\nH.n = 0\nprint(src.get(k), H.n)"), "5 4");
  assert.equal(await out1(P + "src = MappingProxyType(ChainMap({H(9): 7}, {H(1): 5}))\nk = H(1)\nH.n = 0\nprint(k in src, H.n)"), "True 2");
  // UserDict ラップ（値は委譲で引ける。回数は UserDict 自体の検索計数
  // ＝R30-06 機構に従うため、ここでは値のみを固定する）
  assert.equal(await out1(P + "src = MappingProxyType(UserDict({H(1): 5, H(9): 7}))\nprint(src[H(1)], src.get(H(9)))"), "5 7");
});

test("R30-01: mappingproxy の __missing__ 委譲（Counter／defaultdict ラップ）", async () => {
  assert.equal(await out1(P + "print(MappingProxyType(Counter({'a': 5}))['zz'])"), "0");
  // defaultdict ラップの添字ミスは実物どおり生成＋ラップ元へ挿入する
  assert.equal(await out1(P + "d = defaultdict(int, {'a': 5})\nprint(MappingProxyType(d)['zz'], len(d))"), "0 2");
  // get のミスは __missing__ を発火させない（挿入なし）
  assert.equal(await out1(P + "d = defaultdict(int, {'a': 5})\nprint(MappingProxyType(d).get('zz'), len(d))"), "None 1");
  assert.equal(await out1(P + "print(MappingProxyType(Counter({'a': 5})).get('zz'))"), "None");
});

test("R30-01: mappingproxy の等値はラップ元の等値意味論・計数になる", async () => {
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5})\nd = {H(1): 5}\nH.n = 0\nprint(p == d, H.n)"), "True 0");
  assert.equal(await out1(P + "p = MappingProxyType(Counter({H(1): 5}))\nd = {H(1): 5}\nH.n = 0\nprint(p == d, H.n)"), "True 0");
  assert.equal(await out1(P + "p = MappingProxyType(UserDict({H(1): 5}))\nd = {H(1): 5}\nH.n = 0\nprint(p == d, H.n)"), "True 4");
  assert.equal(await out1(P + "p = MappingProxyType(ChainMap({H(1): 5}))\nd = {H(1): 5}\nH.n = 0\nprint(p == d, H.n)"), "True 3");
  assert.equal(await out1(P + "p = MappingProxyType(ChainMap({H(1): 5}))\nd = {H(1): 5}\nH.n = 0\nprint(d == p, H.n)"), "True 3");
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5})\nd = {H(1): 6}\nH.n = 0\nprint(p == d, H.n)"), "False 0");
});

test("R30-02: リスト／タプル所属とリスト等値で非 dict マッピングの等値が効く（値と回数）", async () => {
  const B = (setup) => P + "d = {H(1): 5}\n" + setup + "\n";
  // オペランドは両方とも構築してからカウンタをリセットする
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\nlst = [d]") + "H.n = 0\nprint(cm in lst, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\nlst = [cm]") + "H.n = 0\nprint(d in lst, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\ntp = (d,)") + "H.n = 0\nprint(cm in tp, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\na = [cm]\nb = [d]") + "H.n = 0\nprint(a == b, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\na = [cm]\nb = [d]") + "H.n = 0\nprint(b == a, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\na = (cm,)\nb = (d,)") + "H.n = 0\nprint(a == b, H.n)"), "True 3");
  assert.equal(await out1(B("u = UserDict({H(1): 5})\nlst = [d]") + "H.n = 0\nprint(u in lst, H.n)"), "True 4");
  assert.equal(await out1(B("c = Counter({H(1): 5})\nlst = [d]") + "H.n = 0\nprint(c in lst, H.n)"), "True 0");
  assert.equal(await out1(B("o = OrderedDict({H(1): 5})\nlst = [d]") + "H.n = 0\nprint(o in lst, H.n)"), "True 0");
  assert.equal(await out1(B("d2 = defaultdict(int, {H(1): 5})\nlst = [d]") + "H.n = 0\nprint(d2 in lst, H.n)"), "True 0");
  assert.equal(await out1(B("p = MappingProxyType({H(1): 5})\nlst = [d]") + "H.n = 0\nprint(p in lst, H.n)"), "True 0");
  // dict の値・入れ子リスト経由でも同じディスパッチが効く
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})") + "H.n = 0\nprint({'k': cm} == {'k': d}, H.n)"), "True 3");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})") + "H.n = 0\nprint([[cm]] == [[d]], H.n)"), "True 3");
  // 不一致形は False のまま（値は従来どおり）
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\nlst = [{H(2): 5}]") + "H.n = 0\nprint(cm in lst)"), "False");
  assert.equal(await out1(B("cm = ChainMap({H(1): 5})\na = [cm]\nb = [{H(1): 6}]") + "H.n = 0\nprint(a == b)"), "False");
  // 対照：平 dict と文字列キーは従来どおり
  assert.equal(await out1(P + "print({'a': 1} in [{'a': 1}], [{'a': 1}] == [{'a': 1}])"), "True True");
});

test("R30-04: 先頭マップが列の ChainMap の pop は先頭マップ自身の pop 意味論になる", async () => {
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\nprint(cm.pop(0), cm.maps[0])"), "1 [2]");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\nprint(cm.pop(-1), cm.maps[0])"), "2 [1]");
  assert.equal(await out1(P + "cm = ChainMap([1, 2], {0: 9})\nprint(cm.pop(0))"), "1");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ntry:\n    cm.pop(5)\n    print('noerr')\nexcept IndexError:\n    print('IndexError')"), "IndexError");
  assert.equal(await out1(P + "cm = ChainMap([])\ntry:\n    cm.pop(0)\n    print('noerr')\nexcept IndexError:\n    print('IndexError')"), "IndexError");
  // 既定値つきは list.pop の引数個数規律で TypeError
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ntry:\n    cm.pop(5, 'x')\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ntry:\n    cm.pop('a')\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
  // set 先頭は引数を取らない（TypeError）
  assert.equal(await out1(P + "cm = ChainMap({1, 2})\ntry:\n    cm.pop(1)\n    print('noerr')\nexcept TypeError:\n    print('TypeError')"), "TypeError");
});

test("R30-04: 先頭マップが列の ChainMap の pop 系は popitem を持たない型で AttributeError になる", async () => {
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\ntry:\n    cm.popitem()\n    print('noerr')\nexcept AttributeError:\n    print('AttributeError')"), "AttributeError");
  assert.equal(await out1(P + "cm = ChainMap('ab')\ntry:\n    cm.pop(0)\n    print('noerr')\nexcept AttributeError:\n    print('AttributeError')"), "AttributeError");
  assert.equal(await out1(P + "cm = ChainMap('ab')\ntry:\n    cm.popitem()\n    print('noerr')\nexcept AttributeError:\n    print('AttributeError')"), "AttributeError");
  assert.equal(await out1(P + "cm = ChainMap((1, 2))\ntry:\n    cm.pop(0)\n    print('noerr')\nexcept AttributeError:\n    print('AttributeError')"), "AttributeError");
  // 対照：辞書マップ先頭の pop 系は従来どおり
  assert.equal(await out1(P + "cm = ChainMap({0: 9})\nprint(cm.pop(0), cm.pop(5, 'x'))"), "9 x");
  assert.equal(await out1(P + "cm = ChainMap({0: 9})\nprint(cm.popitem())"), "(0, 9)");
});
