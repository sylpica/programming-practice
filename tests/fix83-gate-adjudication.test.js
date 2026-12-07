import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83 ゲート裁定フィニッシャーの固定テスト
// （両TZゲート第1試行で fail した旧テスト8件の裁定・是正）。
// 7件は製品回帰（バッチ83 の台帳相関再統一 __cw が触った確定性表面で
// 製品が実 CPython 3.12.3 の分岐列挙と乖離）、1件はピン陳腐化
// （fix76 RG-1108(a) の ^ 形。そちらは当該ファイルで追随済み）。
// 製品是正は __cw 規約の延長として3表面に統一した：
//  A. popValContains は __cw 保持集合では代表要素列から確定せず、
//     割当て列挙（cwContains）へ委譲する。
//  B. list／tuple 中継へ相関世界を注記（__cwRelay）し、set()／
//     frozenset() 再構築で要素同一性が保たれる場合に再符号化する。
//  C. 等値・関係の cw 分岐は、世界混在でも pop 残存台帳（__popCands）
//     保持形は従来の残存列挙消費者へ落とす。
// 期待値はすべて実 CPython 3.12.3 の分岐列挙（pop の全候補を列挙し
// 全分岐不変な事実だけを確定値とする）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const outSet = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  return r.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort();
};
const UNK = "実行時に決まる：値";
const REMX = "try:\n    s.remove(x)\n    print('removed')\nexcept KeyError:\n    print('KeyError')";
const REM2 = "try:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')";

test("裁定A: 二項演算子形（|／^）でも pop 戻り値の所属は分岐依存を保つ", async () => {
  // 実分岐集合 {True, False}（x=1 の分岐でのみ再追加／トグルが届く）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s | {1}\nprint(x in s)"), UNK);
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s ^ {1}\nprint(x in s)"), UNK);
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s ^ {2, 9}\nprint(x in s)"), UNK);
  // 併存形（全分岐不変の確定は崩さない）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s | {1, 2, 3}\nprint(x in s)"), "True");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s | {9}\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s & {2, 9}\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s - {2}\nprint(2 in s)\nprint(9 in s)"), "False\nFalse");
  // 併存形：同一性再追加（| {x}）後の remove(2) は全分岐成功し、その後の
  // x in s は分岐依存（x=2 の分岐だけ remove で消える。実分岐集合
  // {True, False}。是正前は True へ過大確定していた）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s | {x}\n" + REM2 + "\nprint(x in s)"), "removed2\n" + UNK);
});

test("裁定B: 二項再代入後のイテラブル経由再構築でも確定不在が保たれる", async () => {
  const base = "s={1,2,3}\nv=s.pop()\ns=s-{2}\n";
  assert.equal(await out1(base + "s=set(list(s))\n" + REM2), "KeyError2");
  assert.equal(await out1(base + "s=set(tuple(s))\n" + REM2), "KeyError2");
  // 併存形：frozenset 経由でも台帳が保たれる（所属は全分岐 False）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s-{2}\nf=frozenset(list(s))\nprint(2 in f)\nprint(x in f)"), "False\nFalse");
  // 併存形：二重 pop 後の再構築でも pop 戻り値は確定不在
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ny=s.pop()\ns=set(list(s))\n" + REMX), "KeyError");
  // 併存形：再構築後の所属分岐依存は未確定のまま
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s^{2,9}\ns=set(tuple(s))\nprint(x in s)"), UNK);
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s|{1}\ns=set(list(s))\nprint(x in s)"), UNK);
  // 併存形：taint（add の候補接触）を挟んでも確定不在は不変
  assert.equal(await out1("s={1,2,3}\nv=s.pop()\ns=s-{2}\ns.add(1)\ns=set(list(s))\n" + REM2 + "\nprint(2 in s)"), "KeyError2\nFalse");
});

test("裁定C: frozenset 変換後の等値も分岐列挙し、選言は崩壊しない", async () => {
  // 実分岐集合 {False, True} を2パスで列挙する
  assert.deepEqual(await outSet("s={1,2,3}\nx=s.pop()\nprint(frozenset(s)==frozenset({1,2}))"), ["False", "True"]);
  assert.deepEqual(await outSet("s={1,2,3}\nx=s.pop()\nprint(frozenset(s)!=frozenset({1,2}))"), ["False", "True"]);
  // 等値選言は全分岐 True（エラーで停止しない）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(frozenset(s)==frozenset({1,2}) or frozenset(s)==frozenset({1,3}) or frozenset(s)==frozenset({2,3}))"), "True");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nf=frozenset(s)\nprint(f==frozenset({1,2}) or f==frozenset({1,3}) or f==frozenset({2,3}))"), "True");
  // 併存形：部分集合関係は全分岐 True で確定
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(frozenset(s)<=frozenset({1,2,3}))"), "True");
});
