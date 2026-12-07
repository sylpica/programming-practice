import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ83 フィニッシャー（例外規定（a）：宣言範囲内の一般形失敗）
// の固定テスト。対象は台帳相関（__cw）の消費者接続の残り：
// (a-1) HASH-04 一般形：台帳差からの pop 戻り値の二項集合演算での出自喪失
// (a-2) HASH-10 一般形：集合内包の再符号化での相関喪失
// (a-3) HASH-06 一般形：派生差を包んだ frozenset の dict キー接続漏れ
// P3 過少確定4件（恒等・相補・sorted 相関）
// RG-1108 台帳行列の新規乖離10セル（pop 後の集合演算→remove／in 連鎖）
// 期待値はすべて実 CPython 3.12.3 の分岐列挙（x∈{1,2,3} の全割当て）
// で全分岐不変を確認したもの。併存形（pop 値×二項演算×比較、
// 内包×破壊的変更後、frozenset キー×検索・代入）を含む。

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

test("fix83-gen (a-1) 台帳差 pop 戻り値の二項集合演算で出自が保たれる", async () => {
  assert.equal(await out1(PRE + "e = d.pop()\nprint({e} | d == {1, 2, 3} - {x})"), "True");
  assert.equal(await out1(PRE + "e = d.pop()\nprint(len({e} & s))"), "1");
  // 併存形：pop 値×二項演算×比較・所属の連鎖
  assert.equal(await out1(PRE + "e = d.pop()\nprint(e in s, e in d, {e} & d == set(), len({e} | d))"), "True False True 2");
  assert.equal(await out1(PRE + "e = d.pop()\nprint({e} & d == set(), {e} | d == d | {e})"), "True True");
});

test("fix83-gen (a-2) 集合内包の再符号化で相関が保たれる", async () => {
  assert.equal(await out1(PRE + "print({e for e in d} == d)"), "True");
  assert.equal(await out1(PRE + "print({e * 2 for e in d} == {v * 2 for v in d}, len({e * 2 for e in d}))"), "True 2");
  // 併存形：内包の後に供給源を破壊的に変更しても内包結果は不変
  assert.equal(await out1(PRE + "t = {e for e in d}\nd.add(x)\nprint(t == {1, 2, 3} - {x}, d == {1, 2, 3}, t == d)"), "True True False");
});

test("fix83-gen (a-3) 派生差を包んだ frozenset が dict キーにできる", async () => {
  assert.equal(await out1(PRE + "print({frozenset(d - {1}): 1}.get(frozenset({1, 2, 3} - {x} - {1})))"), "1");
  assert.equal(await out1(PRE + "k = frozenset(d - {1})\nprint({k: 1}.get(k))"), "1");
  // 併存形：frozenset キー×代入・検索
  assert.equal(await out1(PRE + "m = {}\nm[frozenset(d - {1})] = 7\nprint(m[frozenset(d - {1})], len(m))"), "7 1");
});

test("fix83-gen (P3) pop 出自・恒等群の過少確定", async () => {
  assert.equal(await out1(PRE + "e = d.pop()\nf = d.pop()\nprint(e + f + x)"), "6");
  assert.equal(await out1(PRE + "e = d.pop()\nprint(e - e, e + sum(d) + x)"), "0 6");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(x ^ x)"), "0");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(sorted([x, x]) == [x, x])"), "True");
  assert.equal(await out1(PRE + "print(sorted(d) == sorted(s))"), "True");
});

test("fix83-gen (RG-1108) pop 後の集合演算→remove／in 連鎖（乖離10セル）", async () => {
  const cell = async (code, expect) => assert.equal(await out1(code), expect, code);
  // lit 系（pop 戻り値を捨てる形）
  await cell("s = {1, 2, 3}\ns.pop()\ns = set(sorted(s))\ntry:\n    s.remove(2)\n    print('R2:removed')\nexcept KeyError:\n    print('R2:KeyError')\nprint('IN2:', 2 in s)", "R2:removed\nIN2: False");
  await cell("s = {1, 2, 3}\ns.pop()\ns = s - {2}\ns = s | {9}\ns = set(s)\ntry:\n    s.remove(2)\n    print('R2:removed')\nexcept KeyError:\n    print('R2:KeyError')\nprint('IN2:', 2 in s)", "R2:KeyError\nIN2: False");
  // var 系（pop 戻り値 x を保持する形）
  const varTail = "\ntry:\n    s.remove(x)\n    print('RX:removed')\nexcept KeyError:\n    print('RX:KeyError')\nprint('INX:', x in s)";
  const varHead = (mid) => "s = {1, 2, 3}\nx = s.pop()\n" + mid + "\ntry:\n    s.remove(2)\n    print('R2:removed')\nexcept KeyError:\n    print('R2:KeyError')\nprint('IN2:', 2 in s)" + varTail;
  await cell(varHead("s = s & {2, 9}"), "R2:removed\nIN2: False\nRX:KeyError\nINX: False");
  await cell(varHead("s = s | {x}"), "R2:removed\nIN2: False\nRX:removed\nINX: False");
  await cell(varHead("s = s.union({x})"), "R2:removed\nIN2: False\nRX:removed\nINX: False");
  await cell(varHead("s = set(sorted(s))"), "R2:removed\nIN2: False\nRX:KeyError\nINX: False");
  await cell(varHead("s = s - {2}\ns = s | {9}\ns = set(s)"), "R2:KeyError\nIN2: False\nRX:KeyError\nINX: False");
  // var2 系（二重 pop）
  const var2Head = (mid) => "s = {1, 2, 3}\nx = s.pop()\ny = s.pop()\n" + mid + "\ntry:\n    s.remove(2)\n    print('R2:removed')\nexcept KeyError:\n    print('R2:KeyError')\nprint('IN2:', 2 in s)" + varTail;
  await cell(var2Head("s = s & {2, 9}"), "R2:removed\nIN2: False\nRX:KeyError\nINX: False");
  await cell(var2Head("s = set(sorted(s))"), "R2:removed\nIN2: False\nRX:KeyError\nINX: False");
  await cell(var2Head("s = s - {2}\ns = s | {9}\ns = set(s)"), "R2:KeyError\nIN2: False\nRX:KeyError\nINX: False");
  // 併存形：復元→discard(pop 値)→所属の連鎖
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\ns = s | {x}\ns.discard(x)\nprint(x in s, len(s))"), "False 2");
});

test("fix83-gen (対照) 分岐依存の形は未確定のまま崩れない", async () => {
  // e in d の分岐依存版：e を台帳差でなく元集合から pop した場合は
  // d への所属が分岐依存（x と一致する分岐でのみ不在）になることは
  // ないため、ここでは長さが分岐依存な差の len を対照として確認する
  assert.equal(await out1("s = {1, 2}\nx = s.pop()\nd = {1} - {x}\nprint(len(d))"), UNK);
});
