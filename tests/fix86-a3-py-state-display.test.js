import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 レーンA3（Python 状態系列＋表示モデル）の固定テスト。
// 対象: G04-F11-PY1〜PY5。期待値は全て実 CPython 3.12.3 の一次実測。
// 不変量系列は「pop の全候補で一致する値」だけを期待値にしている
// （G-04 の不変量基準と同じ）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const P = "s = {1, 2, 3}\nx = s.pop()\ndd = {1: 10, 2: 20, 3: 30}\n";
const R = "s = {1, 2, 3}\nx = s.pop()\ns.add(x)\n";

/* ---- PY1: 辞書格納経路（全経路）が pop 由来キーに幽霊エントリを作らない ---- */
test("PY1 setdefault は既存キーへの上書き（len 3・既存値を保持）", async () => {
  assert.equal(await out1(P + "print(dd.setdefault(x, 99) in (10, 20, 30), len(dd))"), "True 3");
});
test("PY1 添字代入は既存キーへの上書き（len 3・dd[x] は新値）", async () => {
  assert.equal(await out1(P + "dd[x] = 7\nprint(len(dd), dd[x])"), "3 7");
});
test("PY1 update（dict 源）は既存キーへの上書き", async () => {
  assert.equal(await out1(P + "dd.update({x: 7})\nprint(len(dd), dd[x])"), "3 7");
});
test("PY1 update（組列源）は既存キーへの上書き", async () => {
  assert.equal(await out1(P + "dd.update([(x, 7)])\nprint(len(dd), dd[x])"), "3 7");
});
test("PY1 update（新規キー側）: 候補と重ならない辞書では通常の追加", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ndd = {9: 90}\ndd.update({x: 7})\nprint(len(dd), dd[x], dd[9])"), "2 7 90");
});
test("PY1 dict() 構築（組列源の相関キー）", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nnd = dict([(x, 7)])\nprint(len(nd), nd[x])"), "1 7");
});
test("PY1 リテラルマージ {**dd, x: 7}", async () => {
  assert.equal(await out1(P + "m = {**dd, x: 7}\nprint(len(m), m[x])"), "3 7");
});
test("PY1 2つの pop キーの連続代入（担体の軸拡張）", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\ndd = {1: 10, 2: 20, 3: 30}\ndd[x] = 7\ndd[y] = 8\nprint(len(dd))"), "3");
});
test("PY1 代入後の get／pop 連鎖", async () => {
  assert.equal(await out1(P + "dd[x] = 7\nprint(dd.get(x), len(dd), dd.pop(x), len(dd))"), "7 3 7 2");
});

/* ---- PY4: 読み取り・削除と3連続 pop 後の不変量 ---- */
test("PY4 dd.pop(x, -1) の戻り値の所属と len", async () => {
  assert.equal(await out1(P + "print(dd.pop(x, -1) in (10, 20, 30))\nprint(len(dd))"), "True\n2");
});
test("PY4 dd.pop(x)（既定値なし・全候補ヒット）", async () => {
  assert.equal(await out1(P + "print(dd.pop(x) in (10, 20, 30), len(dd))"), "True 2");
});
test("PY4 del dd[x] 後の len", async () => {
  assert.equal(await out1(P + "del dd[x]\nprint(len(dd))"), "2");
});
test("PY4 3連続 pop 後の空集合への ^= {x}", async () => {
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nx = s.pop()\nprint(len(s))\ns ^= {x}\nprint(len(s), x in s)"), "0\n1 True");
});
test("PY4 3連続 pop 後の symmetric_difference_update／union", async () => {
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nx = s.pop()\ns.symmetric_difference_update({x})\nprint(len(s))"), "1");
  assert.equal(await out1("s = {1, 2, 3}\na = s.pop()\nb = s.pop()\nx = s.pop()\nprint(len(s | {x}))"), "1");
});

/* ---- PY2: add 復元後の再 pop／add で要素が増殖しない ---- */
test("PY2 復元→再 pop→add→add の len は 3", async () => {
  assert.equal(await out1(R + "y = s.pop()\ns.add(y)\ns.add(x)\nprint(len(s))"), "3");
});
test("PY2 復元後の集合は {1, 2, 3} と等しい", async () => {
  assert.equal(await out1(R + "print(s == {1, 2, 3}, len(s & {1, 2, 3}))"), "True 3");
});
test("PY2 復元後の remove／discard は決定的", async () => {
  assert.equal(await out1(R + "s.remove(x)\nprint(len(s))"), "2");
  assert.equal(await out1(R + "s.discard(x)\nprint(len(s), len(s & {1, 2, 3}))"), "2 2");
});

