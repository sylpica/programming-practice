import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ82「fix82-pyhash」の回帰テスト（PYENGINE-HASH 家族、
// 集中ラウンド F7 の担当14件）。
// 期待値はすべて実 CPython 3.12.3 の分岐列挙（pop 候補の全割当て）
// で全分岐不変を確認して裏付けた。
// 是正の中心は伝播規約の見直し：pop 戻り値を含む集合差の結果を
// 「要素列を含む確定値」ではなく pop 残余と同じ台帳形式
// （popDiffLedgerResult）で表現し、全消費者で一貫させる。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const UNK = "実行時に決まる：値";
const HD = "class HD:\n    def __init__(self, v): self.v = v\n    def __hash__(self): return self.v\n    def __eq__(self, o): return isinstance(o, HD) and self.v == o.v\n";

test("fix82-pyhash (1) 集合差の要素列消費者が台帳形式で正しくなる", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(pre + "print(len({1, 2, 3} - {x}))"), "2");
  assert.equal(await out1(pre + "print(len({1, 2, 3, 4} - {x}))"), "3");
  // sorted／repr は分岐依存のため未確定のまま（誤った単一値を返さない）
  assert.equal(await out1(pre + "print(sorted({1, 2, 3} - {x}))"), UNK);
  // メソッド形・HD 形
  assert.equal(await out1(pre + "print(len({1, 2, 3}.difference({x})), {1, 2, 3}.difference({x}) == s)"), "2 True");
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\nprint(len({HD(1), HD(2), HD(3)} - {x}))"), "2");
});

test("fix82-pyhash (2) 差への関係消費者が反転しない", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(pre + "print(({1, 2, 3} - {x}) <= s, s >= ({1, 2, 3} - {x}), ({1, 2, 3} - {x}).issubset(s))"), "True True True");
  assert.equal(await out1(pre + "d = {1, 2, 3} - {x}\nprint(d < {1, 2, 3}, {1, 2, 3} > d)"), "True True");
});

test("fix82-pyhash (3) GEN-PY-03 全カバー後の str／repr と自己差・自己対称差", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\n";
  assert.equal(await out1(pre + "print(str(s), repr(s))"), "{1, 2, 3} {1, 2, 3}");
  assert.equal(await out1("s = {5, 6, 7}\nx = s.pop()\ns.update({5, 6, 7})\nprint(str(s))"), "{5, 6, 7}");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(sorted(s - s), str(s - s), repr(s ^ s))"), "[] set() set()");
});

test("fix82-pyhash (4) GEN-PY-04 hash の整数線形形式との等値", async () => {
  const pre = "s = {10, 20, 30}\nx = s.pop()\n";
  assert.equal(await out1(pre + "print(hash(x) == x + 0, hash(x) + 0 == x, hash(x) == x * 1)"), "True True True");
  assert.equal(await out1(pre + "print(hash(x) - 0 == x, hash(x) == x // 1, hash(x) + 1 == x + 1, hash(x) * 1 == x)"), "True True True True");
  // 対照：具体値との比較は分岐依存のまま
  assert.equal(await out1(pre + "print(hash(x) == 10)"), UNK);
});

test("fix82-pyhash (5) GEN-PY-05 変換結果への count", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(pre + "lst = list(s)\nprint(lst.count(x), tuple(s).count(x))"), "0 0");
  assert.equal(await out1(pre + "print(list(s).count(x))"), "0");
  // 全カバー後（確定集合からの変換）
  assert.equal(await out1(pre + "s.update({1, 2, 3})\nprint(list(s).count(x), tuple(s).count(2))"), "1 1");
  // 対照：残余への具体針 count は分岐依存のまま（0 への誤確定をしない）
  assert.equal(await out1(pre + "print(list(s).count(2))"), UNK);
});

