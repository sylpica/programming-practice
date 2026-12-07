import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ78 フィニッシャー「fix78-rgfix」の回帰テスト
// （verify-matrix が検出した宣言範囲内の回帰2件の是正）:
// 1. RG-1108 pop 台帳行列の乖離12セル（|／union({x}) 系4セルと
//    ^ 系8セル）。期待値は実 CPython 3.12.3 の分岐シミュレーション
//    （pop の全選択肢を列挙し、行単位の全分岐不変値を確定値とする）
//    に基づく。全分岐不変の行は完全一致で固定し、分岐依存の行
//    （^ 系の R2 行）はバリアント内の値であることだけを固定する。
// 2. ChainMap 遅延 values ビューへの所属判定（13 in cm.values()）が
//    解決・実体化を経ずに無発火 False を返していた値誤り。
//    実 CPython 3.12.3 の実測（計数つき）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};

const TAIL =
  "try:\n    s.remove(2)\n    print('R2:removed')\nexcept KeyError:\n    print('R2:KeyError')\n" +
  "print('IN2:', 2 in s)\n" +
  "try:\n    s.remove(x)\n    print('RX:removed')\nexcept KeyError:\n    print('RX:KeyError')\n" +
  "print('INX:', x in s)";

// | 系: s | {x} / union({x}) は pop した値を同一性で戻すため集合は
// {1,2,3} に確定し、remove(2) も remove(x) も全分岐で成功する
// （全行が全分岐不変）。
test("RG-1108 | 系4セル: pop 戻り値の同一性再追加後は remove(2) が分岐しない", async () => {
  const heads = [
    "s = {1, 2, 3}\nx = s.pop()\ns = s | {x}\n",
    "s = {1, 2, 3}\nx = s.pop()\ns.add(1)\ns = s | {x}\n",
    "s = {1, 2, 3}\nx = s.pop()\ns = s.union({x})\n",
    "s = {1, 2, 3}\nx = s.pop()\ns.add(1)\ns = s.union({x})\n",
  ];
  for (const h of heads) {
    assert.equal(await out1(h + TAIL), "R2:removed\nIN2: False\nRX:removed\nINX: False", h);
  }
});

// ^ 系: s ^ {2,9} 後は、remove(2) の成否によらず remove(x) は
// 全分岐で KeyError（x=2 の分岐では 2 がトグルで戻るが remove(2) が
// 先に取り除き、それ以外の分岐では x の値自体がトグルで消える）。
// RX／INX 行は全分岐不変。R2 行は分岐依存のためバリアント内である
// ことだけを固定する。
test("RG-1108 ^ 系8セル: 先行 remove(2) との相関で remove(x) は全分岐 KeyError", async () => {
  const heads = [
    "s = {1, 2, 3}\nx = s.pop()\ns = s ^ {2, 9}\n",
    "s = {1, 2, 3}\nx = s.pop()\ns = s.symmetric_difference({2, 9})\n",
    "s = {1, 2, 3}\nx = s.pop()\ns ^= {2, 9}\n",
    "s = {1, 2, 3}\nx = s.pop()\ns.symmetric_difference_update({2, 9})\n",
    "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\ns = s ^ {2, 9}\n",
    "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\ns = s.symmetric_difference({2, 9})\n",
    "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\ns ^= {2, 9}\n",
    "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\ns.symmetric_difference_update({2, 9})\n",
  ];
  for (const h of heads) {
    const r = await run(h + TAIL);
    assert.deepEqual(errors(r), [], h);
    assert.equal(r.paths.length, 1, h);
    const lines = r.paths[0].outputs.map((o) => o.text);
    assert.ok(lines[0] === "R2:removed" || lines[0] === "R2:KeyError", h + " R2 variant: " + lines[0]);
    assert.equal(lines[1], "IN2: False", h);
    assert.equal(lines[2], "RX:KeyError", h);
    assert.equal(lines[3], "INX: False", h);
  }
});

// 対照: ^ 系でも remove(2) を挟まなければ remove(x) は分岐依存の
// まま（確定 KeyError に倒してはいけない）。x in s も未確定表示。
test("RG-1108 対照: remove(2) を挟まない ^ 形では pop 戻り値の所属は未確定のまま", async () => {
  assert.equal(
    await out1("s = {1, 2, 3}\nx = s.pop()\ns = s ^ {2, 9}\nprint(x in s)"),
    "実行時に決まる：値"
  );
});

const CDEF =
  "class C:\n    n = 0\n    e = 0\n    def __init__(self, v):\n        self.v = v\n" +
  "    def __hash__(self):\n        C.n += 1\n        return 42\n" +
  "    def __eq__(self, o):\n        C.e += 1\n        return isinstance(o, C) and self.v == o.v\n" +
  "    def __repr__(self):\n        return 'C' + str(self.v)\n";
const CMIMP = "from collections import ChainMap\n";

test("values 所属判定: 遅延 values ビューは解決して判定する（F3 形・ヒット）", async () => {
  // 実 CPython 3.12.3: 1 4 True（発火あり True）
  const code = CDEF + CMIMP +
    "cm = ChainMap({C(3): 13}, {C(3): 13, C(4): 14})\nC.n = 0\nC.e = 0\n" +
    "r = 13 in cm.values()\nprint(C.n, C.e, r)";
  assert.equal(await out1(code), "1 4 True");
});

test("values 所属判定: 遅延 values ビューは解決して判定する（G 形・ミス）", async () => {
  // 実 CPython 3.12.3: 4 11 False
  const code = CDEF + CMIMP +
    "cm = ChainMap({C(1): 10, C(2): 20}, {C(2): 200, C(3): 30})\nC.n = 0\nC.e = 0\n" +
    "r = 13 in cm.values()\nprint(C.n, C.e, r)";
  assert.equal(await out1(code), "4 11 False");
});

test("values 所属判定: 素値でも遅延 values ビューの in／not in が実物どおり", async () => {
  const pre = CMIMP + "cm = ChainMap({'a': 13}, {'b': 14})\n";
  assert.equal(await out1(pre + "print(13 in cm.values(), 99 in cm.values(), 99 not in cm.values())"), "True False True");
  // 所属判定の後にビューを反復してもライブ性・内容は不変
  assert.equal(await out1(pre + "print(13 in cm.values())\nprint(sorted(cm.values()))"), "True\n[13, 14]");
});
