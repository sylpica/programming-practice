import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 G-05 検出3件の固定テスト。
// G05-1: list 担体の .copy() と + 連結が担体を保持する。
// G05-2: 二世代目担体の len が相関スカラとして返る（恒等形まで）。
//   条件式との合成（C04/C08/C09/C11/C17 の不変量形）はパス制約の
//   伝播機構が別途必要で F12 送り候補（報告ファイルに実測つきで記録）。
//   なお report-g05 の C04/C08/C11/C17 は条件が (1 if x == 1 else 0) と
//   書かれているが、実 CPython 3.12.3 では不変量にならず（x=1 で 3 等）、
//   不変量形は (1 if x != 1 else 0) であることをオラクルで確認した。
// G05-3: dict(担体集合) の要素検証が届き TypeError になる。
// 期待値は全て実 CPython 3.12.3 の全分岐実測で確定。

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

test("fix86-a1 G05-1 list 担体の copy と連結", async () => {
  assert.equal(await out1(S + "lst = sorted(d)\nprint(lst.copy()[0] != x)"), "True");
  assert.equal(await out1(S + "lst = sorted(d)\nprint(sum(lst.copy()) + x)"), "6");
  assert.equal(await out1(S + "print(sum(sorted(d).copy()) + x)"), "6");
  assert.equal(await out1(S + "lst = sorted(d)\nprint(len(lst.copy()))"), "2");
  assert.equal(await out1(S + "lst = sorted(d)\nprint(lst.copy() == lst)"), "True");
  assert.equal(await out1(S + "lst = sorted(d)\nprint((lst + [])[0] != x)"), "True");
  // 対照（従来から保持していた経路）
  assert.equal(await out1(S + "lst = sorted(d)\nprint(sum(lst[:]) + x)"), "6");
  assert.equal(await out1(S + "lst = sorted(d)\nprint(sum(lst * 1) + x)"), "6");
});

test("fix86-a1 G05-2 二世代目担体の len 相関スカラ", async () => {
  assert.equal(await out1(S + "e = d & {2, 3}\nprint(len(e) - len(e))"), "0");
  assert.equal(await out1(S + "e = d - {1}\nprint(len(e) - len(e))"), "0");
  assert.equal(await out1(S + "e = d - {1}\nprint(sum(e) - sum(e))"), "0");
  assert.equal(await out1(S + "e = d - {1}\nprint(e == e)"), "True");
  // 一世代目の len は従来どおり具体値
  assert.equal(await out1(S + "print(len(d))"), "2");
});

test("fix86-a1 G05-3 dict(担体集合) の要素検証", async () => {
  const te = async (code) => {
    const r = await run(code);
    assert.deepEqual(errors(r), [], code);
    assert.equal(r.paths.length, 1, code);
    return r.paths[0].outputs.map((o) => o.text).join("\n");
  };
  const wrap = (inner) => "try:\n    " + inner + "\n    print('noerr')\nexcept TypeError:\n    print('TypeError')";
  assert.equal(await te(S + wrap("dict(d)")), "TypeError");
  assert.equal(await te("s = {1, 2, 3}\nx = s.pop()\n" + wrap("dict(s)")), "TypeError");
  assert.equal(await te(wrap("dict({1, 2})")), "TypeError");
  // 組の集合は従来どおり受理
  assert.equal(await out1("print(dict({(1, 2), (3, 4)}))"), "{1: 2, 3: 4}");
});