test("fix82-pyhash (6) GEN-PY-06 dict.get 経由の針の count／所属", async () => {
  const pre = "d = {1: 10, 2: 20, 3: 30}\ns = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(pre + "print([10, 20, 30].count(d.get(x)), [10, 20, 30].count(d.get(x, 0)))"), "1 1");
  assert.equal(await out1(pre + "print(d.get(x) in (10, 20, 30), d.get(x) in (1, 2, 3))"), "True False");
});

test("fix82-pyhash (7) pyhash 残差 hash(x) == y（二重 pop）", async () => {
  assert.equal(await out1("s = {10, 20, 30}\nx = s.pop()\ny = s.pop()\nprint(hash(x) == y, hash(x) == x, hash(y) == x, hash(x) != y)"), "False True False True");
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\ny = s.pop()\nprint(hash(x) == y)"), "False");
});

test("fix82-pyhash (8) N-1 差へのメンバーシップと変換 count の誤値是正", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";
  assert.equal(await out1(pre + "print(x in d, list(d).count(x))"), "False 0");
  assert.equal(await out1(pre + "print(9 in d)"), "False");
});

test("fix82-pyhash (9) N-2 discard 挟み後の差の等値は分岐依存（具体値で返さない）", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns.discard(1)\nprint({1, 2, 3} - {x} == s)"), UNK);
});

test("fix82-pyhash (10) N-3 素の int pick の hash 自己等値", async () => {
  assert.equal(await out1("s = {10, 20, 30}\nbase = list(s)\nprint(hash(base[0]) == base[0], hash(base[1]) == base[1], hash(base[2]) == base[2])"), "True True True");
  assert.equal(await out1("s = {10, 20, 30}\nbase = list(s)\nprint(hash(base[0]) == base[1])"), "False");
});

test("fix82-pyhash (11) N-4 差の二項複合の要素列消費者", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";
  assert.equal(await out1(pre + "print(len(d | s), len(d & s), sorted(d | {x}))"), "2 2 [1, 2, 3]");
});

test("fix82-pyhash (12) G04-F7-01 全カバー復元後の pop が適用される", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\ny = s.pop()\n";
  assert.equal(await out1(pre + "print(len(s), s == {1, 2, 3} - {y})"), "2 True");
  assert.equal(await out1(pre + "print(s == {1, 2, 3})"), "False");
  // 3 回目の pop・別名経由・copy 経由・後続 update
  assert.equal(await out1(pre + "z = s.pop()\nprint(len(s))"), "1");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nt = s\nt.update({1, 2, 3})\ny = t.pop()\nprint(len(t), len(s))"), "2 2");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\nc = s.copy()\ny = c.pop()\nprint(len(c), len(s))"), "2 3");
  assert.equal(await out1(pre + "s.update({9})\nprint(len(s))"), "3");
  assert.equal(await out1(HD + "s = {HD(1), HD(2), HD(3)}\nx = s.pop()\ns.update({HD(1), HD(2), HD(3)})\ny = s.pop()\nprint(len(s))"), "2");
});

test("fix82-pyhash (13) G05-F7-01 pop pick の自己メンバーシップ", async () => {
  const pre = "s = {10, 20, 30}\nx = s.pop()\n";
  assert.equal(await out1(pre + "print(x in [x], x in (x,), x not in [x])"), "True True False");
  assert.equal(await out1(pre + "y = s.pop()\nprint(x in [y, x])"), "True");
});

test("fix82-pyhash (14) G05-F7-02 全カバー残存集合の集計消費者", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\ns.update({1, 2, 3})\n";
  assert.equal(await out1(pre + "print(sum(s), min(s), max(s))"), "6 1 3");
  assert.equal(await out1(pre + "print(any(s), all(s), bool(s))"), "True True True");
  assert.equal(await out1(pre + "print(sum(frozenset(s)), sum(list(s)))"), "6 6");
  // 対照：カバーなし残余の集計は分岐依存のまま
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(sum(s))"), UNK);
});
