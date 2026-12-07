import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ70 XFUNC-CFN レーンの回帰テスト
// （XFUNC-CFN-R27-04／R27-05、候補 UC-XFUNC-CFN-R27-01 の裁定を含む）。
// 期待値はすべて実 CPython 3.12.3（python3）の実走で裏付けた。
// __hash__ 呼出回数はカウンタを構築後にリセットしてから測る（定義分離）。
// 純 Python 経路と CFN ハンドラ経由の双方で同じ結果になることを確認する。

const py = getDefinition("python");
const lp = await loadAdvanced(py); const mp = mergeCatalog(py, lp);
if (lp.engineModule?.applyAdvancedEngine) lp.engineModule.applyAdvancedEngine(py, mp);
const cfn = getDefinition("cloudformation");
const loaded = await loadAdvanced(cfn); const merged = mergeCatalog(cfn, loaded);
if (loaded.engineModule?.applyAdvancedEngine) loaded.engineModule.applyAdvancedEngine(cfn, merged);

const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outPy = async (code) => {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const outCfn = async (code) => {
  const ind = code.split("\n").map((l) => "    " + l).join("\n");
  const r = await cfn.simulate(`def handler(event, context):\n${ind}\n    return {"requestId": event["requestId"], "status": "success", "fragment": event["fragment"]}`, structuredClone(cfn.model.defaults));
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const both = async (code, expected) => {
  assert.equal(await outPy(code), expected, "PY: " + code);
  assert.equal(await outCfn(code), expected, "CFN: " + code);
};

const HD = "class HD:\n    n = 0\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HD.n = HD.n + 1\n        return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";
const S3 = "s = {HD(1), HD(2), HD(3)}\n";
const IMP = "from collections import Counter\n";

test("R27-04: 星展開（リスト形）が中継注記を引き継ぎ順序非依存の消費側が実物と一致する", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([*s])\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "HD.n = 0\nr = set([*s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = frozenset([*s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = dict.fromkeys([*s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple([*s]))\nprint(HD.n)", "3");
  await both(HD + S3 + "HD.n = 0\nr = {(x, 1) for x in [*s]}\nprint(HD.n, len(r))", "3 3");
  // frozenset 供給源でも同じ
  await both(HD + S3 + "fs = frozenset(s)\n" + IMP + "HD.n = 0\nc = Counter([*fs])\nprint(HD.n, len(c))", "3 3");
  // リスト自体の順序は未確定のまま（len は確定する）
  await both(HD + S3 + "print(len([*s]))", "3");
});

test("R27-04: 星展開（タプル形）と hash((*s,)) の確定誤値が是正される", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter((*s,))\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "HD.n = 0\nr = set((*s,))\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nh = hash((*s,))\nprint(HD.n)", "3");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple((*s,)))\nprint(HD.n)", "3");
});

test("R27-04: list(s).copy() 経由でも中継注記が落ちない", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s).copy())\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "HD.n = 0\nr = set(list(s).copy())\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple(list(s).copy()))\nprint(HD.n)", "3");
  // 変数経由の copy() も同じ
  await both(HD + S3 + IMP + "lst = list(s)\nc2 = lst.copy()\nHD.n = 0\nc = Counter(c2)\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + "print(len(list(s).copy()))", "3");
});

test("R27-04: extend 構築（変数リスト経由）でも中継注記が引き継がれる", async () => {
  await both(HD + S3 + IMP + "lst = []\nlst.extend(s)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "lst = []\nlst.extend(s)\nHD.n = 0\nr = set(lst)\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "lst = []\nlst.extend(s)\nHD.n = 0\nh = hash(tuple(lst))\nprint(HD.n)", "3");
  // 中継リストを extend する形・frozenset 供給源・非空リストへの追加
  await both(HD + S3 + IMP + "lst = [HD(9)]\nlst.extend(list(s))\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c))", "4 4");
  await both(HD + S3 + IMP + "fs = frozenset(s)\nlst = []\nlst.extend(fs)\nHD.n = 0\nc = Counter(lst)\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + "lst = []\nlst.extend(s)\nprint(len(lst))", "3");
});

test("R27-04: enumerate 内包が中継として捕捉され消費側が実物と一致する", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([x for i, x in enumerate(s)])\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "HD.n = 0\nr = set([x for i, x in enumerate(s)])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = dict.fromkeys([x for i, x in enumerate(s)])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple([x for i, x in enumerate(s)]))\nprint(HD.n)", "3");
  // 集合内包・辞書内包・ジェネレータ式・中継源 enumerate でも同じ
  await both(HD + S3 + "HD.n = 0\nr = {x for i, x in enumerate(s)}\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = {x: 1 for i, x in enumerate(s)}\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(x for i, x in enumerate(s))\nprint(HD.n, len(c))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([x for i, x in enumerate(list(s))])\nprint(HD.n, len(c))", "3 3");
});

