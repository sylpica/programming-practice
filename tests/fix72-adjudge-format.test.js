// 修正バッチ72・裁定レーン（fix72-adjudge）回帰テスト。
// 対象：UC-G01-R28-04（f文字列 `g` 書式の非対称）の処置判断。
// builtin format() で未確定表示だった24セル（float の g／G／n／.2g／
// >10.2g／.6g、int の同系統＋c）を、実 CPython 3.12.3 の決定的な値で
// 実装した是正の固定。期待値は全て実 CPython 3.12.3 で生成し、
// 2,826ケースの差分突合（値・書式の系統的組合せ）で検証済み
// （差分はエンジンの整数リテラルモデル外の 1e16 リテラルの36件のみで、
// 対照の 'd' でも未確定になる既存境界）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { definition as d } from "../js/types/python/index.js";

const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const errText = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)]
    .filter(Boolean)
    .map((e) => e.message || String(e))
    .join("\n");

// 監査の24セル（PYREF-B 証跡 fmtrows29.json の UNDET 行と同一集合）
const CELLS_24 = [
  ["3.14159", "g", "3.14159"], ["3.14159", "G", "3.14159"], ["3.14159", "n", "3.14159"],
  ["3.14159", ".2g", "3.1"], ["3.14159", ">10.2g", "       3.1"], ["3.14159", ".6g", "3.14159"],
  ["1234567.89", "g", "1.23457e+06"], ["1234567.89", "G", "1.23457E+06"], ["1234567.89", "n", "1.23457e+06"],
  ["1234567.89", ".2g", "1.2e+06"], ["1234567.89", ">10.2g", "   1.2e+06"], ["1234567.89", ".6g", "1.23457e+06"],
  ["0.00001234", "g", "1.234e-05"], ["0.00001234", "G", "1.234E-05"], ["0.00001234", "n", "1.234e-05"],
  ["0.00001234", ".2g", "1.2e-05"], ["0.00001234", ">10.2g", "   1.2e-05"], ["0.00001234", ".6g", "1.234e-05"],
  ["42", "g", "42"], ["42", "G", "42"], ["42", "c", "*"],
  ["42", ".2g", "42"], ["42", ">10.2g", "        42"], ["42", ".6g", "42"],
];
test("UC-G01-R28-04: the 24 formerly-undetermined format() cells now compute exactly", async () => {
  let code = "";
  for (const [lit, spec] of CELLS_24) code += `print(format(${lit}, ${JSON.stringify(spec)}))\n`;
  const r = await run(code);
  assert.equal(errText(r), "");
  assert.deepEqual(outputs(r), CELLS_24.map((c) => c[2]));
});

test("UC-G01-R28-04: g rounding is exact half-even on the true decimal expansion", async () => {
  const cases = [
    ["2.5", ".0g", "2"], ["3.5", ".0g", "4"], ["0.125", ".2g", "0.12"], ["0.375", ".2g", "0.38"],
    ["12500", ".2g", "1.2e+04"], ["13500", ".2g", "1.4e+04"], ["9.999", ".3g", "10"],
    ["9999999.0", ".6g", "1e+07"], ["0.0009999", ".3g", "0.001"], ["5e-324", "g", "4.94066e-324"],
  ];
  let code = "";
  for (const [lit, spec] of cases) code += `print(format(${lit}, ${JSON.stringify(spec)}))\n`;
  const r = await run(code);
  assert.equal(errText(r), "");
  assert.deepEqual(outputs(r), cases.map((c) => c[2]));
});

test("UC-G01-R28-04: alternate form, grouping and int generality match CPython", async () => {
  const cases = [
    ["3.0", "#g", "3.00000"], ["42", "#g", "42.0000"], ["100000", "#g", "100000."],
    ["42", "#.0g", "4.e+01"], ["0.0", "#.0g", "0."], ["12345.678", ",.7g", "12,345.68"],
    ["9007199254740991", ".20g", "9007199254740991"], ["True", "g", "1"], ["True", "c", "\x01"],
  ];
  let code = "";
  for (const [lit, spec] of cases) code += `print(format(${lit}, ${JSON.stringify(spec)}))\n`;
  const r = await run(code);
  assert.equal(errText(r), "");
  assert.deepEqual(outputs(r), cases.map((c) => c[2]));
});

test("UC-G01-R28-04: c and n validation errors match CPython kinds", async () => {
  const code = [
    "try:",
    "    print(format(42, '+c'))",
    "except ValueError:",
    "    print('ve1')",
    "try:",
    "    print(format(42, ',c'))",
    "except ValueError:",
    "    print('ve2')",
    "try:",
    "    print(format(-1, 'c'))",
    "except OverflowError:",
    "    print('oe')",
    "try:",
    "    print(format(3.14159, ',n'))",
    "except ValueError:",
    "    print('ve3')",
    "try:",
    "    print(format(1234567, '_n'))",
    "except ValueError:",
    "    print('ve4')",
  ].join("\n");
  const r = await run(code);
  assert.equal(errText(r), "");
  assert.deepEqual(outputs(r), ["ve1", "ve2", "oe", "ve3", "ve4"]);
});

test("UC-G01-R28-04: other format entries (f-string / str.format) agree with builtin", async () => {
  const r = await run("x = 3.14159\nprint(f'{x:g}')\nprint('{:.2g}'.format(x))\nprint(format(x, 'g'))");
  assert.equal(errText(r), "");
  assert.deepEqual(outputs(r), ["3.14159", "3.1", "3.14159"]);
});
