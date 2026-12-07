// 修正バッチ53 XSEM レーン（種類横断セマンティクス）回帰テスト。
// 対象：収束判定ラウンド第9試行 XSEM 報告書の新規欠陥8件
// （XSEM-R9-1〜R9-8）。物差しは各言語の公式仕様・実ランタイム（一次情報）。
// 未確認候補（WDL and/or/if 厳密性ほか）は保持であり、本ファイルでは
// 「現行モデルを変えていないこと」の固定は行わない（保持＝未裁定）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";
import { simulate as simulateVba } from "../js/engine.js";

async function makeDef(id) {
  const d = getDefinition(id);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const em = loaded?.engineModule;
  if (em && typeof em.applyAdvancedEngine === "function") {
    const hooked = em.applyAdvancedEngine(d, merged);
    if (hooked && hooked !== d) {
      if (typeof hooked.scan === "function") d.scan = hooked.scan;
      if (typeof hooked.simulate === "function") d.simulate = hooked.simulate;
    }
  }
  return d;
}
const dFX = await makeDef("powerapps");
const dAHK = await makeDef("autohotkey");
const dR = await makeDef("r");
const dC = await makeDef("c");
const dCpp = await makeDef("cpp");
const dIJ = await makeDef("imagej");
const dJS = await makeDef("javascript");

const run = (d, code, model) => d.simulate(code, model ?? structuredClone(d.model.defaults));
const runAhk = (code) =>
  dAHK.simulate(code, structuredClone({ ...dAHK.model.defaults, event: null }));
