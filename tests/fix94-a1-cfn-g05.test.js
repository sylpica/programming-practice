import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ94 クラスタA1：operator.indexOf の相関針（F19-CFN-01、
// countOf も同根同時是正）、Counter(反復可能体) の素 UNK 要素
// （G05-F19-01）、defaultdict 深部キー引き（G05-F19-03、安全確認の
// 固定）のテスト。期待値は実 CPython 3.12.3 の世界列挙（u は任意
// int、x は set.pop() 相関で {1,2,3} のいずれか）。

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
const S = "s = {1, 2, 3}\nx = s.pop()\n";

test("fix94-a1 CFN-01 operator.indexOf の相関針は同一ノードで位置確定", async () => {
  const OI = "import operator\n" + S;
  assert.equal(await out1(OI + "print(operator.indexOf([(x, 1)], (x, 1)))"), "0");
  assert.equal(await out1(OI + "print(operator.indexOf(((x, 1),), (x, 1)))"), "0");
  assert.equal(await out1(OI + "print(operator.indexOf([(9, 9), (x, 1)], (x, 1)))"), "1");
  /* 同根の countOf も相関針で数えられる */
  assert.equal(await out1(OI + "print(operator.countOf([(x, 1)], (x, 1)))"), "1");
  /* 対照：素 UNK 針は従来どおり未確定 */
  await unk("import operator\n" + U + "print(operator.indexOf([(u, 1)], (5, 1)))");
});

test("fix94-a1 G05-01 Counter(反復可能体) は素 UNK 要素を脱落させない", async () => {
  const C = "from collections import Counter\n" + U;
  assert.equal(await out1(C + "print(len(Counter([u])))"), "1");
  assert.equal(await out1(C + "print(Counter([u]).total())"), "1");
  assert.equal(await out1(C + "print(len(Counter(y for y in [u])))"), "1");
  await unk(C + "print(Counter([u])[5])");
  await unk(C + "print(repr(Counter([u])))");
  /* 同一ノードの二重出現は合算される */
  assert.equal(await out1(C + "print(Counter([u, u]).total())"), "2");
  assert.equal(await out1(C + "print(len(Counter([u, u])))"), "1");
  /* 対照：dict 形（スカラ UNK キー）は土台から未確定（安全側）の
   * まま、具体要素は従来どおり確定 */
  await unk(C + "print(len(Counter({u: 2})))");
  assert.equal(await out1(C + "print(len(Counter([5, 5, 6])))"), "2");
});

test("fix94-a1 G05-03 defaultdict 深部キー引きは未確定のまま（安全確認）", async () => {
  const D = "from collections import defaultdict\nd = defaultdict(int, {(u, 1): 5})\n";
  await unk(U + D + "print(d[(5, 1)])");
  await unk(U + D + "print(d.get((5, 1), 'z'))");
  await unk(U + D + "print((5, 1) in d)");
});
