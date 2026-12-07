import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ71「pyhash フィニッシャー」の回帰テスト
// （PYENGINE-HASH-R28-01〜08）。期待値はすべて実 CPython 3.12.3 の
// 定義分離実走（1ケース1プロセス）で裏付け、アプリ側も同一ケースを
// 定義分離で機械突合した（検証母数：監査表の全形＋一般形軸の拡張
// 90件、例外種別まで含めて全件一致。例外は種別で突合する）。
// __hash__ 回数はフィクスチャ H のカウンタを構築後にリセットして測る。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.equal(es.length >= 1, true, code);
  return es[0].kind || String(es[0].message || "").split("：")[0];
};
const H = "class H:\n    n = 0\n    def __init__(self, v=0):\n        self.v = v\n    def __hash__(self):\n        H.n = H.n + 1\n        return 100 + self.v\n    def __eq__(self, o): return isinstance(o, H) and self.v == o.v\n    def __repr__(self): return 'H' + str(self.v)\n";
const IMP = "from collections import Counter, OrderedDict, UserDict, ChainMap, defaultdict\nfrom types import MappingProxyType\nimport copy\n";
const P = H + IMP;
const SRC = "src = ChainMap({H(9): 9}, {H(1): 5, H(9): 7})\nH.n = 0\n";

test("R28-01: 影キー付き ChainMap 供給源の回数は消費側モデル（解決＋挿入）で全消費形一致", async () => {
  assert.equal(await out1(P + SRC + "t = {}\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 dict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = OrderedDict()\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 OrderedDict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = defaultdict(int)\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 defaultdict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = UserDict()\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 UserDict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = ChainMap()\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 ChainMap 2 [5, 9]");
  assert.equal(await out1(P + SRC + "r = dict(src)\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "5 dict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "r = OrderedDict(src)\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "5 OrderedDict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "r = UserDict(src)\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "5 UserDict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "r = Counter(src)\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "5 Counter 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = Counter()\nt.update(src)\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 Counter 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = {}\nt |= src\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 dict 2 [5, 9]");
  assert.equal(await out1(P + SRC + "t = ChainMap()\nt |= src\nprint(H.n, type(t).__name__, len(t), sorted(t.values()))"), "5 ChainMap 2 [5, 9]");
  assert.equal(await out1(P + SRC + "r = {**src}\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "5 dict 2 [5, 9]");
  // 3マップ形（影が第3マップにある形）
  assert.equal(await out1(P + "src3 = ChainMap({}, {H(9): 9}, {H(1): 5, H(9): 7})\nH.n = 0\nt = {}\nt.update(src3)\nprint(H.n, len(t), sorted(t.values()))"), "7 2 [5, 9]");
  // items() 経由（R28-05 の重複是正と複合していた表面）
  assert.equal(await out1(P + SRC + "t = {}\nt.update(src.items())\nprint(H.n, len(t), sorted(t.values()))"), "5 2 [5, 9]");
  // 影のない ChainMap 供給源（対照）
  assert.equal(await out1(P + "src = ChainMap({H(1): 5}, {H(2): 6})\nH.n = 0\nt = {}\nt.update(src)\nprint(H.n, len(t), sorted(t.values()))"), "5 2 [5, 6]");
});

test("R28-02: ChainMap __ror__ の回数は左辺種別の dict() 構築モデルで決まる", async () => {
  const CM = "cm = ChainMap({H(2): 5, H(9): 8})\nH.n = 0\nr = a | cm\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))";
  assert.equal(await out1(P + "a = {H(1): 5, H(9): 7}\n" + CM), "0 ChainMap 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = Counter({H(1): 5, H(9): 7})\n" + CM), "0 ChainMap 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = defaultdict(int, {H(1): 5, H(9): 7})\n" + CM), "0 ChainMap 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = MappingProxyType({H(1): 5, H(9): 7})\n" + CM), "0 ChainMap 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = OrderedDict([(H(1), 5), (H(9), 7)])\n" + CM), "6 ChainMap 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = UserDict({H(1): 5, H(9): 7})\n" + CM), "6 ChainMap 3 [5, 5, 8]");
});

test("R28-03: proxy | OrderedDict は素 dict 展開後の再ディスパッチで数える", async () => {
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5, H(9): 7})\nb = OrderedDict([(H(2), 5), (H(9), 8)])\nH.n = 0\nr = p | b\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "8 OrderedDict 3 [5, 5, 8]");
  // 対照群
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5, H(9): 7})\nb = {H(2): 5, H(9): 8}\nH.n = 0\nr = p | b\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "0 dict 3 [5, 5, 8]");
  assert.equal(await out1(P + "p = MappingProxyType({H(1): 5, H(9): 7})\nb = UserDict({H(2): 5, H(9): 8})\nH.n = 0\nr = p | b\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "6 UserDict 3 [5, 5, 8]");
  assert.equal(await out1(P + "a = OrderedDict([(H(1), 5), (H(9), 7)])\np = MappingProxyType({H(2): 5, H(9): 8})\nH.n = 0\nr = a | p\nprint(H.n, type(r).__name__, len(r), sorted(r.values()))"), "8 OrderedDict 3 [5, 5, 8]");
});

