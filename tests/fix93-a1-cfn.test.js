import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ93 クラスタA1：F18-CFN-01（CP0-3：内包フィルタの所属形
// `v in [x, 9]`（x=pop 相関針）が確定0）の固定テスト。
// 期待値は実 CPython 3.12.3 の世界列挙（x は {1,2,3} の pop）。
// 直接所属の未確定は保持対象。件数が世界依存の形は未確定のまま。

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
const P = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix93-a1 CFN-01 内包フィルタの所属形は全世界1（確定0でない）", async () => {
  assert.equal(await out1(P + "print(len([v for v in [1, 2, 3] if v in [x, 9]]))"), "1");
  assert.equal(await out1(P + "print(sum(1 for v in [1, 2, 3] if v in [x, 9]))"), "1");
  assert.equal(await out1(P + "print(len({v for v in [1, 2, 3] if v in [x, 9]}))"), "1");
  assert.equal(await out1(P + "print(len([v for v in [1, 2, 3] if v not in [x, 9]]))"), "2");
});

test("fix93-a1 CFN-01 世界依存形と直接所属は未確定のまま", async () => {
  await unk(P + "print(len([v for v in [1, 2, 3] if v in [x, 2]]))");
  await unk(P + "print(len({v for v in [1, 2, 3] if v in [x, 2]}))");
  await unk(P + "print(2 in [x, 9])");
});
