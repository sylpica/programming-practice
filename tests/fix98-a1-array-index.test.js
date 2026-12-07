import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ98 クラスタA1 家族7: array の添字・スライス境界
// （F22-PYDEL-01／02）。期待値は実 CPython 3.12.3 の世界列挙
// （x は s={1,2,3} の pop 戻り値）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKinds = (r) => (r.paths || []).map((p) => p.error && p.error.message).filter(Boolean).map((e) => String(e).split("：")[0]);
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));

test("fix98-a1 PYDEL-01 array の float スライス境界は全形 TypeError", async () => {
  for (const code of [
    "from array import array\na = array('i', [1, 2, 3, 4])\nprint(a[1.0:2])",
    "from array import array\na = array('i', [1, 2, 3, 4])\nprint(a[0:2.5])",
    "from array import array\na = array('i', [1, 2, 3, 4])\ndel a[1.0:2]",
    "from array import array\na = array('i', [1, 2, 3, 4])\na[1.0:2] = array('i', [9])",
    "from array import array\ndef f(a):\n return a[1.0:2]\nprint(f(array('i', [1, 2, 3, 4])))",
    "from array import array\na = array('i', [1, 2, 3, 4])\nprint(a[::1.0])",
  ]) {
    const r = await run(code);
    assert.deepEqual(errKinds(r), ["TypeError"], code);
  }
  // 整数境界は従来どおり動く
  const ok = await run("from array import array\na = array('i', [1, 2, 3, 4])\nprint(a[1:2])");
  assert.deepEqual(errKinds(ok), []);
  assert.deepEqual(outTexts(ok), ["array('i', [2])"]);
});

test("fix98-a1 PYDEL-02 array の未確定添字は成功世界を落とさない", async () => {
  const pre = "from array import array\ns = {1, 2, 3}\nx = s.pop()\n";
  const r = await run(pre + "a = array('i', [1, 2, 3])\nprint(a[x])");
  // オラクル {2, 3, IndexError}: 成功世界（未確定値）と IndexError 世界の両方が出る
  assert.ok(errKinds(r).includes("IndexError"), JSON.stringify(errKinds(r)));
  assert.ok(outTexts(r).some((t) => t.includes("実行時に決まる")), outTexts(r).join("/"));
  // 全世界範囲内なら単一エラーにならない
  const r2 = await run(pre + "a = array('i', [1, 2, 3, 4, 5])\nprint(a[x])");
  assert.deepEqual(errKinds(r2), []);
  // 派生添字（x + 5、全世界範囲外）でも確定要素を捏造しない
  // （IndexError 確定か未確定のいずれか。要素 1 が出たら誤り）
  const r3 = await run(pre + "a = array('i', [1])\nprint(a[x + 5])");
  assert.ok(!outTexts(r3).includes("1"), outTexts(r3).join("/"));
});
