// 収束判定ラウンド第5試行 横断レーン XSEM（意味論の横断マトリクス）回帰テスト。
// 角度 A-05（優先順位）/ A-06（型×比較）/ A-07（条件位置）/ A-08（短絡・
// 評価順序）/ A-09（算術意味論）を全種類に新鮮に適用し、実ランタイム・
// 公式仕様・公式ソースで裁定した意味論をピン留めする。
// 一次証拠：
//  - R: 実 R 4.3.3 の直接実行（条件40形＋論理演算子の被演算子マトリクス）
//  - ImageJ: 公式ソース ij/macro/Interpreter.java の getLogicalExpression2
//    （右辺を無条件に評価してからビット演算で合成＝短絡しない）
//  - Power Fx: 公式 OSS インタプリタ 1.8.1 の実測（RG-645、第4試行で確定）
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { loadAdvanced } from "../js/core/advanced-loader.js";
import { mergeCatalog } from "../js/core/catalog.js";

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
const dR = await makeDef("r");
const dIJ = await makeDef("imagej");
const dFX = await makeDef("powerapps");
const run = (d, code) => d.simulate(code, structuredClone(d.model.defaults));
const errOf = (r) => {
  const e = r.error ?? r.paths?.[0]?.error ?? null;
  return e == null ? null : (e.message ?? String(e));
};
const outOf = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const expectErr = async (d, code, message) => {
  const r = await run(d, code);
  assert.equal(errOf(r), message, code);
};
const expectOut = async (d, code, expected) => {
  const r = await run(d, code);
  assert.equal(errOf(r), null, code);
  assert.deepEqual(outOf(r), expected, code);
};

/* ---------- 課題1：バッチ47で併合された R truth() の実 R スポット再検証 ---------- */
for (const [cond, expected] of [
  ["1", ['"T"']],
  ["0", ['"F"']],
  ["-0.0", ['"F"']],
  ["Inf", ['"T"']],
  ["'True'", ['"T"']],
  ["'false'", ['"F"']],
  ["1+0i", ['"T"']],
  ["0+1i", ['"T"']],
  ["0+0i", ['"F"']],
  ["length(numeric(0))", ['"F"']],
]) {
  test(`XSEM-R6 R truth spot: if (${cond})`, async () => {
    await expectOut(dR, `if (${cond}) print('T') else print('F')`, expected);
  });
}
for (const [cond, message] of [
  ["NaN", "argument is not interpretable as logical"],
  ["NA", "missing value where TRUE/FALSE needed"],
  ["'x'", "argument is not interpretable as logical"],
  ["c(1, 2)", "the condition has length > 1"],
  ["numeric(0)", "argument is of length zero"],
  ["NULL", "argument is of length zero"],
  ["complex(real=NaN, imaginary=0)", "argument is not interpretable as logical"],
  ["complex(real=1, imaginary=NaN)", "argument is not interpretable as logical"],
]) {
  test(`XSEM-R6 R truth spot error: if (${cond})`, async () => {
    await expectErr(dR, `if (${cond}) print('T') else print('F')`, message);
  });
}