test("R28-04: ChainMap コンストラクタは非マッピング引数を要素キーとして保持する", async () => {
  assert.equal(await out1(P + "cm = ChainMap({1, 2})\nprint(len(cm), sorted(cm))"), "2 [1, 2]");
  assert.equal(await out1(P + "cm = ChainMap([(1, 5), (2, 6)])\nprint(len(cm), sorted(cm))"), "2 [(1, 5), (2, 6)]");
  assert.equal(await out1(P + "cm = ChainMap({(1, 5), (2, 6)})\nprint(len(cm), sorted(cm))"), "2 [(1, 5), (2, 6)]");
  assert.equal(await out1(P + "cm = ChainMap(((1, 5), (2, 6)))\nprint(len(cm), sorted(cm))"), "2 [(1, 5), (2, 6)]");
  assert.equal(await out1(P + "cm = ChainMap([1, 2])\nprint(len(cm), sorted(cm))"), "2 [1, 2]");
  assert.equal(await out1(P + "cm = ChainMap('ab')\nprint(len(cm), sorted(cm))"), "2 ['a', 'b']");
  assert.equal(await out1(P + "cm = ChainMap(x for x in [(1, 5), (2, 6)])\nprint(len(cm))"), "2");
  assert.equal(await out1(P + "cm = ChainMap({H(1), H(2)})\nH.n = 0\nprint(len(cm), H.n)"), "2 0");
  assert.equal(await out1(P + "cm = ChainMap([1, 2], [2, 3])\nprint(len(cm), sorted(cm))"), "3 [1, 2, 3]");
});

test("R28-04 補完: 非マッピングマップへの getitem／contains／items／dict() は実物の添字意味論", async () => {
  assert.equal(await out1(P + "cm = ChainMap([(1, 5), (2, 6)])\nprint(cm[0], cm[1])"), "(1, 5) (2, 6)");
  assert.equal(await errKind(P + "cm = ChainMap([(1, 5), (2, 6)])\nprint(cm[2])"), "IndexError");
  assert.equal(await out1(P + "cm = ChainMap({9: 9}, [(1, 5), (2, 6)])\nprint(cm[9], cm[1])"), "9 (2, 6)");
  assert.equal(await out1(P + "cm = ChainMap('ab')\nprint(cm[0], cm[1])"), "a b");
  assert.equal(await errKind(P + "cm = ChainMap({1, 2})\nprint(cm[1])"), "TypeError");
  assert.equal(await out1(P + "cm = ChainMap([(1, 5), (2, 6)])\nprint((1, 5) in cm, 1 in cm)"), "True False");
  assert.equal(await out1(P + "cm = ChainMap({1, 2})\nprint(1 in cm, 3 in cm)"), "True False");
  assert.equal(await out1(P + "cm = ChainMap('ab')\nprint('a' in cm, 'c' in cm)"), "True False");
  assert.equal(await errKind(P + "print(dict(ChainMap([(1, 5), (2, 6)])))"), "TypeError");
  assert.equal(await errKind(P + "print(dict(ChainMap({1, 2})))"), "TypeError");
  assert.equal(await errKind(P + "cm = ChainMap([(1, 5)], {2: 6})\ncm[3] = 7"), "IndexError");
});

test("R28-05: ChainMap items()／values() は影キーを重複排除し探索深さで数える", async () => {
  const CM = "cm = ChainMap({H(1): 5}, {H(2): 6, H(1): 7})\nH.n = 0\n";
  assert.equal(await out1(P + CM + "r = list(cm.items())\nprint(H.n, len(r), sorted(v for k, v in r))"), "3 2 [5, 6]");
  assert.equal(await out1(P + CM + "r = list(cm.values())\nprint(H.n, len(r), sorted(r))"), "3 2 [5, 6]");
  assert.equal(await out1(P + CM + "r = list(cm.keys())\nprint(H.n, len(r), sorted(v.v for v in r))"), "0 2 [1, 2]");
  assert.equal(await out1(P + "cm = ChainMap({H(1): 5}, {H(2): 6, H(1): 7})\ncm2 = cm.new_child({H(2): 6, H(1): 7})\nH.n = 0\nr = list(cm2.values())\nprint(H.n, len(cm2), len(r), sorted(r))"), "2 2 2 [6, 7]");
});

