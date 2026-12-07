import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族9: 派生値・未知 frozenset の相関喪失
// （F22-HK-01〜04）。期待値は実 CPython 3.12.3 の世界列挙:
// u は任意の整数で、合成形の各項は同じ u へ相関するため、
// 到達可能な合計は {0, 2} のみ（1 は到達不能値の捏造）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outSet = (r) => [...new Set((r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text)))].sort();
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);

const sumForm = async (code) => {
  const r = await run(code);
  assert.deepEqual(errKinds(r), [], code);
  assert.deepEqual(outSet(r), ["0", "2"], code + " -> " + JSON.stringify(outSet(r)));
};

test("fix98-a1 HK-01 派生キー get（float／str）は原子条件で相関する", async () => {
  await sumForm("u = int(input())\nd = {float(u): 'a'}\nprint((1 if d.get(5.0, 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nd = {str(u): 'a'}\nprint((1 if d.get('5', 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  // 構築経路（setitem／dict()）でも同じく相関する
  await sumForm("u = int(input())\nd = {}\nd[float(u)] = 'a'\nprint((1 if d.get(5.0, 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nd = dict([(str(u), 'a')])\nprint((1 if d.get('5', 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  // 既定値なし形
  await sumForm("u = int(input())\nd = {float(u): 'a'}\nprint((1 if d.get(5.0) == 'a' else 0) + (1 if u == 5 else 0))");
});

test("fix98-a1 HK-01 二重派生タプルの列等値（C08）と派生値の集合所属（C09）", async () => {
  await sumForm("u = int(input())\nprint((1 if [(u, u * 2)] == [(5, 10)] else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nprint((1 if u * 2 in {10, 4} else 0) + (1 if u == 5 or u == 2 else 0))");
  // 3要素の選言・not in の連言も相関する
  await sumForm("u = int(input())\nprint((1 if u * 2 in {10, 4, 6} else 0) + (1 if u == 5 or u == 2 or u == 3 else 0))");
  const r = await run("u = int(input())\nprint((1 if u * 2 not in {10, 4} else 0) + (1 if u == 5 or u == 2 else 0))");
  assert.deepEqual(outSet(r), ["1"]);
});

test("fix98-a1 HK-02 未知 frozenset キー／所属は原子条件で相関する", async () => {
  await sumForm("u = int(input())\nd = {frozenset({(u, 1)}): 'a'}\nprint((1 if d.get(frozenset({(5, 1)}), 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nprint((1 if frozenset({u}) in [frozenset({5}), frozenset({9})] else 0) + (1 if u == 5 or u == 9 else 0))");
  await sumForm("from collections import ChainMap\nu = int(input())\nd = ChainMap({frozenset({u}): 1})\nprint((1 if d.get(frozenset({5}), 0) == 1 else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nd = {(frozenset({u}), 2): 'a'}\nprint((1 if d.get((frozenset({5}), 2), 'z') == 'a' else 0) + (1 if u == 5 else 0))");
  // dict 系ネイティブ所有者の frozenset キーも同じく相関する
  await sumForm("from collections import OrderedDict\nu = int(input())\nd = OrderedDict({frozenset({u}): 'a'})\nprint((1 if d.get(frozenset({5}), 'z') == 'a' else 0) + (1 if u == 5 else 0))");
});

test("fix98-a1 HK-03 list／tuple 引数 intersection の基数帰着", async () => {
  await sumForm("u = int(input())\nr = {(u, 1)}.intersection([(5, 1)])\nprint((1 if len(r) == 1 else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nr = {(u, 1)}.intersection(((5, 1),))\nprint((1 if len(r) == 1 else 0) + (1 if u == 5 else 0))");
});

test("fix98-a1 HK-04 discard 派生引数の基数注記と集合等値消費者", async () => {
  await sumForm("u = int(input())\nst = {10, 9}\nst.discard(u * 2)\nprint((1 if len(st) == 1 else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nst = {5, 9}\nst.discard(u)\nprint((1 if st == {9} else 0) + (1 if u == 5 else 0))");
  await sumForm("u = int(input())\nst = {5, 9}\nst.discard(u)\nprint((1 if st == {5} else 0) + (1 if u == 9 else 0))");
  // 全要素形は原子不一致の連言へ帰着し、補完項と必ず相殺する
  const r = await run("u = int(input())\nst = {5, 9}\nst.discard(u)\nprint((1 if st == {5, 9} else 0) + (1 if u == 5 or u == 9 else 0))");
  assert.deepEqual(outSet(r), ["1"]);
});

test("fix98-a1 HK 隣接形: 未確定のままであるべき形は誤値化しない", async () => {
  // 派生キーが2つある形は単一帰着できないため未確定のまま
  const r1 = await run("u = int(input())\nd = {float(u): 'a', str(u): 'b'}\nprint(d.get(5.0, 'z'))");
  assert.ok(outSet(r1).some((t) => t.includes("実行時に決まる")), JSON.stringify(outSet(r1)));
  // 素 UNK 原子キーの get は既存契約どおり未確定のまま
  const r2 = await run("u = int(input())\nd = {u: 'a'}\nprint(d.get(5, 'z'))");
  assert.ok(outSet(r2).some((t) => t.includes("実行時に決まる")), JSON.stringify(outSet(r2)));
  // 未確定ペアが2組ある intersection は基数帰着しない
  const r3 = await run("u = int(input())\nr = {(u, 1), (u, 2)}.intersection([(5, 1), (5, 2)])\nprint(len(r))");
  assert.ok(outSet(r3).some((t) => t.includes("実行時に決まる")), JSON.stringify(outSet(r3)));
  // 別原子への条件とは相関しない（1 が正しく到達可能）
  const r4 = await run("u = int(input())\nv = int(input())\nprint((1 if u * 2 in {10, 4} else 0) + (1 if v == 5 else 0))");
  assert.deepEqual(outSet(r4), ["0", "1", "2"]);
});