const errOf = (r) => {
  const e = r?.error ?? r?.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const varsOf = (r) => r.paths?.[0]?.vars || {};
const traceOf = (r) => (r.paths?.[0]?.trace || []).map((t) => (typeof t === "string" ? t : t.text));

// ---- XSEM-R9-1: Power Fx の & は Compare より上位、In は Compare より下位 ----
// 一次情報: microsoft/Power-Fx Precedence.cs
//   Or < And < In < Compare < Concat (&) < Add < Mul
test("R9-1 Power Fx: & binds tighter than comparison and in", async () => {
  const fx = async (expr) => {
    const r = await run(dFX, "Set(__r, " + expr + ")");
    assert.equal(errOf(r), null, expr);
    return varsOf(r).__r;
  };
  assert.equal(await fx('"a" & "b" = "ab"'), true);
  assert.equal(await fx('"a" & "b" <> "xy"'), true);
  assert.equal(await fx('"a" & "b" in "xaby"'), true);
  assert.equal(await fx('"a" in "a" & "b"'), true);
  // Compare > In: true in ([true] = false) として解釈されエラーで止まる
  const r5 = await run(dFX, "Set(__r, true in [true] = false)");
  assert.notEqual(errOf(r5), null);
});

// ---- XSEM-R9-2: Power Fx の単項 Not（大文字始まり） ----
// 一次情報: Microsoft Learn 演算子表「! or Not」、TexlParser の TokKind.KeyNot
test("R9-2 Power Fx: capitalised unary Not works as an operator", async () => {
  const fx = async (expr) => {
    const r = await run(dFX, "Set(__r, " + expr + ")");
    assert.equal(errOf(r), null, expr);
    return varsOf(r).__r;
  };
  assert.equal(await fx("Not true"), false);
  assert.equal(await fx("Not true = false"), true); // (Not true) = false
  assert.equal(await fx("Not false And false"), false);
  // 関数呼び出し形 Not(...) は従来どおり
  assert.equal(await fx("Not(false)"), true);
  // 小文字形も従来どおり
  assert.equal(await fx("not true"), false);
});

// ---- XSEM-R9-3: AutoHotkey v2 の関係演算子は等価演算子より上位 ----
// 一次情報: autohotkey.com/docs/v2/Variables.htm 演算子優先順位表
test("R9-3 AutoHotkey: relational binds tighter than equality", async () => {
  for (const expr of ["0 == 1 < 2", "0 = 1 < 2", "1 != 1 < 2", "1 !== 1 < 2"]) {
    const r = await runAhk("r := (" + expr + ")");
    assert.equal(errOf(r), null, expr);
    assert.equal(varsOf(r).r, 0, expr);
  }
});

// ---- XSEM-R9-4: R の | と || は同一優先順位・左結合 ----
// 一次情報: 実 R 4.3.3 実測、R 公式 gram.y（%left OR OR2）
test("R9-4 R: | and || share one left-associative level", async () => {
  const r1 = await run(dR, 'cat(paste(as.character(TRUE || FALSE | c(FALSE, FALSE)), collapse=","))');
  assert.equal(errOf(r1), null);
  assert.deepEqual(outOf(r1), ["TRUE,TRUE"]);
  // (TRUE || FALSE) | stop("boom") なので右辺が評価されエラーになる
  const r2 = await run(dR, 'print(TRUE || FALSE | stop("boom"))');
  assert.match(errOf(r2) ?? "", /boom/);
});

// ---- XSEM-R9-5: Excel VBA の条件位置 Null は False 扱い ----
// 一次情報: Microsoft Learn If...Then...Else／Do...Loop／While...Wend の
// verbatim「If condition is Null, condition is treated as False.」
test("R9-5 VBA: Null in condition position is treated as False", () => {
  const outs = (s) => {
    const r = simulateVba(s, {}, {});
    assert.equal(r.paths[0].error, undefined, JSON.stringify(r.paths[0].error));
    return r.paths[0].outputs.map((x) => x.text);
  };
  const errCode = (s) => simulateVba(s, {}, {}).paths[0].error?.code;
  assert.deepEqual(
    outs('Sub Main()\nIf Null Then\n Debug.Print "T"\nElse\n Debug.Print "F"\nEnd If\nEnd Sub'),
    ["F"],
  );
  assert.deepEqual(
    outs('Sub Main()\nDim x As Variant\nx = 1\nIf x = Null Then\n Debug.Print "T"\nElse\n Debug.Print "F"\nEnd If\nEnd Sub'),
    ["F"],
  );
  assert.deepEqual(
    outs('Sub Main()\nIf False Then\n Debug.Print "A"\nElseIf Null Then\n Debug.Print "B"\nElse\n Debug.Print "C"\nEnd If\nEnd Sub'),
    ["C"],
  );
  assert.deepEqual(
    outs('Sub Main()\nDo While Null\n Debug.Print "in"\nLoop\nDebug.Print "after"\nEnd Sub'),
    ["after"],
  );
  // Do Until Null は条件が False 扱いのためループが続く（3回で Exit Do）
  assert.deepEqual(
    outs('Sub Main()\nDim i As Integer\ni = 0\nDo Until Null\n i = i + 1\n If i > 2 Then\n  Exit Do\n End If\nLoop\nDebug.Print i\nEnd Sub'),
    ["3"],
  );
  // 変換位置の Null は従来どおりエラー94
  assert.equal(errCode("Sub Main()\nDebug.Print CBool(Null)\nEnd Sub"), 94);
  assert.equal(errCode("Sub Main()\nDim b As Boolean\nb = Null\nEnd Sub"), 94);
});

// ---- XSEM-R9-6: C／C++ のビット XOR ^ は左結合 ----
// 一次情報: 実 gcc／g++ 13.3 実測（4294967295）、ISO C11 §6.5.11
test("R9-6 C/C++: bitwise XOR is left-associative", async () => {
  const code = '#include <stdio.h>\nint main() { printf("%ld\\n", (-1) ^ 0u ^ 0L); return 0; }';
  const rc = await run(dC, code);
  assert.equal(errOf(rc), null);
  assert.deepEqual(outOf(rc), ["4294967295\n"]);
  const rcpp = await run(dCpp, code.replace("<stdio.h>", "<cstdio>"));
  assert.equal(errOf(rcpp), null);
  assert.deepEqual(outOf(rcpp), ["4294967295\n"]);
});

// ---- XSEM-R9-7: ImageJ マクロの比較演算子の連続は構文エラー ----
// 一次情報: imagej/ImageJ Interpreter.java の getBooleanExpression()
// （比較演算子は1回だけ消費される）
test("R9-7 ImageJ: chained comparisons are a syntax error", async () => {
  for (const code of ["print(1 < 2 < 3);", "print(1 < 2 == 1);", "print(0 == 1 < 2);"]) {
    const r = await run(dIJ, code);
    assert.match(errOf(r) ?? "", /比較演算子は連続して使えません/, code);
  }
  // 単一比較と論理演算子での連結は従来どおり
  const ok = await run(dIJ, "print(1 < 2 && 3 < 4);");
  assert.equal(errOf(ok), null);
  assert.deepEqual(outOf(ok), ["1"]);
});

// ---- XSEM-R9-8: JS の短絡した論理代入は代入を主張しない ----
// 一次情報: ECMA-262 §13.15.2（短絡時は右辺評価も PutValue も起きない）
test("R9-8 JS: short-circuited logical assignment narration", async () => {
  const trace = async (code) => traceOf(await run(dJS, code));
  const t1 = await trace("const x = 5;\nx ||= 9;");
  assert.match(t1[1] ?? "", /代入は行われません/);
  const t2 = await trace("let x = 0;\nx &&= 20;");
  assert.match(t2[1] ?? "", /代入は行われません/);
  const t3 = await trace("let x = 0;\nx ??= 20;");
  assert.match(t3[1] ?? "", /代入は行われません/);
  // 代入が実際に起きる場合は従来どおり代入を述べる
  const t4 = await trace("let x = 0;\nx ||= 9;");
  assert.match(t4[1] ?? "", /x に 9 を代入します/);
  const r4 = await run(dJS, "let x = 0;\nx ||= 9;");
  assert.equal(varsOf(r4).x, 9);
});