test("R28-06: ビュー集合代数は由来種別によらず受理され実物の係数で数える", async () => {
  const B = "b = {H(1): 5, H(9): 7}\n";
  assert.equal(await out1(P + "a = {H(2): 5, H(9): 8}\nod = OrderedDict([(H(1), 5), (H(9), 7)])\nH.n = 0\nr = a | od.items()\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "6 set 4 ['(H1, 5)', '(H9, 7)', 'H2', 'H9']");
  assert.equal(await out1(P + "a = {H(2): 5, H(9): 8}\ncm = ChainMap({H(1): 5}, {H(9): 7})\nH.n = 0\nr = a | cm.items()\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "7 set 4 ['(H1, 5)', '(H9, 7)', 'H2', 'H9']");
  assert.equal(await out1(P + B + "a = OrderedDict([(H(2), 5), (H(9), 8)])\nH.n = 0\nr = a | b.items()\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "6 set 4 ['(H1, 5)', '(H9, 7)', 'H2', 'H9']");
  assert.equal(await out1(P + B + "a = Counter({H(2): 5, H(9): 8})\nH.n = 0\nr = a | b.items()\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "4 set 4 ['(H1, 5)', '(H9, 7)', 'H2', 'H9']");
  assert.equal(await out1(P + B + "a = {H(2): 5, H(9): 8}\nH.n = 0\nr = a | b.items()\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "2 set 4 ['(H1, 5)', '(H9, 7)', 'H2', 'H9']");
  assert.equal(await out1(P + B + "H.n = 0\nr = b.items() & {(H(1), 5), (H(3), 9)}\nprint(H.n, type(r).__name__, len(r), sorted(repr(x) for x in r))"), "4 set 1 ['(H1, 5)']");
  assert.equal(await out1(P + B + "H.n = 0\nr = b.keys() | {H(9)}\nprint(H.n, type(r).__name__, len(r), sorted(v.v for v in r))"), "1 set 2 [1, 9]");
  assert.equal(await out1(P + B + "a = {H(2): 5}\nH.n = 0\nr = a | b.keys()\nprint(H.n, type(r).__name__, len(r), sorted(v.v for v in r))"), "2 set 3 [1, 2, 9]");
  assert.equal(await out1(P + B + "H.n = 0\nr = b.keys() - {H(1)}\nprint(H.n, type(r).__name__, len(r), sorted(v.v for v in r))"), "1 set 1 [9]");
  assert.equal(await out1(P + B + "H.n = 0\nr = b.keys() ^ {H(1), H(3)}\nprint(H.n, type(r).__name__, len(r), sorted(v.v for v in r))"), "2 set 2 [3, 9]");
});

test("R28-07: copy.copy(平 dict) は格納済みハッシュを引き継ぎ全経路で再利用される", async () => {
  const S = "s = {H(1): 5, H(9): 7}\ns2 = copy.copy(s)\nH.n = 0\n";
  assert.equal(await out1(P + S + "t = {}\nt.update(s2)\nprint(H.n, len(t), sorted(t.values()))"), "0 2 [5, 7]");
  assert.equal(await out1(P + S + "r = {} | s2\nprint(H.n, len(r), sorted(r.values()))"), "0 2 [5, 7]");
  assert.equal(await out1(P + S + "t = {}\nt |= s2\nprint(H.n, len(t), sorted(t.values()))"), "0 2 [5, 7]");
  assert.equal(await out1(P + S + "r = dict(s2)\nprint(H.n, len(r), sorted(r.values()))"), "0 2 [5, 7]");
});

test("R28-08: dict サブクラス SD の fromkeys はクラス／インスタンス両入口で SD を返す", async () => {
  const SD = "class SD(dict):\n    pass\n";
  assert.equal(await out1(P + SD + "H.n = 0\nr = SD.fromkeys([H(1), H(2)])\nprint(H.n, type(r).__name__, len(r))"), "2 SD 2");
  assert.equal(await out1(P + SD + "H.n = 0\nr = SD().fromkeys([H(1), H(2)])\nprint(H.n, type(r).__name__, len(r))"), "2 SD 2");
  // サブクラス経由は格納済みハッシュ再利用の高速経路にならない（実測2回）
  assert.equal(await out1(P + SD + "s = {H(1), H(2)}\nH.n = 0\nr = SD.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 SD 2");
  assert.equal(await out1(P + SD + "s = {H(1), H(2)}\nH.n = 0\nr = SD().fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 SD 2");
  // 対照：dict.fromkeys(SD インスタンス) は従来どおり
  assert.equal(await out1(P + SD + "s = SD({H(1): 5, H(2): 6})\nH.n = 0\nr = dict.fromkeys(s)\nprint(H.n, type(r).__name__, len(r))"), "2 dict 2");
});
