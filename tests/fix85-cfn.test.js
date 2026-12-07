import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ85 XFUNC-CFN 家族の固定テスト（是正できた表面のみ）。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定。
// fin 工程で CFN-01／02／03 残余／04〜09、IT-11 残余、CT-01 残余を
// 追加是正し固定テスト化（report-a2-cfn.md）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";

test("fix85-cfn CFN-03 bool() が pick 相関に接続", async () => {
  assert.equal(await out1(S + "print(bool(x))"), "True");
  // bool(sum(v for v in [x])) はジェネレータ集計側の残差（報告に記録）
});

test("fix85-cfn 送り #3 sorted(d).count(針) が合同走査に接続", async () => {
  assert.equal(await out1(S + "print(sorted(d).count(9))"), "0");
  assert.equal(await out1(S + "print(sorted(d).count(x))"), "0");
  assert.equal(await out1(S + "print(tuple(sorted(d)).count(x))"), "0");
  assert.equal(await out1(S + "print(sorted(d).count(9) + sorted(d).count(x))"), "0");
});

test("fix85-cfn 送り 2b dict 添字引き {...}[v] が .get と同じ相関で引ける", async () => {
  const V = S + "v = [1,2,3][[1,2,3].index(x)]\n";
  assert.equal(await out1(V + "print({1:10,2:20,3:30}[v] == x * 10)"), "True");
  assert.equal(await out1(V + "print({1:10,2:20,3:30}[v] in (10,20,30))"), "True");
  assert.equal(await out1(S + "i = [1,2,3].index(x)\nv = [1,2,3][i]\nprint({1:10,2:20,3:30}[v] == x * 10)"), "True");
});

test("fix85-cfn IT-11 __cw 集合の直接アンパック（式直接形・星付き含む）", async () => {
  assert.equal(await out1(S + "a, b = d\nprint(a + b + x)"), "6");
  assert.equal(await out1(S + "a, b = d\nprint(a != b)"), "True");
  assert.equal(await out1(S + "a, b = d\nprint({a, b} == d)"), "True");
  assert.equal(await out1(S + "a, b = {1,2,3} - {x}\nprint(a + b + x)"), "6");
  assert.equal(await out1(S + "a, *r = d\nprint(len(r))"), "1");
});

test("fix85-cfn CT-01 dict.fromkeys 由来 dict の直接反復（sorted 経由）", async () => {
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(sorted(m) == sorted(d))"), "True");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(m.copy() == m)"), "True");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(m.get(9, 'z'))"), "z");
  // for 形（P2 相当だったパス分断・ハンドラ上限も解消）
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nc = 0\nt = 0\nfor k in m:\n    c += 1\n    t += k\nprint(c, t + x)"), "2 6");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(sum(m) + x)"), "6");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(min(m) + max(m) + x)"), "6");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(sorted([k for k in m]) == sorted(d))"), "True");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(len(list(m.items())))"), "2");
});

test("fix85-cfn fin CFN-01 循環 dict（キー位置含む）の等値：位置×順序×表面の全組合せ", async () => {
  // 期待値は実 CPython 3.12.3 実測（全組合せ：self=True、別体 ==/!= は RecursionError）
  for (const pos of ["key", "val"]) {
    for (const order of ["cf", "cl"]) {
      const mk = (nm) => {
        const cyc = `${nm}['self'] = ${nm}\n`;
        const oth = pos === "key" ? `${nm}[x] = 1\n` : `${nm}['v'] = x\n`;
        return `${nm} = {}\n` + (order === "cf" ? cyc + oth : oth + cyc);
      };
      const prog = S + mk("a") + mk("b");
      assert.equal(await out1(prog + "print(a == a)"), "True", `${pos}/${order} self`);
      assert.equal(await out1(prog + "try:\n    print(a == b)\nexcept RecursionError:\n    print('RE')"), "RE", `${pos}/${order} cross`);
      assert.equal(await out1(prog + "try:\n    print(a != b)\nexcept RecursionError:\n    print('RE')"), "RE", `${pos}/${order} ne`);
    }
  }
  assert.equal(await out1(S + "a = {}\na[x] = 1\na['self'] = a\nprint(a[x], x in a)"), "1 True");
});

