// 収束判定ラウンド第6試行 横断レーン XSEM（意味論の横断マトリクス）回帰テスト。
// 角度 A-05（優先順位）/ A-06（型×比較）/ A-07（条件位置）/ A-08（短絡・
// 評価順序）/ A-09（算術意味論）/ A-12（未初期化）を全種類に新鮮に適用し、
// 実ランタイム・公式仕様・公式ドキュメントで裁定した意味論をピン留めする。
// 一次証拠：
//  - R: 実 R 4.3.3 の直接実行（末尾ドット名・部分一致・併合版 truth()・
//    &&／||／単項の型規則・比較連鎖は実物もパースエラー）
//  - AHK: 公式ドキュメント v2 Variables.htm の or-maybe（??）定義
//    （左辺は変数でなければならない。IsSet が条件。|| は未設定を救済しない）
//  - Python／JS: 実 CPython 3.12.3／Node v24.22.1 の直接実行
//  - Power Fx: RG-645 の公式インタプリタ実測モデルとの整合（順序比較は
//    Blank を 0 として扱う）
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
const dPy = await makeDef("python");
const dJS = await makeDef("javascript");
const dC = await makeDef("c");
const dCpp = await makeDef("cpp");
const dVBA = await makeDef("vba");
const dFX = await makeDef("powerapps");
const dAHK = getDefinition("autohotkey");
{
  const { applyAdvancedEngine } = await import("../js/types/autohotkey/advanced-engine.js");
  applyAdvancedEngine(dAHK);
}
const run = (d, code) => d.simulate(code, structuredClone(d.model.defaults));
const runAhk = (code) =>
  dAHK.simulate(code, structuredClone({ ...dAHK.model.defaults, event: null }));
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

/* ---------- バッチ48裁定(E)：R の末尾・先頭ドット名（実 R 4.3.3 実測） ---------- */
test("XSEM-R7 R: na. は部分一致で na.rm へ解決される", async () => {
  await expectOut(dR, "print(mean(c(1, 2, NA), na. = TRUE))", ["1.5"]);
});
test("XSEM-R7 R: se. は sep の前方一致でないため ... へ入る（実 R と同一）", async () => {
  await expectOut(dR, 'print(paste("a", "b", se. = "-"))', ['c("a b -")']);
});
test("XSEM-R7 R: 末尾ドット名の代入・参照", async () => {
  await expectOut(dR, "na. <- 5\nprint(na.)", ["5"]);
});
test("XSEM-R7 R: 先頭ドット名の代入・参照", async () => {
  await expectOut(dR, ".x <- 3\nprint(.x)", ["3"]);
});
test("XSEM-R7 R: 数値リテラル境界は不変（1. / .5 / 1..2）", async () => {
  await expectOut(dR, "print(1.)", ["1"]);
  await expectOut(dR, "print(.5)", ["0.5"]);
  await expectErr(dR, "print(1..2)", "数値リテラルの書き方が不正です：1..2");
});
test("XSEM-R7 R: 先頭ドット名は名前解決まで届く（.Machine は未定義の名前で停止）", async () => {
  await expectErr(dR, "print(.Machine$double.eps > 0)", "未定義の名前：.Machine");
});

/* ---------- バッチ47・48併合版 R 意味論の保持（実 R 4.3.3 実測） ---------- */
test("XSEM-R7 R: 複素数条件は asLogical 意味論（1+1i は真、0i は偽）", async () => {
  await expectOut(dR, 'x <- if (1+1i) "T" else "F"\nprint(x)', ['"T"']);
  await expectOut(dR, 'x <- if (0i) "T" else "F"\nprint(x)', ['"F"']);
});
test("XSEM-R7 R: && の長さ2被演算子は実 R の文言でエラー", async () => {
  await expectErr(dR, "print(c(TRUE, TRUE) && TRUE)", "'length = 2' in coercion to 'logical(1)'");
});
test("XSEM-R7 R: 単項マイナスの文字列文言はバッチ48是正どおり", async () => {
  await expectErr(dR, 'print(-"a")', "invalid argument to unary operator");
});
test("XSEM-R7 R: 比較の連鎖は実 R と同じくパースで止まる", async () => {
  await expectErr(dR, "print(1 < 2 < 3)", "比較演算子は連続して使えません（unexpected '<'）");
});
test("XSEM-R7 R: 複素数の順序比較は実 R の文言でエラー", async () => {
  await expectErr(dR, "print((1+1i) < 2)", "invalid comparison with complex values");
});
test("XSEM-R7 R: NULL との & は logical(0)、リストとの & は実 R の文言", async () => {
  await expectOut(dR, "print(NULL & TRUE)", ["c()"]);
  await expectErr(dR, "print(list(1) & TRUE)", "operations are possible only for numeric, logical or complex types");
});

