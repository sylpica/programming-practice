import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ87 format 家族：str.format が相関担体に対して表示スカラ化を経由せず
// 虚偽 False を返していた回帰（F12 report-ledger §3 項目2）の固定テスト。
// 期待値は実 CPython 3.12.3 実測で確定。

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

test("fix87-format 担体への str.format 全形", async () => {
  assert.equal(await out1(S + "print('{}'.format(d) == str(d))"), "True");
  assert.equal(await out1(S + "print('{!r}'.format(d) == repr(d))"), "True");
  assert.equal(await out1(S + "print('{0}'.format(d) == str(d))"), "True");
  assert.equal(await out1(S + "print('{}'.format([d]) == str([d]))"), "True");
  assert.equal(await out1(S + "print('{}'.format((d,)) == str((d,)))"), "True");
  assert.equal(await out1(S + "print('{}'.format(frozenset(d)) == str(frozenset(d)))"), "True");
  assert.equal(await out1(S + "print('{}'.format(s) == str(s))"), "True");
  assert.equal(await out1(S + "print('a{}b'.format(d) == 'a' + str(d) + 'b')"), "True");
  assert.equal(await out1(S + "print('{}'.format(d) in (str({1, 2}), str({1, 3}), str({2, 3})))"), "True");
  assert.equal(await out1(S + "print('{}'.format(d) == '{}'.format(d))"), "True");
  assert.equal(await out1(S + "print(f'{d}' == str(d))"), "True");
});