test("fix85-cfn fin CFN-02 循環 dict の所属・count・index 表面", async () => {
  const C = S + "a = {}\na['v'] = 5\na['self'] = a\nb = {}\nb['v'] = 5\nb['self'] = b\n";
  for (const expr of ["a in [b]", "a not in [b]", "[b].count(a)", "[b].index(a)", "a in (b,)"]) {
    assert.equal(await out1(C + `try:\n    print(${expr})\nexcept RecursionError:\n    print('RE')`), "RE", expr);
  }
  assert.equal(await out1(C + "print(a in [a])"), "True");
});

test("fix85-cfn fin CFN-03 残余 bool(sum(...)) が相関に接続", async () => {
  assert.equal(await out1(S + "print(bool(sum(v for v in [x])))"), "True");
  assert.equal(await out1(S + "print(bool(sum([x])))"), "True");
});

test("fix85-cfn fin CFN-04 any の相関フィルタ", async () => {
  assert.equal(await out1(S + "print(any(v == x for v in [1,2,3]))"), "True");
  assert.equal(await out1(S + "print(any([v == x for v in [1,2,3]]))"), "True");
});

test("fix85-cfn fin CFN-05 フィルタ内包・ジェネレータの集計", async () => {
  assert.equal(await out1(S + "print(sum([v for v in [1,2,3] if v != x]) + x)"), "6");
  assert.equal(await out1(S + "print(sum(v for v in [1,2,3] if v != x) + x)"), "6");
});

test("fix85-cfn fin CFN-06 集合内包フィルタと sorted フィルタの内容等値", async () => {
  assert.equal(await out1(S + "print(len({v for v in [1,2,3] if v != x}))"), "2");
  assert.equal(await out1(S + "print({v for v in [1,2,3] if v != x} == {1,2,3} - {x})"), "True");
  assert.equal(await out1(S + "print(sorted([v for v in [1,2,3] if v != x]) == sorted({1,2,3} - {x}))"), "True");
});

test("fix85-cfn fin CFN-07 str.join の文字列化相関", async () => {
  assert.equal(await out1(S + "print(','.join([str(x)]) == str(x))"), "True");
  assert.equal(await out1(S + "print(','.join(str(v) for v in [x]) == str(x))"), "True");
});

test("fix85-cfn fin CFN-08 range フィルタ内包の index 注記接続", async () => {
  assert.equal(await out1(S + "print(len([v for v in range(3) if v == [1,2,3].index(x)]))"), "1");
  assert.equal(await out1(S + "i = [1,2,3].index(x)\nprint(len([v for v in range(3) if v == i]))"), "1");
});

test("fix85-cfn fin CFN-09 入れ子内包の集計", async () => {
  assert.equal(await out1(S + "print(sum(sum(1 for w in [v] if w == x) for v in [1,2,3]))"), "1");
});

test("fix85-cfn fin IT-11 list／sorted 経由アンパックの位置相関", async () => {
  assert.equal(await out1(S + "a, b = list(d)\nprint(a + b + x)"), "6");
  assert.equal(await out1(S + "a, b = list(d)\nprint({a, b} == d)"), "True");
  assert.equal(await out1(S + "a, b = sorted(d)\nprint(a + b + x)"), "6");
  assert.equal(await out1(S + "a, b = sorted(d)\nprint(a < b)"), "True");
  assert.equal(await out1(S + "a, b = sorted(d)\nprint({a, b} == d)"), "True");
});

test("fix85-cfn fin CT-01 残余 fromkeys 由来 dict の所属と values", async () => {
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(x in m)"), "False");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(9 in m)"), "False");
  assert.equal(await out1(S + "m = dict.fromkeys(d)\nprint(list(m.values()))"), "[None, None]");
  assert.equal(await out1(S + "m = dict.fromkeys(d, 7)\nprint(list(m.values()))"), "[7, 7]");
});
