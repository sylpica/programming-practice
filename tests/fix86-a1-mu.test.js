import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ86 A1：F11 MU-07／MU-08 是正の固定テスト。
// __cw 差集合へのガードつき remove／discard 後の所属が、変更前の
// 分岐仮定（__popInAssume）の残存で虚偽の True になっていた。
// 期待値は実 CPython 3.12.3 の全分岐実測で確定（両経路とも False）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outs = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  return r.paths.map((p) => p.outputs.map((o) => o.text).join("\n"));
};
const S = "s = {1, 2, 3}\nx = s.pop()\nd = {1, 2, 3} - {x}\n";

test("fix86-a1 MU-07/08 ガードつき remove 後の所属は両経路 False", async () => {
  const allFalse = async (code) => { const o = await outs(code); assert.ok(o.length >= 1 && o.every((t) => t === "False"), code + " -> " + JSON.stringify(o)); };
  await allFalse(S + "if 1 in d:\n    d.remove(1)\nprint(1 in d)");
  await allFalse(S + "d.remove(1) if 1 in d else None\nprint(1 in d)");
  await allFalse(S + "if 1 in d:\n    d.discard(1)\nprint(1 in d)");
  await allFalse("s = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\nif 4 in d:\n    d.remove(4)\nprint(4 in d)");
  await allFalse("s = {4, 5, 6}\nx = s.pop()\nd = {4, 5, 6} - {x}\nif 5 in d:\n    d.remove(5)\nprint(5 in d)");
});

test("fix86-a1 MU 隣接表面の保持", async () => {
  // ガードのみ（変更なし）は経路ごとの仮定が正しく残る
  assert.deepEqual(await outs(S + "if 1 in d:\n    pass\nprint(1 in d)"), ["True", "False"]);
  // pop 残余集合への同型形は従来どおり
  { const o = await outs("s = {1, 2, 3}\nx = s.pop()\nif 1 in s:\n    s.remove(1)\nprint(1 in s)"); assert.ok(o.every((t) => t === "False"), JSON.stringify(o)); }
  // remove 後の sorted 自己等値・pick キー remove 後の len
  { const o = await outs(S + "if 1 in d:\n    d.remove(1)\nprint(sorted(d) == sorted(d))"); assert.ok(o.every((t) => t === "True"), JSON.stringify(o)); }
  assert.deepEqual(await outs(S + "k = list(d)[0]\nd.remove(k)\nprint(len(d))"), ["1"]);
  // 相関キー（pick）remove 後の k in d は精度残余（F12 送り候補として報告）
});