/* ---- PY3: difference_update が復元済み集合の要素相関を破壊しない ---- */
test("PY3 difference_update({x}) 後の相関（& の len・等値）", async () => {
  assert.equal(await out1(R + "s.difference_update({x})\nprint(len(s), len(s & {1, 2, 3}))"), "2 2");
  assert.equal(await out1(R + "s.difference_update({x})\nprint(s == {1, 2, 3} - {x})"), "True");
});
test("PY3 discard 経路との一致", async () => {
  assert.equal(await out1(R + "s.discard(x)\nprint(len(s), len(s & {1, 2, 3}))"), "2 2");
});
test("PY3 intersection メソッド形・intersection_update 形", async () => {
  assert.equal(await out1(R + "print(len(s.intersection({1, 2, 3})))"), "3");
  assert.equal(await out1(R + "s.intersection_update({1, 2, 3})\nprint(len(s))"), "3");
});
test("PY3 復元済み集合への二項演算（&／|／-／^ の全表面）", async () => {
  assert.equal(await out1(R + "print(len(s & {x}))"), "1");
  assert.equal(await out1(R + "print(len(s | {x}))"), "3");
  assert.equal(await out1(R + "print(len(s - {x}))"), "2");
  assert.equal(await out1(R + "print(len(s ^ {x}))"), "2");
  assert.equal(await out1(R + "print(len(s - {1}))"), "2");
});
test("PY3 破壊的複数引数・対象側相関のみの更新", async () => {
  assert.equal(await out1(R + "s.difference_update({1}, {2})\nprint(len(s))"), "1");
  assert.equal(await out1(R + "s.difference_update({1}, {2}, {3})\nprint(len(s))"), "0");
  assert.equal(await out1(R + "s.difference_update({1})\nprint(len(s))"), "2");
  assert.equal(await out1(R + "s.intersection_update({1, 2, 3}, {2, 3})\nprint(len(s))"), "2");
  assert.equal(await out1(R + "s.symmetric_difference_update({9})\nprint(len(s))"), "4");
  assert.equal(await out1(R + "s.update({x})\nprint(len(s))"), "3");
  assert.equal(await out1(R + "s |= {x}\nprint(len(s))"), "3");
});
test("PY3 不変でない形は未確定のまま（対照）", async () => {
  // 実 CPython 3.12.3 実測: x=1 のとき len 2、x=2,3 のとき len 1（不変でない）
  assert.equal(await out1(R + "print(len(s - {x} - {1}))"), "実行時に決まる：値");
});

/* ---- PY5: 表示モデル（CP0-1）repr／str 行列（実 CPython 3.12.3 実測） ---- */
const DISP = [
  ["list 自己参照 repr", "a = []\na.append(a)\nprint(repr(a))", "[[...]]"],
  ["list 自己参照 str／print", "a = []\na.append(a)\nprint(a)", "[[...]]"],
  ["dict 値位置の自己参照 repr", "d = {}\nd['self'] = d\nprint(repr(d))", "{'self': {...}}"],
  ["dict 値位置の自己参照 str", "d = {}\nd['self'] = d\nprint(d)", "{'self': {...}}"],
  ["tuple 要素（list 経由）repr", "t = ([],)\nt[0].append(t)\nprint(repr(t))", "([(...)],)"],
  ["tuple 要素 str", "t = ([],)\nt[0].append(t)\nprint(t)", "([(...)],)"],
  ["相互参照 list-list repr", "b = []\nc = [b, b]\nb.append(c)\nprint(repr(b))", "[[[...], [...]]]"],
  ["相互参照（相手側）repr", "b = []\nc = [b, b]\nb.append(c)\nprint(repr(c))", "[[[...]], [[...]]]"],
  ["dict-list 相互参照 repr", "d = {}\nl = [d]\nd['l'] = l\nprint(repr(d))", "{'l': [{...}]}"],
  ["dict-list 相互参照（list 側）repr", "d = {}\nl = [d]\nd['l'] = l\nprint(repr(l))", "[{'l': [...]}]"],
  ["自己参照 list の二重出現 repr", "a = []\na.append(a)\nprint(repr([a, a]))", "[[[...]], [[...]]]"],
  ["2段循環 repr", "e = []\nf = [e]\ne.append(f)\nprint(repr(e))", "[[[...]]]"],
  ["f文字列 !r", "a = []\na.append(a)\nprint(f'{a!r}')", "[[...]]"],
  ["ascii()", "a = []\na.append(a)\nprint(ascii(a))", "[[...]]"],
  ["非循環の深い入れ子（深さ12）は打ち切らない", "x = 1\nfor i in range(12):\n    x = [x]\nprint(repr(x))", "[[[[[[[[[[[[1]]]]]]]]]]]]"],
  ["非循環の深い dict 入れ子は打ち切らない", "d = {}\ncur = d\nfor i in range(5):\n    cur['k'] = {}\n    cur = cur['k']\nprint(repr(d))", "{'k': {'k': {'k': {'k': {'k': {}}}}}}"],
  ["frozenset の深い入れ子 repr", "f = frozenset({frozenset({frozenset({frozenset({1})})})})\nprint(repr(f))", "frozenset({frozenset({frozenset({frozenset({1})})})})"],
  ["list 内の深い frozenset repr", "f = frozenset({frozenset({frozenset({frozenset({1})})})})\nprint(repr([[[[f]]]]))", "[[[[frozenset({frozenset({frozenset({frozenset({1})})})})]]]]"],
  ["循環構造の等値（既存ピンの保持）", "a = []\na.append(a)\nprint(a == a)", "True"],
];
for (const [name, code, expect] of DISP) {
  test("PY5 " + name, async () => { assert.equal(await out1(code), expect); });
}