/* ---------- バッチ48裁定(D)：AHK or-maybe（公式ドキュメント v2） ---------- */
const ahkVar = async (code, name) => {
  const r = await runAhk(code);
  assert.equal(errOf(r), null, code);
  return r.paths[0].vars[name];
};
test("XSEM-R7 AHK ??: 設定済みなら空文字・0 でもその値", async () => {
  assert.equal(await ahkVar('x := ""\nr := x ?? 42', "r"), "");
  assert.equal(await ahkVar("x := 0\nr := x ?? 42", "r"), 0);
});
test("XSEM-R7 AHK ??: 未設定なら右辺（連鎖・式・関数引数・条件位置）", async () => {
  assert.equal(await ahkVar("r := missing ?? 42", "r"), 42);
  assert.equal(await ahkVar("r := a ?? b ?? 42", "r"), 42);
  assert.equal(await ahkVar("b := 3\nr := a ?? b ?? 42", "r"), 3);
  assert.equal(await ahkVar("r := missing ?? 1 + 2", "r"), 3);
  assert.equal(await ahkVar('r := StrLen(missing ?? "abcd")', "r"), 4);
  assert.equal(await ahkVar('r := (missing ?? 0) ? "T" : "F"', "r"), "F");
});
test("XSEM-R7 AHK ??: 左辺が変数でない形は名前指しの構文エラーで停止する", async () => {
  // バッチ49統合裁定で追随（期待値の是正。弱体化ではない）：?? の左辺は変数で
  // なければならない（公式ドキュメント Variables.htm「left operand (which must
  // be a variable)」＋公式ソース script.cpp）。本テストの旧期待（未定義の名前
  // エラー）は SMALL レーンの是正(2) によって置き換えられた。
  const r = await runAhk("r := (missing + 1) ?? 42");
  assert.equal(errOf(r), "?? の左辺は変数でなければなりません（AutoHotkey v2 の or-maybe 演算子は、左辺が変数のときにだけ使えます）");
});
test("XSEM-R7 AHK ??: || は未設定を救済しない（公式ドキュメントどおり）", async () => {
  const r = await runAhk("r := missing || 42");
  assert.equal(errOf(r), "未定義の名前：missing");
});
test("XSEM-R7 AHK ??=: 実在しない演算子として名前指しで停止する", async () => {
  // バッチ49統合裁定で追随（期待値の是正。弱体化ではない）：??= は AutoHotkey v2 の
  // 公式ドキュメント（Variables.htm の代入演算子一覧・ChangeLog.htm 全文）に存在
  // しない捏造演算子だった。SMALL レーンがバッチ48の実装を撤回し、統合側が一次
  // 情報で確定した。本テストの旧期待（バッチ48の実装どおり代入される）は誤り。
  const r = await runAhk("missing ??= 7");
  assert.equal(errOf(r), "この構文は説明に対応していません：複合代入演算子 ??=（AutoHotkey v2 に ??= という代入演算子はありません。未設定の変数に既定値を入れるには x := x ?? 既定値 の形で書きます）");
});
test("XSEM-R7 AHK: IsSet は未設定で 0、設定済みで 1", async () => {
  assert.equal(await ahkVar("r := IsSet(missing)", "r"), 0);
  assert.equal(await ahkVar("x := 1\nr := IsSet(x)", "r"), 1);
});
test("XSEM-R7 AHK: Mod の符号は被除数符号（公式ドキュメントで確定）", async () => {
  // バッチ49統合裁定で追随（期待値の是正。弱体化ではない）：公式ドキュメント
  // （Functions.htm の Mod）は「結果の符号は第1引数（被除数）に従う」。本テストの
  // 旧期待（除数符号）は SMALL レーンの是正(3) によって置き換えられた（第5試行
  // までの未確認候補はこれで決着した）。
  assert.equal(await ahkVar("r := Mod(-7, 2)", "r"), -1);
  assert.equal(await ahkVar("r := Mod(7, -2)", "r"), 1);
});

/* ---------- 横断：比較連鎖は言語ごとに異なる（実物照合） ---------- */
test("XSEM-R7 横断: Python の連鎖比較は数学的連鎖", async () => {
  await expectOut(dPy, "print(1 < 2 < 3)", ["True"]);
  await expectOut(dPy, "print(3 > 2 > 1)", ["True"]);
  await expectOut(dPy, "print(1 < 2 > 3)", ["False"]);
});
test("XSEM-R7 横断: JS／C の連鎖比較は左結合＋真偽の数値化", async () => {
  await expectOut(dJS, "console.log(3 > 2 > 1)", ["false"]);
  await expectOut(dJS, "console.log(1 < 2 < 3)", ["true"]);
  await expectOut(dC, 'printf("%d", 3 > 2 > 1);', ["0"]);
});
test("XSEM-R7 横断: VBA の連鎖比較は True=-1 の左結合", async () => {
  await expectOut(dVBA, "Debug.Print 1 < 2 < 3", ["True"]);
  await expectOut(dVBA, "Debug.Print 3 > 2 > 1", ["False"]);
});
test("XSEM-R7 横断: JS の短絡は未定義名エラーを回避する", async () => {
  await expectOut(dJS, "console.log(false && missingVar)", ["false"]);
  await expectOut(dJS, "console.log(true || missingVar)", ["true"]);
  await expectErr(dJS, "console.log(true && missingVar)", "未定義の名前：missingVar");
});

/* ---------- 横断：極端値・条件位置の保持 ---------- */
test("XSEM-R7 横断: C++ の bool 変換で NaN は 1（CFAM是正の保持）", async () => {
  await expectOut(dCpp, "bool b = 0.0 / 0.0; cout << b;", ["1"]);
});
test("XSEM-R7 横断: Power Fx の順序比較・算術では Blank は 0 として扱われる", async () => {
  await expectOut(dFX, "Notify(Text(Blank() < 1))", ["true"]);
  await expectOut(dFX, "Notify(Text(Blank() > 0))", ["false"]);
  await expectOut(dFX, "Notify(Text(Blank() + 1))", ["1"]);
});
test("XSEM-R7 横断: Power Fx の If は選ばれた側だけを評価する", async () => {
  await expectOut(dFX, "Notify(Text(If(false, 1/0, 42)))", ["42"]);
});
