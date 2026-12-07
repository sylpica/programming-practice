import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：CP0-6-4 裁定（array／bytearray／bytes／
// memoryview 構築入口の TypeError は虚偽拒否＝欠陥）の固定テスト。
// 実 CPython 3.12.3 では未確定要素が範囲内なら構築が成功し、
// 範囲外の世界でのみ ValueError／OverflowError になるため、
// 構築結果は未確定が正しい。型レーン正本に「未確定要素を型検証で
// 落とす」仕様の一次記録は存在しない（裁定の根拠は a1-report.md）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const unk = async (code) => {
  const o = await out1(code);
  assert.ok(o.includes("実行時に決まる"), code + " -> " + o);
};
const U = "u = int(input())\n";

test("fix94-a1 CP0-6-4 構築入口は未確定要素を虚偽拒否しない", async () => {
  await unk("from array import array\n" + U + "print(array('i', [u]) == array('i', [5]))");
  await unk("from array import array\n" + U + "print(len(array('i', [u])))");
  await unk(U + "print(bytearray([u]) == bytearray([5]))");
  await unk(U + "print(bytes([u]) == bytes([5]))");
  await unk(U + "print(memoryview(bytearray([u])) == memoryview(bytearray([5])))");
  await unk(U + "print(memoryview(bytes([u])) == memoryview(bytes([5])))");
  /* 対照：具体要素の構築・範囲外の確定エラーは従来どおり */
  assert.equal(await out1("from array import array\nprint(len(array('i', [1, 2])))"), "2");
  assert.equal(await out1("print(len(bytes([1, 2])))"), "2");
  const r = await run("print(bytes([300]))");
  assert.ok(errors(r).some((e) => String((e && e.message) || e).includes("ValueError")));
  const r2 = await run(U + "print(bytes(['a']))");
  assert.ok(errors(r2).some((e) => String((e && e.message) || e).includes("TypeError")));
});
