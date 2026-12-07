import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 XFUNC-CFN 家族（F11-CFN-01〜05）の固定テスト。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定（pick x は {1,2,3} の
// 全候補で不変であることをオラクル側で確認済み）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\n";
const S2 = "s = {1, 2, 3}\na = s.pop()\nb = s.pop()\n";

test("fix86-cfn CFN-01 入れ子内包の len() 消費者が誤値 0 でなく相関件数を返す", async () => {
  assert.equal(await out1(S + "print(sum(len([w for w in [v] if w == x]) for v in [1,2,3]))"), "1");
  assert.equal(await out1(S + "print(len([w for w in [1,2,3] if w == x]))"), "1");
  assert.equal(await out1(S + "print(sum(len([w for w in [v] if w == x]) for v in [1,2,3]) + len([w for w in [9] if w == x]))"), "1");
});

test("fix86-cfn CFN-02 str.join の一般形（リテラル混在・同一 pick 2要素・2 pick・フィルタ済み源）", async () => {
  assert.equal(await out1(S + "print(''.join([str(x), '!']) == str(x) + '!')"), "True");
  assert.equal(await out1(S + "print(','.join([str(x), str(x)]) == str(x) + ',' + str(x))"), "True");
  assert.equal(await out1(S2 + "print(','.join([str(a), str(b)]) == str(a) + ',' + str(b))"), "True");
  assert.equal(await out1(S + "print(','.join(sorted(str(v) for v in [1,2,3] if v != x)) == ','.join(sorted(str(v) for v in {1,2,3} - {x})))"), "True");
  // 壊さない対照：宣言形と文字列連結の恒等形
  assert.equal(await out1(S + "print(','.join([str(x)]) == str(x))"), "True");
  assert.equal(await out1(S + "print((str(x) + '!') == (str(x) + '!'))"), "True");
});

test("fix86-cfn CFN-03 フィルタ集計の一般形（start 引数・複合条件・変換要素・dict 内包）", async () => {
  assert.equal(await out1(S + "print(sum([v for v in [1,2,3] if v != x], 10) + x)"), "16");
  assert.equal(await out1(S2 + "print(sum([v for v in [1,2,3] if v != a and v != b]) + a + b)"), "6");
  assert.equal(await out1(S + "print(sum(v * v for v in [1,2,3] if v != x) + x * x)"), "14");
  assert.equal(await out1(S + "print(sum({v: v for v in [1,2,3] if v != x}.values()) + x)"), "6");
  // 壊さない対照：宣言形
  assert.equal(await out1(S + "print(sum([v for v in [1,2,3] if v != x]) + x)"), "6");
});

test("fix86-cfn CFN-04 集合内包の変換要素", async () => {
  assert.equal(await out1(S + "print(len({v * 2 for v in [1,2,3] if v != x}))"), "2");
  assert.equal(await out1(S + "print({v * 2 for v in [1,2,3] if v != x} == {2, 4, 6} - {x * 2})"), "True");
  // 壊さない対照：恒等要素の宣言形
  assert.equal(await out1(S + "print(len({v for v in [1,2,3] if v != x}))"), "2");
});

test("fix86-cfn CFN-05 fromkeys 由来 dict の直接アンパック", async () => {
  const M = S + "d = {1, 2, 3} - {x}\nm = dict.fromkeys(d)\n";
  assert.equal(await out1(M + "k1, k2 = m\nprint(k1 + k2 + x)"), "6");
  assert.equal(await out1(M + "k1, k2 = m\nprint(k1 != k2)"), "True");
  assert.equal(await out1(M + "k, *r = m\nprint(len(r))"), "1");
  // 壊さない対照：__cw 集合側の直接アンパック（IT-11）
  assert.equal(await out1(S + "d = {1, 2, 3} - {x}\na, b = d\nprint(a + b + x)"), "6");
});