test("R27-04: enumerate の番号と要素を一緒に使う形は対応が決まらないため未確定を維持する（保持境界）", async () => {
  // (i, x) の組の対応自体が順序依存で決まらないため、誤値を出さず未確定にする
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([(i, x) for i, x in enumerate(s)])\nprint(c)", "実行時に決まる：Counter の中身");
});

test("R27-04: dict(組リスト内包) が中継要素から構築される（DP2）", async () => {
  await both(HD + S3 + "HD.n = 0\nr = dict([(x, x.v) for x in s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nr = dict([*((x, x.v) for x in s)])\nprint(HD.n, len(r))", "3 3");
  // 対照：genexp 形は従来どおり
  await both(HD + S3 + "HD.n = 0\nr = dict((x, 1) for x in s)\nprint(HD.n, len(r))", "3 3");
});

test("R27-04: 投げる __hash__ の例外が星展開経由でも実 CPython どおり伝播する", async () => {
  const HR = "class HR:\n    n = 0\n    boom = False\n    def __init__(self, v): self.v = v\n    def __hash__(self):\n        HR.n = HR.n + 1\n        if HR.boom: raise RuntimeError('boom')\n        return self.v\n    def __eq__(self, o): return isinstance(o, HR) and self.v == o.v\ns = {HR(1), HR(2)}\n";
  const cap = (body) => "try:\n    " + body + "\n    print('noerr')\nexcept RuntimeError:\n    print('RuntimeError')";
  await both(HR + IMP + "HR.boom = True\n" + cap("c = Counter([*s])"), "RuntimeError");
  await both(HR + IMP + "HR.boom = True\n" + cap("c = Counter(list(s).copy())"), "RuntimeError");
  await both(HR + "HR.boom = True\n" + cap("h = hash((*s,))"), "RuntimeError");
});

test("R27-05: collections 側 fromkeys 入口が中継源で dict 本体入口と揃う", async () => {
  const FK = "from collections import OrderedDict, defaultdict, UserDict, ChainMap\n";
  const entrances = ["dict", "OrderedDict", "defaultdict", "UserDict", "ChainMap"];
  const sources = ["[x for x in s]", "tuple(s)", "[*s]", "list(s).copy()", "[x for i, x in enumerate(s)]", "[a for a, b in zip(s, s)]", "(x for x in s)"];
  for (const e of entrances) {
    for (const src of sources) {
      await both(HD + S3 + FK + `HD.n = 0\nr = ${e}.fromkeys(${src})\nprint(HD.n, len(r))`, "3 3");
    }
  }
  // OrderedDict インスタンス入口・extend 構築した変数源でも同じ
  await both(HD + S3 + FK + "o = OrderedDict()\nHD.n = 0\nr = o.fromkeys([x for x in s])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + FK + "o = OrderedDict()\nHD.n = 0\nr = o.fromkeys(tuple(s))\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + FK + "lst = []\nlst.extend(s)\nHD.n = 0\nr = OrderedDict.fromkeys(lst)\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + FK + "lst = []\nlst.extend(s)\nHD.n = 0\nr = ChainMap.fromkeys(lst)\nprint(HD.n, len(r))", "3 3");
});

test("UC-R27-01 裁定（是正分）: zip 経由で要素の集合が確定する形は実物と一致する", async () => {
  // zip(s, s) は同一の集合への反復子同士で組が対角になることが実 CPython
  // でも確定する（実走で [(1, 1), (2, 2), (3, 3)] を確認）
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, s)])\nprint(HD.n, len(c), sorted(c.values()))", "3 3 [1, 1, 1]");
  await both(HD + S3 + "HD.n = 0\nr = set([a for a, b in zip(s, s)])\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + "HD.n = 0\nh = hash(tuple([a for a, b in zip(s, s)]))\nprint(HD.n)", "3");
  await both(HD + S3 + "HD.n = 0\nr = {a for a, b in zip(s, s)}\nprint(HD.n, len(r))", "3 3");
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, in zip(s)])\nprint(HD.n, len(c))", "3 3");
  // 片側の束縛名だけを使う形は、使わない側の対応に依らず要素の集合が確定する
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter([a for a, b in zip(s, [10, 20, 30])])\nprint(HD.n, len(c))", "3 3");
});

test("UC-R27-01 裁定（保持分）: dict(zip(集合, 値列)) は組の対応が決まらないため未確定を維持する", async () => {
  // どのキーがどの値と組になるかは反復順序に依存し本質的に決まらない。
  // 誤った確定値を出さず、辞書自体を未確定にする（現行の正直な挙動を固定）
  await both(HD + S3 + "HD.n = 0\nr = dict(zip(s, [10, 20, 30]))\nprint(r)", "実行時に決まる：値");
});

test("R27 系の境界: 部分スライスの未確定（正当）は従来どおり維持される", async () => {
  await both(HD + S3 + IMP + "HD.n = 0\nc = Counter(list(s)[1:])\nprint(len(list(s)[1:]))\nprint(c)", "2\n実行時に決まる：Counter の中身");
});
