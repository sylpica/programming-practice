import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 CHAIN 是正の固定テスト。
// __cw 差集合の消費者連鎖残差（+= 形・fromkeys／zip 構築連鎖・
// タプル化担体の dict キー化）。期待値は実 CPython 3.12.3 の実測で確定。
// 表示形は担体表示の既存モデル（順序依存表示は未確定）に従う。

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

test("fix86-a1 CHAIN 担体への += と + 連結", async () => {
  assert.equal(await out1(S + "lst = sorted(d)\nlst += [9]\nprint(len(lst))"), "3");
  assert.equal(await out1(S + "print(len(sorted(d) + [9]))"), "3");
  assert.equal(await out1(S + "t = tuple(sorted(d))\nt += (9,)\nprint(len(t))"), "3");
  assert.equal(await out1(S + "print(len(sorted(d) * 2))"), "4");
  assert.equal(await out1(S + "print((sorted(d) + [9]) == (sorted(d) + [9]))"), "True");
});

test("fix86-a1 CHAIN fromkeys 構築連鎖", async () => {
  assert.equal(await out1(S + "print(dict.fromkeys(sorted(d)) == dict.fromkeys(sorted(d)))"), "True");
  assert.equal(await out1(S + "print(len(dict.fromkeys(sorted(d))))"), "2");
  assert.equal(await out1(S + "print(sorted(dict.fromkeys(sorted(d))) == sorted(d))"), "True");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(dict.fromkeys(sorted(s)) == dict.fromkeys(sorted(s)))"), "True");
  assert.equal(await out1("s = {1, 2, 3}\nx = s.pop()\nprint(len(dict.fromkeys(sorted(s))))"), "2");
});

test("fix86-a1 CHAIN zip 構築連鎖", async () => {
  assert.equal(await out1(S + "print(dict(zip(d, d)) == dict(zip(d, d)))"), "True");
  assert.equal(await out1(S + "print(len(dict(zip(d, d))))"), "2");
  assert.equal(await out1(S + "print(dict(zip(sorted(d), sorted(d))) == {e: e for e in d})"), "True");
  assert.equal(await out1(S + "print(sorted(dict(zip(sorted(d), sorted(d))).values()) == sorted(d))"), "True");
});

test("fix86-a1 CHAIN タプル化担体の dict キー化", async () => {
  assert.equal(await out1(S + "m = {tuple(sorted(d)): 1}\nprint(len(m))"), "1");
  assert.equal(await out1(S + "m = {tuple(sorted(d)): 1}\nprint(m[tuple(sorted(d))])"), "1");
  assert.equal(await out1(S + "m = {tuple(sorted(d)): 1}\nprint(tuple(sorted(d)) in m)"), "True");
  assert.equal(await out1(S + "m = {tuple(sorted(d)): 1}\nprint(m == m)"), "True");
  assert.equal(await out1(S + "m = {tuple(sorted(d)): 1}\nprint(list(m.keys()) == [tuple(sorted(d))])"), "True");
  // リスト担体キーは従来どおり TypeError（実 CPython どおり）
  const r = await run(S + "m = {sorted(d): 1}");
  assert.ok(errors(r).length > 0);
});
