// バッチ99 A2（F23-DISP-01／02）：pprint／reprlib の空 array 表示是正。
// 期待値は実 CPython 3.12.3 の実測：空 array は第2引数を省いた array('tc') 形。
// 実在13型コード×直接・入れ子の全数（13×2×2=52形）を対象とする。
// 測定は本ツリー（土台 281ebfd＋本是正）での参考値。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

const py = getDefinition("python");
const loaded = await loadAdvanced(py);
py.__catalogReference = mergeCatalog(
  { reference: py.reference, templates: py.templates, glossary: py.glossary || [] },
  loaded,
).reference;
async function run(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const errs = [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);
  return { out: (r.paths[0]?.outputs || []).map((o) => o.text).join("\n"), errs };
}
async function eq(code, expected) {
  const { out, errs } = await run(code);
  assert.deepEqual(errs, [], "errors for: " + code);
  assert.equal(out, expected, "for: " + code);
}

const TCS = ["b", "B", "u", "h", "H", "i", "I", "l", "L", "q", "Q", "f", "d"];

test("fix99-a2 DISP-01: pprint 空 array は13型コード×直接・入れ子26形全て array('tc')", async () => {
  for (const tc of TCS) {
    await eq(`from array import array\nimport pprint\npprint.pprint(array('${tc}', []))`, `array('${tc}')`);
    await eq(`from array import array\nimport pprint\npprint.pprint([array('${tc}', [])])`, `[array('${tc}')]`);
  }
});

test("fix99-a2 DISP-02: reprlib 空 array は13型コード×直接・入れ子26形全て array('tc')", async () => {
  for (const tc of TCS) {
    await eq(`from array import array\nimport reprlib\nprint(reprlib.repr(array('${tc}', [])))`, `array('${tc}')`);
    await eq(`from array import array\nimport reprlib\nprint(reprlib.repr([array('${tc}', [])]))`, `[array('${tc}')]`);
  }
});

test("fix99-a2 DISP: 非空 array と通常 repr は不変（隣接形）", async () => {
  await eq("from array import array\nimport pprint\npprint.pprint(array('i', [1, 2]))", "array('i', [1, 2])");
  await eq("from array import array\nimport pprint\npprint.pprint(array('u', 'ab'))", "array('u', 'ab')");
  await eq("from array import array\nimport reprlib\nprint(reprlib.repr(array('i', [1, 2])))", "array('i', [1, 2])");
  await eq("from array import array\nimport reprlib\nprint(reprlib.repr(array('u', 'ab')))", "array('u', ['a', 'b'])");
  await eq("from array import array\nprint(repr(array('i', [])))", "array('i')");
  await eq("from array import array\nimport pprint\npprint.pprint({'k': array('i', [])})", "{'k': array('i')}");
});

test("fix99-a2 DISP: 同じ表の他エントリ（空コンテナ群）はオラクルどおり不変", async () => {
  // 注：pprint の素の空コンテナ（[]／()／set()／{}）は土台 281ebfd でも
  // 内部エラーになる既存残差（emptyText 表の eager 評価が所在）であり、
  // 宣言範囲外のため本バッチでは直さず報告書に列挙して記録した。
  // ここでは同表で土台から正常な native 系エントリと reprlib 群を確認する。
  await eq(
    "import collections\nimport pprint\npprint.pprint(collections.Counter())\npprint.pprint(collections.OrderedDict())\npprint.pprint(collections.deque([]))",
    "Counter()\nOrderedDict()\ndeque([])",
  );
  await eq(
    "import reprlib\nprint(reprlib.repr([]))\nprint(reprlib.repr(()))\nprint(reprlib.repr(set()))\nprint(reprlib.repr({}))",
    "[]\n()\nset()\n{}",
  );
});
