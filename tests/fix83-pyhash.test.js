import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83「fix83-pyhash」の回帰テスト（PYENGINE-HASH 家族、
// 集中ラウンド F8 の担当16件 F8-HASH-01〜16）。
// 是正の中心は構造的再統一：台帳相関を「値の表現そのものに付随する
// 相関世界（__cw）」として保持し、差分系演算・破壊的変更・pop 戻り値・
// union()・反復／集計・frozenset キーの全消費者が単一規約
// （割当てごとの具体世界で判定し再符号化する）を参照する。
// 期待値はすべて実 CPython 3.12.3 の分岐列挙で全分岐不変を確認した。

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
const PRE = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";

test("fix83-pyhash (1) HASH-01 差分系演算が台帳差と残余を素として合成しない", async () => {
  assert.equal(await out1(PRE + "print(len(d - s), len(d ^ s), set(d) == s)"), "0 0 True");
  assert.equal(await out1(PRE + "print(len(d.difference(s)), len(d.symmetric_difference(s)))"), "0 0");
  assert.equal(await out1(PRE + "print((d | {x}) - {x} == d, ((d ^ {x}) ^ {x}) == d)"), "True True");
});

test("fix83-pyhash (2) HASH-02 破壊的変更が後続判定へ反映される", async () => {
  assert.equal(await out1(PRE + "d.add(x)\nprint(d == {1, 2, 3}, d >= {1, 2, 3})"), "True True");
  assert.equal(await out1(PRE + "d.add(9)\nprint(d <= {1, 2, 3}, 9 in d, d.isdisjoint({9}))"), "False True False");
  assert.equal(await out1(PRE + "d.update({x})\nprint(d == {1, 2, 3})"), "True");
  assert.equal(await out1(PRE + "d.clear()\nd.add(7)\nprint(d == {7})"), "True");
  // 別名経由の変更も同一オブジェクトの相関として反映される
  assert.equal(await out1(PRE + "t = d\nt.add(9)\nprint(9 in d, d <= {1, 2, 3})"), "True False");
  // clear 後の再追加では古い相関が残らない
  assert.equal(await out1(PRE + "d.clear()\nd.add(2)\nprint(x in d)"), UNK);
});

test("fix83-pyhash (3) HASH-03 difference_update／-= が相手の相関を引く", async () => {
  assert.equal(await out1("t = {1, 2, 3}\n" + PRE.replace("d = {1, 2, 3} - {x}\n", "") + "t.difference_update({x})\nprint(len(t), t == {1, 2, 3} - {x})"), "2 True");
  assert.equal(await out1("t = {1, 2, 3, 4}\n" + PRE.replace("d = {1, 2, 3} - {x}\n", "") + "t.difference_update(s)\nprint(len(t))"), "2");
  assert.equal(await out1("t = {1, 2, 3, 4}\n" + PRE.replace("d = {1, 2, 3} - {x}\n", "") + "t -= {x}\nprint(len(t), x in t)"), "3 False");
});

test("fix83-pyhash (4) HASH-04 pop 戻り値の出自が相関として保持される", async () => {
  assert.equal(await out1(PRE + "e = d.pop()\nprint(e in {1, 2, 3}, e in s, len(d))"), "True True 1");
});

test("fix83-pyhash (5) HASH-05 {1} - {x} の len／bool は分岐依存で未確定", async () => {
  const pre = "s = {1, 2}\nx = s.pop()\nd = {1} - {x}\n";
  assert.equal(await out1(pre + "print(bool(d), len(d))"), UNK + " " + UNK);
  // 対照：{1, 2} - {x}（x は {1, 2, 3} から）も長さが分岐依存
  assert.equal(await out1(PRE.replace("d = {1, 2, 3} - {x}", "d = {1, 2} - {x}") + "print(len(d))"), UNK);
});

test("fix83-pyhash (6) HASH-06 frozenset（台帳差）が dict キーとして引ける", async () => {
  assert.equal(await out1(PRE + "print({frozenset(d): 1}[frozenset({1, 2, 3} - {x})])"), "1");
  assert.equal(await out1(PRE + "print({frozenset(s): 5}.get(frozenset(d)))"), "5");
});

test("fix83-pyhash (7) HASH-07 union() メソッド形が相関を保つ", async () => {
  assert.equal(await out1(PRE + "print(d.union(s) == d, d.union({x}) == {1, 2, 3})"), "True True");
});

test("fix83-pyhash (8) HASH-08 pop 相関集合からの pop と sorted", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\nd = {x, 9}\ny = d.pop()\n";
  assert.equal(await out1(pre + "print(sorted(d), len(d), y in {1, 2, 3})"), UNK + " 1 " + UNK);
});

test("fix83-pyhash (9) HASH-09 add(x) 復元後の sum／count", async () => {
  assert.equal(await out1(PRE + "d.add(x)\nprint(sum(d), list(d).count(x))"), "6 1");
});

test("fix83-pyhash (10) HASH-10 反復・内包表記・述語集計が相関世界で決まる", async () => {
  assert.equal(await out1(PRE + "print(len([e for e in d]), any(e == x for e in d), all(e in {1, 2, 3} for e in d))"), "2 False True");
  assert.equal(await out1(PRE + "print(len(list(d)), list(d).count(x))"), "2 0");
});

test("fix83-pyhash (11) HASH-11 二重 pop の相関（x と y は相異なる）", async () => {
  const pre = "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nd = {1, 2, 3} - {y}\n";
  assert.equal(await out1(pre + "print(y in d, x in d, len(d))"), "False True 2");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\nprint(y in s, x in s)"), "False False");
});

test("fix83-pyhash (12) HASH-12／13 frozenset 等値と残余差の等値", async () => {
  assert.equal(await out1(PRE + "print(frozenset(d) == frozenset(s), d == frozenset(s), len(frozenset(d)))"), "True True 2");
  assert.equal(await out1(PRE.replace("d = {1, 2, 3} - {x}\n", "") + "print({1, 2, 3} - s == {x}, len({1, 2, 3} - s))"), "True 1");
});

test("fix83-pyhash (13) HASH-14〜16 集計の相補形と index の分岐依存", async () => {
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(sum(s) + x)"), "6");
  assert.equal(await out1(PRE + "print(sum(d) + x, min(d) in (1, 2, 3), max(d) in (1, 2, 3), min(d | {x}), max(d | {x}), sum(d | {x}))"), "6 True True 1 3 6");
  // バッチ83 G-06 是正（G06-2）：元の前提（PRE の d のまま list(d).index(x)）では
  // x は d から除かれているため実 CPython 3.12.3 では全分岐（x=1,2,3）で
  // ValueError が確定し、UNK の根拠にならない（テスト前提の誤り。製品側の
  // 当該表面は候補のまま存続する裁定のため、是正はテスト側のみ）。
  // ここでは d に {1} を和して x のメンバーシップ自体が分岐依存になる構成で測る：
  // 実 CPython 分岐列挙では x=1 の分岐で値 0、x=2,3 の分岐で ValueError となり、
  // 値／エラーの混合分岐であるため UNK が正しい期待になる。
  assert.equal(await out1(PRE + "d = d | {1}\nprint(list(d).index(x))"), UNK);
  // 混合分岐（在る分岐と ValueError の分岐が混在）でも虚偽のエラーにしない
  assert.equal(await out1(PRE + "print(list(d).index(1))"), UNK);
  // discard で変化しない差集合の集計は分岐依存のまま
  assert.equal(await out1(PRE + "d.discard(x)\nprint(len(d), sum(d))"), "2 " + UNK);
});
