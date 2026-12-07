// 修正バッチ73・G-02 テスト追加レーン（fix73-g02-tests）の回帰テスト。
// 対象は conv-r30 G-02 ミューテーション監査のテストカバレッジ候補8件
// （UC-G02-R29-01〜05、UC-G02-R30-01〜03）。いずれも現行挙動が実オラクルと
// 一致していることが証跡（work/conv-r30-evidence/G-02.md §2）で実測済みであり、
// 本ファイルはその正しい挙動を回帰テストで固定する。各テストは対応する
// 変異（証跡 §2 の変異定義）を注入すると fail する形で書かれている
// （変異検出確認は本レーン報告書に記録）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import "../js/types/python/advanced-engine.js";

const activated = new Set();
async function ready(id) {
  const d = getDefinition(id);
  if (!activated.has(id)) {
    const loaded = await loadAdvanced(d);
    const merged = mergeCatalog(
      { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
      loaded,
    );
    d.__catalogReference = merged.reference;
    const em = loaded?.engineModule;
    if (em && typeof em.applyAdvancedEngine === "function") {
      const h = em.applyAdvancedEngine(d, merged);
      if (h && h !== d) {
        if (typeof h.scan === "function") d.scan = h.scan;
        if (typeof h.simulate === "function") d.simulate = h.simulate;
      }
    }
    activated.add(id);
  }
  return d;
}

const errsOf = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outsOf = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const run = async (d, code) => d.simulate(code, structuredClone(d.model.defaults));
const expectOuts = async (d, code, expected) => {
  const r = await run(d, code);
  assert.deepEqual(errsOf(r), [], code);
  assert.deepEqual(outsOf(r), expected, code);
};

/* ---------- UC-G02-R29-01: JS toLocaleString の3桁グループ化 ---------- */
/* 変異: グループ化正規表現 (\d{3})+ → (\d{2})+ で "1,23,45,67" になる。 */

test("UC-G02-R29-01: JS (1234567).toLocaleString('ja-JP') は3桁グループ化される", async () => {
  const d = await ready("javascript");
  await expectOuts(d, "console.log((1234567).toLocaleString('ja-JP'));", ["1,234,567"]);
});

/* ---------- UC-G02-R29-02: R の負数を含む床除算 %/% ---------- */
/* 変異: ldMyfloor の |q|<1・q<0 分岐 return -1 → return 0 で c(0) になる。 */

test("UC-G02-R29-02: R print(-1 %/% 3) と print(1 %/% -3) は床除算で c(-1)", async () => {
  const d = await ready("r");
  await expectOuts(d, "print(-1 %/% 3)\nprint(1 %/% -3)", ["c(-1)", "c(-1)"]);
});

/* ---------- UC-G02-R30-01: R formatC の replace.zero 明示指定の受理差 ---------- */
/* 変異: pnReplaceZero の !b.has("replace.zero") 否定除去で TRUE/FALSE とも c(" ") になる。 */

test("UC-G02-R30-01: R formatC の replace.zero=TRUE は c(\" \")、FALSE は c(\"    \")", async () => {
  const d = await ready("r");
  await expectOuts(
    d,
    'print(formatC(0, format = "f", digits = 2, zero.print = " ", replace.zero = TRUE))\n' +
      'print(formatC(0, format = "f", digits = 2, zero.print = " ", replace.zero = FALSE))',
    ['c(" ")', 'c("    ")'],
  );
});

/* ---------- UC-G02-R29-03: ImageJ d2s の HALF_EVEN tie ---------- */
/* 変異: simFmtFixed の HALF_EVEN tie 条件反転で 0.13 / 0.37 になる。 */

test("UC-G02-R29-03: ImageJ d2s(0.125, 2)=0.12、d2s(0.375, 2)=0.38（HALF_EVEN）", async () => {
  const d = await ready("imagej");
  await expectOuts(d, "print(d2s(0.125, 2));\nprint(d2s(0.375, 2));", ["0.12", "0.38"]);
});

/* ---------- UC-G02-R29-04: ImageJ newArray(5000) は SIM_VALUE_LIMIT 内 ---------- */
/* 変異: SIM_VALUE_LIMIT 200000 → 2000 で length が UNK 化する。 */

test("UC-G02-R29-04: ImageJ newArray(5000) の length は 5000", async () => {
  const d = await ready("imagej");
  await expectOuts(d, "a = newArray(5000);\nprint(a.length);", ["5000"]);
});

/* ---------- UC-G02-R29-05: CFN 注記は台帳外タイプのみに付く ---------- */
/* 変異: isNotableType の !ledger.has(type) 否定除去で注記が S3 側に付く（反転）。 */

test("UC-G02-R29-05: CFN 注記は台帳外の Fake 側のみに付き、台帳内の S3 には付かない", async () => {
  const d = await ready("cloudformation");
  const code =
    "AWSTemplateFormatVersion: '2010-09-09'\nResources:\n  B:\n    Type: AWS::S3::Bucket\n  X:\n    Type: AWS::Fake::Thing\n";
  const r = await run(d, code);
  assert.deepEqual(errsOf(r), [], code);
  const notes = r.notes || [];
  assert.equal(notes.length, 1, JSON.stringify(notes));
  assert.ok(notes[0].includes("「X」"), notes[0]);
  assert.ok(notes[0].includes("AWS::Fake::Thing"), notes[0]);
  assert.ok(!notes.some((n) => n.includes("AWS::S3::Bucket")), JSON.stringify(notes));
});

/* ---------- UC-G02-R30-02: Python MappingProxyType の等値 ---------- */
/* 変異: 等値比較の if (e !== true) return e; → return true; で不一致も True になる。 */

test("UC-G02-R30-02: Python MappingProxyType の等値は値不一致で False、dict 一致で True", async () => {
  const d = getDefinition("python");
  await expectOuts(
    d,
    "from types import MappingProxyType\n" +
      "print(MappingProxyType({'a': 1}) == MappingProxyType({'a': 2}))\n" +
      "print(MappingProxyType({'a': 1}) == {'a': 1})",
    ["False", "True"],
  );
});

/* ---------- UC-G02-R30-03: C# List<int>.CopyTo の要素型照合 ---------- */
/* 変異: CopyTo 要素型照合 !== → === で不一致が素通りし一致が CS1503 になる（反転）。 */

const wrapCs = (body) =>
  `using System;\nusing System.Collections.Generic;\nclass Program {\n static void Main() {\n${body}\n }\n}`;

test("UC-G02-R30-03: C# List<int>.CopyTo(string[], 0) は CS1503 で停止する", async () => {
  const d = await ready("csharp");
  const code = wrapCs("List<int> l = new List<int> { 1, 2 };\nstring[] s = new string[2];\nl.CopyTo(s, 0);");
  const r = await run(d, code);
  const errs = errsOf(r);
  assert.equal(errs.length, 1, code + " -> " + JSON.stringify(errs));
  assert.equal(errs[0].category, "CompileError", JSON.stringify(errs[0]));
  assert.ok(String(errs[0].message).includes("CS1503"), JSON.stringify(errs[0]));
  assert.deepEqual(outsOf(r), [], code);
});

test("UC-G02-R30-03: C# List<int>.CopyTo(int[], 0) は正常にコピーされる", async () => {
  const d = await ready("csharp");
  const code = wrapCs(
    'List<int> l = new List<int> { 1, 2 };\nint[] a = new int[2];\nl.CopyTo(a, 0);\nConsole.WriteLine(string.Join(",", a));',
  );
  await expectOuts(d, code, ["1,2"]);
});
