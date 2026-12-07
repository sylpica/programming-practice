import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ81「fix81-pyhash」の回帰テスト（PYENGINE-HASH 家族、
// 集中ラウンド F6 の欠陥4件：F6-HASH-01（P2・誤値）／F6-HASH-02
// （P3・過少確定）／R1 の欠陥化（P3・過少確定）／R2 の欠陥化
// （P3・過少確定））。
// 期待値はすべて実 CPython 3.12.3 の実走（分岐シミュレーションで
// 全分岐不変を確認）で裏付けた。ケースは F6 監査の作業証跡プローブ
// （probes-bcells／probes-r1r2／probes-adj）から verbatim に取り込んだ。
// 是正は消費者側境界（集合等値の消費側 popDiffSetEq、全カバー台帳の
// 確定集合 popTaintDeterminedSet、popTaintRel の certain 基準、
// hash 由来値の相関判定）に置き、伝播規約そのものは変更していない。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

const HD = "class HD:\n    def __init__(self, v): self.v = v\n    def __hash__(self): return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";
const HDN = "class HD:\n    n=0\n    def __init__(self, v): self.v = v\n    def __hash__(self): HD.n+=1; return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";

test("fix81-pyhash F6-HASH-01 集合等値の相手辺が pop 由来値を含む集合差の形で反転しない", async () => {
  // B-int-residual（伝播行列 B-seteq-residual の int 版）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(s == {1, 2, 3} - {x}, len(s))"), "True 2");
  // 差分を左辺に置く形と != 形（ADJ-diff-lhs／ADJ-diff-ne）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(({1, 2, 3} - {x}) == s, ({1, 2, 3} - {x}) != s)"), "True False");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(s == {1, 2, 3} - {x}, s != {1, 2, 3} - {x})"), "True False");
  // カバー再追加後（実 False／従来アプリ True に反転していた）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\nprint(s == {1, 2, 3} - {x}, s == {1, 2, 3})"), "False True");
  // discard（無操作）を挟んだ形
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns.discard(x)\nprint(s == {1, 2, 3} - {x}, len(s))"), "True 2");
  // HD 要素形（伝播行列 B-seteq-residual。__hash__ 計数 n は実3のまま）
  assert.equal(await out1(HDN + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\nprint(HD.n, s == {HD(1), HD(2), HD(3)} - {x})"), "3 True");
  // メソッド形の差でも同じ相関が効く
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(s == {1, 2, 3}.difference({x}))"), "True");
  // 対照：具体値の差分形・union 形は従来どおり
  assert.equal(await out1("s = {1, 2, 3}\nx = 1\nprint(s == {1, 2, 3} - {x})"), "False");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(s | {x} == {1, 2, 3}, s & {x} == set())"), "True True");
  // 対照：無関係な具体集合との等値は差の注記に引きずられない
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nt = {4, 5}\nprint(t == {1, 2, 3} - {x})"), "False");
});

test("fix81-pyhash F6-HASH-02 {x, y} == 全集合 − 残存集合 の確定", async () => {
  // B-int-popval（伝播行列 B-seteq-popval の int 版）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint({x, y} == {1, 2, 3} - s, len({x, y}))"), "True 2");
  // HD 版（伝播行列 B-seteq-popval）
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\ny = s.pop()\nprint({x, y} == {HD(1), HD(2), HD(3)} - s)"), "True");
});

test("fix81-pyhash R1 全カバー後の残存集合の消費者が全て確定する", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\n";
  assert.equal(await out1(pre + "print(len(s))"), "3");
  assert.equal(await out1(pre + "print(sorted(s))"), "[1, 2, 3]");
  assert.equal(await out1(pre + "print(s)"), "{1, 2, 3}");
  assert.equal(await out1(pre + "print(s >= {1, 2}, s.issuperset({1, 2}))"), "True True");
  // 従来から確定していた <=／issubset／== は不変
  assert.equal(await out1(pre + "print(s <= {1, 2, 3, 4}, s.issubset({1, 2, 3, 4}))"), "True True");
  assert.equal(await out1(pre + "print(s == {1, 2, 3}, s == {1, 2})"), "True False");
  // 集合演算（二項形）
  assert.equal(await out1(pre + "print(sorted(s | {9}), sorted(s & {2, 9}), sorted(s - {2}), sorted(s ^ {3, 9}))"), "[1, 2, 3, 9] [2] [1, 3] [1, 2, 9]");
  // 集合演算（メソッド形）
  assert.equal(await out1(pre + "print(sorted(s.union({9})), sorted(s.intersection({2, 9})), sorted(s.difference({2})), sorted(s.symmetric_difference({3, 9})))"), "[1, 2, 3, 9] [2] [1, 3] [1, 2, 9]");
  // 部分カバーでも確定存在に基づく >= は確定する
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2})\nprint(s >= {1, 2}, s <= {1, 2, 3})"), "True True");
  // 対照：カバーなしの len は従来どおり確定（pop 直後は2）
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(len(s))"), "2");
});

test("fix81-pyhash R2 hash(pick)／hash(pop 戻り値) と具体値の比較が確定する", async () => {
  // hash(lst[0]) == lst[0].v（HD、__hash__ は v を返す）
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nlst = list(s)\nprint(hash(lst[0]) == lst[0].v)"), "True");
  // hash(x) in (1, 2, 3)（x は lst[0] の pick）
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nlst = list(s)\nx = lst[0]\nprint(hash(x) in (1, 2, 3))"), "True");
  // hash(x) == x（x は int 集合の pop、int の hash は恒等）
  assert.equal(await out1("s = {10, 20, 30}\nx = s.pop()\nprint(hash(x) == x)"), "True");
  // スライス pick：hash(p) == p.v * 10、hash(p) in (10, 20, 30)
  assert.equal(await out1("class HD:\n    def __init__(self, v): self.v = v\n    def __hash__(self): return self.v * 10\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\ns = {HD(1), HD(2), HD(3)}\nbase = list(s)\np = base[0:2][0]\nprint(hash(p) == p.v * 10, hash(p) in (10, 20, 30))"), "True True");
  // 対照：候補ハッシュがタプルに一切含まれなければ False
  assert.equal(await out1("s = {10, 20, 30}\nx = s.pop()\nprint(hash(x) in (1, 2, 3))"), "False");
  // 対照：具体数との等値は従来経路のまま（含まれない値は !=）
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nlst = list(s)\nprint(hash(lst[0]) == lst[0].v, hash(lst[0]) == 99)"), "True False");
});
