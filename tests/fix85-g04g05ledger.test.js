import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ85 G-04／G-05／LEDGER 家族の固定テスト（是正できた表面のみ）。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定。
// fin 工程で G04-PY1（変種含む）／PY2／PY3／PY4、G05-1、LEDGER-02
// 残余を追加是正し固定テスト化（report-a2-g04g05ledger.md）。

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

test("fix85-g04g05ledger LEDGER-01 sorted 結果の添字・スライス抽出（CP0 §2.1）", async () => {
  assert.equal(await out1(S + "print(sorted(d)[0] in {1,2,3})"), "True");
  assert.equal(await out1(S + "print(sorted(d)[0] != x)"), "True");
  assert.equal(await out1(S + "print(sorted(d)[0] in {1,2})"), "True");
  assert.equal(await out1(S + "print(sorted(d)[-1] in {2,3})"), "True");
  assert.equal(await out1(S + "print(sorted(d)[0] == sorted(d)[0])"), "True");
  assert.equal(await out1(S + "print(len(sorted(d)[1:]))"), "1");
  assert.equal(await out1(S + "print(len(sorted(d)[:1]))"), "1");
  assert.equal(await out1(S + "lst = sorted(d)\nprint(lst[0] != x)"), "True");
});

test("fix85-g04g05ledger G05-3 reversed() が __cwVals を継承（CP0 §2.1）", async () => {
  assert.equal(await out1(S + "lst = sorted(s)\nprint(list(reversed(lst)) == lst[::-1])"), "True");
});

test("fix85-g04g05ledger G05-2 dict.setdefault のキー相関", async () => {
  assert.equal(await out1(S + "dd = {}\ndd.setdefault(x, 5)\nprint(dd[x])"), "5");
});

test("fix85-g04g05ledger LEDGER-02 __cwDicts の値側消費者（CP0 §2.2）", async () => {
  const M = S + "m = {e: e * 2 for e in d}\n";
  assert.equal(await out1(M + "print(sum(m.values()) + 2 * x)"), "12");
  assert.equal(await out1(M + "print(len(m.items()))"), "2");
  // 相関キー（list(d)[0]）での get／添字は残差（報告に記録）
});

test("fix85-g04g05ledger LEDGER-03 ascii の相関接続", async () => {
  assert.equal(await out1(S + "print(ascii(x) in ('1','2','3'))"), "True");
  assert.equal(await out1(S + "print(ascii(x) == str(x))"), "True");
});

const outs = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  return (r.paths || []).map((p) => p.outputs.map((o) => o.text).join("\n"));
};

test("fix85-g04g05ledger fin G04-PY1 pop 出元集合への add(x) 復元と変種", async () => {
  const P = "s = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(P + "s.add(x)\nprint(s == {1, 2, 3}, s <= {1, 2, 3}, s >= {1, 2, 3})"), "True True True");
  assert.equal(await out1(P + "s.add(x)\nprint({x} <= s, s.issuperset({1}), s.issuperset({1, 2, 3}))"), "True True True");
  assert.equal(await out1(P + "t = s.copy()\nt.add(x)\nprint(t == {1, 2, 3})"), "True"); // G05-1
  assert.equal(await out1(P + "y = s.pop()\ns.add(x)\ns.add(y)\nprint(len(s), s == {1, 2, 3}, sorted(s))"), "3 True [1, 2, 3]");
  // difference_update 後の add 連鎖＋|= 復元（変種）
  assert.equal(await out1(P + "s.difference_update({9})\ns.add(3)\ns.add(2)\ns.add(x)\ns |= {x}\nprint(len(s), s == {1, 2, 3})"), "3 True");
  assert.equal(await out1(P + "s.add(3)\ns.add(x)\nprint(len(s), s == {1, 2, 3})"), "3 True");
});

test("fix85-g04g05ledger fin G04-PY2 条件つき remove で虚偽 KeyError 経路なし", async () => {
  const P = "s = {1, 2, 3}\nx = s.pop()\n";
  const o1 = await outs(P + "try:\n    if 2 in s:\n        s.remove(2)\n    print('ok')\nexcept KeyError:\n    print('KeyError')");
  assert.equal(o1.length, 2);
  assert.ok(o1.every((t) => t === "ok"), JSON.stringify(o1));
  const o2 = await outs(P + "try:\n    r = s.remove(2) if 2 in s else None\n    print('ok')\nexcept KeyError:\n    print('KeyError')");
  assert.equal(o2.length, 2);
  assert.ok(o2.every((t) => t === "ok"), JSON.stringify(o2));
});

test("fix85-g04g05ledger fin G04-PY3 二重 ^= {x} 後の関係層", async () => {
  const P = "s = {1, 2, 3}\nx = s.pop()\n";
  assert.equal(await out1(P + "s ^= {x}\ns ^= {x}\nprint(s <= {1, 2, 3}, s.issubset({1, 2, 3}))"), "True True");
  assert.equal(await out1(P + "s ^= {x}\ns ^= {x}\nprint(len(s), x in s)"), "2 False");
});

test("fix85-g04g05ledger fin G04-PY4 タプル経由の循環同一性", async () => {
  assert.equal(await out1("t = ([],)\nt[0].append(t)\nprint(t[0][0] is t)"), "True");
  assert.equal(await out1(S + "t = ([x],)\nt[0].append(t)\nprint(t[0][1] is t)"), "True");
});

test("fix85-g04g05ledger fin LEDGER-02 残余 相関キーでの .get／添字引きと values 等値", async () => {
  const M = S + "m = {e: e * 2 for e in d}\n";
  assert.equal(await out1(M + "k = list(d)[0]\nprint(m[k] == k * 2)"), "True");
  assert.equal(await out1(M + "k = list(d)[0]\nprint(m.get(k) == k * 2)"), "True");
  assert.equal(await out1(M + "k = sorted(d)[0]\nprint(m[k] == k * 2)"), "True");
  assert.equal(await out1(M + "k = list(d)[0]\nprint(k in m)"), "True");
  assert.equal(await out1(M + "print(sorted(m.values()) == sorted([e * 2 for e in d]))"), "True");
});