/* ---------- XSEM-1（第5試行）：R 論理・単項演算子の被演算子型規則 ---------- */
// && / ||：文字型・リスト・データフレーム・NULL は型エラー（辺と演算子で文言が変わる）
for (const [code, message] of [
  ["print(list(1) && TRUE)", "invalid 'x' type in 'x && y'"],
  ["print(TRUE && list(1))", "invalid 'y' type in 'x && y'"],
  ["print(list(1) || FALSE)", "invalid 'x' type in 'x || y'"],
  ["print(FALSE || list(1))", "invalid 'y' type in 'x || y'"],
  ["print(data.frame(x=1) && TRUE)", "invalid 'x' type in 'x && y'"],
  ["print(NULL && TRUE)", "invalid 'x' type in 'x && y'"],
  ["print(TRUE && NULL)", "invalid 'y' type in 'x && y'"],
  ["print('x' && TRUE)", "invalid 'x' type in 'x && y'"],
  ["print(TRUE && 'TRUE')", "invalid 'y' type in 'x && y'"],
  ["print(c('a', 'b') && TRUE)", "invalid 'x' type in 'x && y'"],
  ["print(1 && 'x')", "invalid 'y' type in 'x && y'"],
]) {
  test(`XSEM-R6 R &&/|| operand types: ${code}`, async () => {
    await expectErr(dR, code, message);
  });
}
// && / ||：従来どおり受理される形（長さ・三値・複素数・短絡）は不変
for (const [code, expected] of [
  ["print(TRUE && c(1, 2))", null], // エラー側は下で個別に確認
  ["print(TRUE && numeric(0))", ["NA"]],
  ["print(0i && TRUE)", ["FALSE"]],
  ["print((0+1i) || FALSE)", ["TRUE"]],
  ["print(NA && TRUE)", ["NA"]],
  ["print(NA || TRUE)", ["TRUE"]],
  ["print(FALSE && stop('boom'))", ["FALSE"]],
  ["print(TRUE || stop('boom'))", ["TRUE"]],
]) {
  if (expected === null) continue;
  test(`XSEM-R6 R &&/|| accepted forms: ${code}`, async () => {
    await expectOut(dR, code, expected);
  });
}
test("XSEM-R6 R && length error kept for numeric length>1", async () => {
  await expectErr(dR, "print(TRUE && c(1, 2))", "'length = 2' in coercion to 'logical(1)'");
});
// 単項演算子：リスト・NULL は演算子別の文言で停止
for (const [code, message] of [
  ["print(-list(1))", "invalid argument to unary operator"],
  ["print(+list(1))", "invalid argument to unary operator"],
  ["print(!list(1))", "invalid argument type"],
  ["print(-NULL)", "invalid argument to unary operator"],
  ["print(+NULL)", "invalid argument to unary operator"],
  ["print(!NULL)", "invalid argument type"],
  ["print(-data.frame(x='a'))", "invalid argument to unary operator"],
  ["print(!data.frame(x='a'))", "invalid argument type"],
]) {
  test(`XSEM-R6 R unary operand types: ${code}`, async () => {
    await expectErr(dR, code, message);
  });
}
// データフレームへの単項演算は列ごとに適用される。- は形が保たれるが、
// CONV-R8-R 是正：! は実 R の Ops.data.frame どおり行列になる
// （実 R 4.3.3 実測：class は c("matrix", "array")）。従来の期待値は
// 値と df 表示だけを見て結果のクラスを測っていなかったための誤ピン。
test("XSEM-R6 R unary on data.frame keeps shape", async () => {
  const r = await run(dR, "print(-data.frame(x=1))");
  assert.equal(errOf(r), null);
  assert.deepEqual(outOf(r), ["x: c(-1)"]);
  const r2 = await run(dR, "print(!data.frame(x=c(TRUE, FALSE), y=c(FALSE, TRUE)))");
  assert.equal(errOf(r2), null);
  assert.deepEqual(outOf(r2), [
    'matrix(c(FALSE, TRUE, TRUE, FALSE), nrow = 2, ncol = 2, dimnames = list(NULL, c("x", "y")))',
  ]);
});
// & / | のリスト被演算子は論理演算専用の文言、算術は従来どおり
test("XSEM-R6 R & | list operand message", async () => {
  await expectErr(dR, "print(list(1) & TRUE)", "operations are possible only for numeric, logical or complex types");
  await expectErr(dR, "print(list(1) | FALSE)", "operations are possible only for numeric, logical or complex types");
  await expectErr(dR, "print(list(1) + 1)", "non-numeric argument to binary operator");
});
// %in% はリスト被演算子を要素へ展開して照合する
for (const [code, expected] of [
  ["print(list(1) %in% 1)", ["c(TRUE)"]],
  ["print(1 %in% list(1, 2))", ["c(TRUE)"]],
  ["print(3 %in% list(1, 2))", ["c(FALSE)"]],
  ["print(2 %in% c(1, 2))", ["c(TRUE)"]],
]) {
  test(`XSEM-R6 R %in% list operands: ${code}`, async () => {
    await expectOut(dR, code, expected);
  });
}
// 行列演算子・: のリスト／NULL 被演算子は専用文言で停止
for (const [code, message] of [
  ["print(list(1) %*% 1)", "requires numeric/complex matrix/vector arguments"],
  ["print(NULL %*% 1)", "requires numeric/complex matrix/vector arguments"],
  ["print(list(1) %o% 1)", "requires numeric/complex matrix/vector arguments"],
  ["print(list(1) %x% 1)", "requires numeric/complex matrix/vector arguments"],
  ["print(list(1) : 2)", "NA/NaN argument"],
]) {
  test(`XSEM-R6 R matrix-op operand types: ${code}`, async () => {
    await expectErr(dR, code, message);
  });
}

/* ---------- 課題3a：ImageJ の && / || は短絡しない（公式ソースで確定） ---------- */
test("XSEM-R6 ImageJ && evaluates both sides (no short-circuit)", async () => {
  const r = await run(dIJ, "print(false && unassignedVar);");
  assert.match(errOf(r) || "", /unassignedVar/);
  const r2 = await run(dIJ, "print(true || unassignedVar);");
  assert.match(errOf(r2) || "", /unassignedVar/);
  await expectOut(dIJ, "print(1 && 0);", ["0"]);
});

/* ---------- 課題2：RG-645 Power Fx Blank() 比較は退行していない ---------- */
for (const [expr, expected] of [
  ["Blank() = 0", "false"],
  ["Blank() = \"\"", "false"],
]) {
  test(`XSEM-R6 PowerFx RG-645 hold: ${expr}`, async () => {
    await expectOut(dFX, `Notify(Text(${expr}))`, [expected]);
  });
}
