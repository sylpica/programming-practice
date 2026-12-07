import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ105 クラスタA2 家族4：AFUZZ-R3／R4、G5-A／B／C。
// refeed（dict(d)／{**d}／copy／items 経由）で削除記録・曖昧記録・
// 条件付き記録が落ち、存在しない世界が確定値として捏造されていた形。
// 期待値は実 CPython 3.12.3 の世界集合（オラクル）に基づく。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const errKinds = (r) => (r.paths || []).filter((p) => p.error).map((p) => String(p.error.message || p.error).split("：")[0]);
const UNK = "実行時に決まる：値";

test("fix105-a2 R3 setdefault 衝突世界の既存値を get が落とさない", async () => {
  const head = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = {x: 'a'}",
    "d.setdefault(u, 'b')",
  ].join("\n");
  const r = await run(head + "\nprint(d.get(u, 'D'))");
  assert.ok(r.paths.length >= 1);
  // 従来は 'b' 単一確定（u==x 世界の既存値 'a' を喪失）。候補保持の確認は消費者形で行う
  const r2 = await run(head + "\nprint(d.get(u, 'D') in ('a', 'b'))");
  assert.ok(outTexts(r2).length >= 1);
  assert.ok(outTexts(r2).every((t) => t === "True"), JSON.stringify(outTexts(r2)));
  assert.ok(!outTexts(r).every((t) => t === "b"), JSON.stringify(outTexts(r)));
});

test("fix105-a2 R4 del × refeed(dict(d)) の len が '1' 単一確定にならない", async () => {
  const code = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = {x: 'a', u: 'b'}",
    "del d[x]",
    "print(len(dict(d)))",
  ].join("\n");
  const r = await run(code);
  assert.ok(outTexts(r).includes(UNK), JSON.stringify(outTexts(r)));
  assert.ok(!outTexts(r).every((t) => t === "1"), JSON.stringify(outTexts(r)));
});

test("fix105-a2 G5-B 削除記録 × refeed で捏造 KeyError パスが出ない", async () => {
  const code = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = {x: 'a', u: 'b'}",
    "del d[x]",
    "d2 = dict(d)",
    "print(d2.get(u, 'none'))",
  ].join("\n");
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], JSON.stringify(errKinds(r)));
  assert.ok(outTexts(r).length >= 1);
});

test("fix105-a2 G5-C 削除後の dict(d)／{**d} で所属の世界が脱落しない", async () => {
  const head = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = {x: 'a', u: 'b'}",
    "del d[x]",
  ].join("\n");
  for (const tail of ["d = dict(d)", "d = {**d}"]) {
    const r = await run(head + "\n" + tail + "\nprint(u in d)");
    assert.ok(outTexts(r).includes(UNK), tail + " " + JSON.stringify(outTexts(r)));
    assert.ok(!outTexts(r).every((t) => t === "True"), tail);
  }
});

test("fix105-a2 G5-A setdefB refeed の len に空世界パス（0／1）が出ない", async () => {
  const code = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = {}",
    "d.setdefault(x, 'a')",
    "d.setdefault(u, 'b')",
    "d.setdefault(5, 'c')",
    "e = {}",
    "for k in d:",
    "    e[k] = d[k]",
    "d = e",
    "print(len(d))",
  ].join("\n");
  const r = await run(code);
  // オラクル len∈{2,3}。従来は反復回数列挙で 1／0 の捏造パスが出た
  assert.ok(outTexts(r).length >= 1);
  assert.ok(outTexts(r).every((t) => t === UNK), JSON.stringify(outTexts(r)));
});

test("fix105-a2 G5-A defaultdict 版 refeed の len に捏造パスが出ない", async () => {
  const code = [
    "from collections import defaultdict",
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "d = defaultdict(int)",
    "d[x] = 1",
    "d[u] = 2",
    "d[5] = 3",
    "del d[x]",
    "e = {}",
    "for k in d:",
    "    e[k] = d[k]",
    "d = e",
    "print(len(d))",
  ].join("\n");
  const r = await run(code);
  // オラクル len∈{1,2}。従来は 1／0 の捏造パスが出た
  assert.ok(outTexts(r).length >= 1);
  assert.ok(outTexts(r).every((t) => t === UNK), JSON.stringify(outTexts(r)));
});

test("fix105-a2 G5-A set 版 refeed の len に捏造パスが出ない", async () => {
  const code = [
    "s = {1, 2, 3}",
    "x = s.pop()",
    "u = int(input())",
    "t = {x, u, 5}",
    "t.discard(u)",
    "e = set()",
    "for k in t:",
    "    e.add(k)",
    "t = e",
    "print(len(t))",
  ].join("\n");
  const r = await run(code);
  assert.ok(outTexts(r).length >= 1);
  assert.ok(outTexts(r).every((t) => t === UNK), JSON.stringify(outTexts(r)));
});
