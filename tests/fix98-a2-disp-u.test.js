// バッチ98 A2（F22-DISP-U）：array 'u' 型コードの repr 表示差の是正。
// 期待値は実 CPython 3.12.3 の実測（repr／str／pprint は文字列形、
// reprlib は要素リスト形のまま要素が文字になる）。値の意味論は不変。
// 測定は本ツリー（土台 2ef587c＋家族1・2是正＋本是正）での参考値。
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

test("fix98-a2 DISP-U: print/repr/str は文字列形 array('u', 'ab')", async () => {
  await eq(
    "from array import array\na = array('u', ['a', 'b'])\nprint(a)\nprint(repr(a))\nprint(str(a))",
    "array('u', 'ab')\narray('u', 'ab')\narray('u', 'ab')",
  );
  await eq("from array import array\nprint(array('u', 'ab'))", "array('u', 'ab')");
});

test("fix98-a2 DISP-U: 空・非ASCII・引用符・他型コードはオラクルどおり不変", async () => {
  await eq("from array import array\nprint(array('u', ''))", "array('u')");
  await eq("from array import array\nprint(array('u', 'é'))", "array('u', 'é')");
  await eq("from array import array\nprint(array('u', \"'\"))", "array('u', \"'\")");
  await eq("from array import array\nprint(array('i', [1, 2]))", "array('i', [1, 2])");
  await eq("from array import array\nprint(array('d', [1.5]))", "array('d', [1.5])");
});

test("fix98-a2 DISP-U: 値の意味論は不変（list/tolist/len/eq）", async () => {
  await eq(
    "from array import array\na = array('u', 'ab')\nprint(list(a), a.tolist(), len(a), a == array('u', ['a', 'b']))",
    "['a', 'b'] ['a', 'b'] 2 True",
  );
});

test("fix98-a2 DISP-U: pprint は文字列形、reprlib は要素リスト形（各オラクルどおり）", async () => {
  await eq(
    "from array import array\nimport pprint\npprint.pprint(array('u', 'ab'))\npprint.pprint(array('i', [1, 2]))",
    "array('u', 'ab')\narray('i', [1, 2])",
  );
  await eq(
    "from array import array\nimport reprlib\nprint(reprlib.repr(array('u', 'ab')))",
    "array('u', ['a', 'b'])",
  );
});

test("fix98-a2 DISP-U: 入れ子表示でも文字列形（pprint のリスト内）", async () => {
  await eq(
    "from array import array\nimport pprint\npprint.pprint([array('u', 'ab')])",
    "[array('u', 'ab')]",
  );
});
